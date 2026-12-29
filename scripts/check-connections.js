require("dotenv").config();
const mongoose = require("mongoose");
const { askGemini } = require("../lib/gemini");

async function check(name, variable, test) {
  if (!process.env[variable]?.trim()) {
    console.error(name + " needs " + variable + " in .env");
    process.exitCode = 1;
    return;
  }
  try {
    await test();
    console.log(name + " connected");
  } catch (error) {
    // Provider error messages can contain credentials.
    console.error(name + " failed", error.name, error.status || error.code || "");
    process.exitCode = 1;
  }
}

async function main() {
  await check("MongoDB", "MONGODB_URI", async () => {
    try {
      await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
      await mongoose.connection.db.collection("recipes").findOne({}, { projection: { _id: 1 } });
    } finally {
      await mongoose.disconnect();
    }
  });
  await check("Gemini", "GEMINI_API_KEY", async () => {
    const reply = await askGemini("Return a JSON object containing only the boolean field ok.", [
      { role: "user", parts: [{ text: "Set ok to true." }] }
    ]);
    if (JSON.parse(reply).ok !== true) throw new Error("Unexpected response");
  });
}

main();
