// TheMealDB's educational endpoint filters by one ingredient and has no time filter.
async function findMeals(ingredient) {
  const query = encodeURIComponent(ingredient.toLowerCase().replace(/ +/g, "_"));
  const response = await fetch("https://www.themealdb.com/api/json/v1/1/filter.php?i=" + query, {
    signal: AbortSignal.timeout(3000)
  });
  if (!response.ok) return [];
  const { meals } = await response.json();
  return (meals || []).filter(meal => /^\d+$/.test(meal.idMeal) && meal.strMeal)
    .slice(0, 5).map(meal => ({
      title: meal.strMeal,
      image: /^https:\/\/www\.themealdb\.com\/images\/media\/meals\//i.test(meal.strMealThumb)
        ? meal.strMealThumb : undefined,
      publisher: "TheMealDB",
      description: "Features " + ingredient + ".",
      url: "https://www.themealdb.com/meal/" + meal.idMeal
    }));
}

function mealDetails(meal) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const name = meal["strIngredient" + i]?.trim();
    if (name) ingredients.push([meal["strMeasure" + i]?.trim(), name].filter(Boolean).join(" "));
  }
  const steps = (meal.strInstructions || "").split(/\r?\n+/)
    .map(line => line.trim()).filter(Boolean);
  if (!ingredients.length || !steps.length || !meal.strMeal || !/^\d+$/.test(meal.idMeal)) return null;
  return {
    title: meal.strMeal,
    image: /^https:\/\/www\.themealdb\.com\/images\/media\/meals\//i.test(meal.strMealThumb)
      ? meal.strMealThumb : undefined,
    publisher: "TheMealDB",
    description: [meal.strArea, meal.strCategory].filter(Boolean).join(" · ") || "Recipe",
    url: "https://www.themealdb.com/meal/" + meal.idMeal,
    ingredients, steps
  };
}

async function findDishes(name) {
  const signal = AbortSignal.timeout(4000);
  const words = name.toLowerCase().trim().split(/ +/);
  async function lookup(term) {
    const response = await fetch("https://www.themealdb.com/api/json/v1/1/search.php?s=" +
      encodeURIComponent(term), { signal });
    if (!response.ok) return [];
    return (await response.json()).meals || [];
  }
  let meals = await lookup(words.join(" "));
  // A title like "chicken & halloumi burgers" also matches "chicken burger".
  if (!meals.length && words.length > 1) {
    meals = (await lookup(words.at(-1))).filter(meal =>
      words.every(word => meal.strMeal.toLowerCase().includes(word)));
  }
  return meals.map(mealDetails).filter(Boolean).slice(0, 5);
}

module.exports = { findMeals, findDishes, mealDetails };
