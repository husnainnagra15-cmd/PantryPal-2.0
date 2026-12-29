# PantryPal

A recipe website with an AI assistant. Visitors can search, filter, sort and save recipes, and use **Pantry Match**: they list the ingredients they have, and a Google Gemini assistant suggests recipes from our collection and answers follow-up questions.

Course project for Web Application Development (Assignment 4), by Muhammad Hussnain (015, Group Leader) and Muhammad Anas (026, Group Member).

Live site: https://pantrypal-2-0.vercel.app

## Features

- Recipe library with search, meal filter, time filter and four sort orders
- Recipe details page with an ingredient checklist
- Save and un-save recipes from the home page, recipe library and recipe detail page (kept in MongoDB, per browser)
- Pantry Match uses Gemini for ingredient suggestions and falls back to local recipe matching after a provider error or a 10-second timeout.
- Enter one dish name with **Any time** to look up ingredients and instructions from TheMealDB. Choose **Web recipes** for Google Search through Gemini when a dish lookup has no results.
- Run `npm run check:connections` to check recipe read access and make a small Gemini request.
- The assistant remembers the conversation, so follow-ups like "I have no oven" work
- Contact form on the About page (stored in MongoDB)
- Two mandatory individual Assignment 3 validation forms: Anas's meal request and Hussnain's recipe club form (client-side validation)
- Light and dark theme, mobile menu, lazy-loaded images

## Tech stack

| Part | Technology |
| --- | --- |
| Pages | HTML, CSS, JavaScript (no framework), `fetch()` for the API |
| Server | Node.js, Express |
| Database | MongoDB Atlas, Mongoose |
| AI | Google Gemini API (`@google/genai`) |
| Hosting | Vercel |

## Database collections

| Collection | Content |
| --- | --- |
| `recipes` | The recipes (copied from `data/recipes.js` the first time the app runs) |
| `saveds` | Which visitor saved which recipe |
| `messages` | Contact form messages |
| `chats` | Each question sent to Gemini and the answer, grouped by conversation |

The two individual validation forms are intentionally browser-only, as in Assignment 3. They validate input but do not send or store personal information.

## Assignment 3 continuity

The Student Forms link carries forward the two individual forms required in Assignment 3:
- Muhammad Anas: personalized meal request form (`formValidation/026_Muhammad_Anas.*`).
- Muhammad Hussnain: recipe club membership form (`formValidation/015_Muhammad_Hussnain.*`).

Both forms demonstrate client-side validation, including focus/blur/change events, `preventDefault()`, numeric constraints, radio/select/checkbox checks, visual errors, alerts and two regular expressions per student. The forms do not submit personal details to the server.

The Assignment 3 weekly meal planner and grocery budget calculator were explicitly listed as optional bonus features, so they are not included in this Assignment 4 build. The required individual validation forms are retained.

## API

| Route | What it does |
| --- | --- |
| `GET /api/recipes`, `GET /api/recipes/:slug` | Read recipes |
| `GET /api/saved?visitor=ID`, `POST /api/saved`, `DELETE /api/saved/:slug?visitor=ID` | Saved recipes |
| `POST /api/messages` | Store a contact message |
| `POST /api/suggest` | Ask the Gemini assistant |

## Environment variables

Names only. Put the values in a local `.env` file and in Vercel's project settings.

- `MONGODB_URI`
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (optional, default `gemini-3.8-flash`)
- `PORT` (optional, local only)


## Folder structure

```
server.js            Express app (website + /api routes)
models/              Mongoose models: Recipe, Saved, Message, Chat
routes/              recipes.js, saved.js, messages.js, suggest.js
lib/                 validate.js, prompt.js, gemini.js, format.js, seed.js
data/recipes.js      starting recipes
scripts/seed.js      npm run seed
test/lib.test.js     tests for the helpers
public/              the website (HTML, CSS, JS, images)
  formValidation/    two individual validation pages and their scripts/styles
  pages/html/forms.html  overview page linking to both student forms
```

