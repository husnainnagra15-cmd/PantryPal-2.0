function normalize(name) {
  return name.toLowerCase().trim().replace(/\s+/g, " ").replace(/atoes$/, "ato").replace(/([^s])s$/, "$1");
}

function localMatch(recipes, ingredients, maxMinutes, question) {
  const pantry = new Set(ingredients.map(normalize));
  const picks = recipes
    .filter(recipe => maxMinutes === null || recipe.minutes <= maxMinutes)
    .map(recipe => ({
      recipe,
      matches: recipe.core.filter(item => pantry.has(normalize(item)))
    }))
    .filter(item => item.matches.length)
    .sort((a, b) => b.matches.length - a.matches.length || a.recipe.minutes - b.recipe.minutes)
    .slice(0, 3)
    .map(({ recipe, matches }) => ({
      slug: recipe.slug,
      reason: "Matches " + matches.join(", ") + "."
    }));

  const message = question
    ? "Gemini couldn't answer your question. Local matches only use ingredients and cooking time."
    : "Gemini is unavailable. PantryPal checked your ingredients and cooking time locally.";
  return { message, picks };
}

module.exports = { localMatch };
