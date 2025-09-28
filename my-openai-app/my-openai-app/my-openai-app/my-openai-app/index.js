import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config(); // Loads .env file

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY, // Loaded from .env
});

async function callGPT() {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "user", content: "Write a 2-line poem about chemistry." }
    ]
  });

  console.log(response.choices[0].message.content);
}

callGPT();
