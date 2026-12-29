/*
  /api/suggest: Pantry Match, the Gemini assistant
    POST /   body { visitorId, conversationId, ingredients, maxMinutes, question }

  Steps:
    1. check the data from the browser
    2. load the recipes from MongoDB (they go into the system prompt)
    3. load the earlier turns of this conversation from MongoDB (the assistant's memory)
    4. ask Gemini
    5. save the new turn in MongoDB and send the answer back
*/
const express = require("express");
const Recipe = require("../models/Recipe");
const Chat = require("../models/Chat");
const { toPublic } = require("../lib/format");
const { isId, cleanIngredients, cleanMinutes, cleanQuestion } = require("../lib/validate");
const { buildSystemPrompt, buildUserText, historyToContents, parseReply } = require("../lib/prompt");
const { askGemini, searchRecipes } = require("../lib/gemini");
const { localMatch } = require("../lib/match");
const { findMeals, findDishes } = require("../lib/meals");

const router = express.Router();

router.post("/", async function (req, res) {
  const body = req.body || {};

  // 1. check the data
  if (!isId(body.visitorId) || !isId(body.conversationId)) {
    return res.status(400).json({ error: "Missing visitor or conversation id." });
  }
  const ingredients = cleanIngredients(body.ingredients);
  if (ingredients.length === 0) {
    return res.status(400).json({ error: "Add at least one ingredient first." });
  }
  const maxMinutes = cleanMinutes(body.maxMinutes);
  const question = cleanQuestion(body.question);

  try {
    // A simple limit so nobody can use up our free Gemini quota: 8 questions a minute per visitor
    const recent = await Chat.countDocuments({
      visitorId: body.visitorId,
      createdAt: { $gt: new Date(Date.now() - 60 * 1000) }
    });
    if (recent >= 8) {
      return res.status(429).json({ error: "Too many questions. Please wait a minute." });
    }

    // Fetch recipes and recent history together after enforcing the visitor limit.
    const [recipes, past] = await Promise.all([
      Recipe.find().lean(),
      Chat.find({ visitorId: body.visitorId, conversationId: body.conversationId })
        .sort({ createdAt: -1 }).limit(6).lean()
    ]);
    past.reverse();
    const contents = historyToContents(past);

    // 4. ask Gemini: earlier turns + the new message
    const userText = buildUserText(ingredients, maxMinutes, question);
    contents.push({ role: "user", parts: [{ text: userText }] });
    let reply;
    const web = body.web === true;
    let source = web ? "web" : "gemini";
    try {
      const term = ingredients[0];
      const localIngredient = recipes.some(recipe =>
        recipe.core.some(item => item.toLowerCase() === term.toLowerCase()));
      const searchName = !question && ingredients.length === 1 && maxMinutes === null &&
        (web || !localIngredient);
      const dishes = searchName ? await findDishes(term).catch(() => []) : [];
      if (dishes.length) {
        source = "themealdb";
        reply = {
          message: "Recipes for " + term + " from TheMealDB. Open a recipe to see the ingredients and steps.",
          sources: dishes, picks: []
        };
      } else if (web) {
        reply = await searchRecipes(contents);
      } else {
        const raw = await askGemini(buildSystemPrompt(recipes), contents);
        const parsed = JSON.parse(raw);
        if (typeof parsed?.message !== "string" || !Array.isArray(parsed.picks)) {
          throw new Error("Invalid suggestion format");
        }
        reply = parseReply(raw, recipes);
      }
    } catch (error) {
      console.warn("Using local matches:", error.status || error.name);
      source = "local";
      reply = localMatch(recipes, ingredients, maxMinutes, question);
      if (web) reply.message = "Web search returned no usable sources. Local matches only consider ingredients and cooking time.";
      if (web && maxMinutes === null && !question) {
        const meals = await findMeals(ingredients[0]).catch(() => []);
        if (meals.length) {
          source = "themealdb";
          reply.sources = meals;
          reply.message = "Gemini search is unavailable. TheMealDB links match your first ingredient (" +
            ingredients[0] + ") only. PantryPal cards use your full list.";
        }
      }
    }

    const message = reply.message !== "" ? reply.message : "Here is what I found in our recipes.";
    const picked = reply.picks.map(function (pick) {
      return recipes.find(function (recipe) {
        return recipe.slug === pick.slug;
      });
    });

    // 5. save this turn. The saved answer also names the recipes, so the next turn remembers them.
    const names = picked.map(function (recipe) {
      return recipe.name;
    });
    if (reply.sources) names.push(...reply.sources.map(item => item.title));
    const modelText = names.length > 0 ? message + " Suggested: " + names.join(", ") + "." : message;
    await Chat.create({
      visitorId: body.visitorId,
      conversationId: body.conversationId,
      userText: userText,
      modelText: modelText,
      picks: reply.picks.map(function (pick) {
        return pick.slug;
      })
    });

    res.json({
      source,
      sources: reply.sources,
      suggestions: reply.suggestions,
      message: message,
      picks: reply.picks.map(function (pick, index) {
        return { reason: pick.reason, recipe: toPublic(picked[index]) };
      })
    });
  } catch (error) {
    console.error("suggest failed:", error.message);
    res.status(502).json({ error: "The assistant could not answer. Please try again." });
  }
});

module.exports = router;
