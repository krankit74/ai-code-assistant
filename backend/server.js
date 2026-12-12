require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { GoogleGenAI } = require("@google/genai");

const connectDB = require("./config/db");

const authRoutes = require("./routes/auth");
const savedResponseRoutes = require("./routes/savedResponses");

const app = express();

app.use(
  cors({
    origin: ["https://ai-code-assistant-frontend-six.vercel.app"],
    credentials: true,
  }),
);

app.use(express.json({ limit: "1mb" }));

// Database connection middleware
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    console.error("Database connection error:", error.message);

    res.status(500).json({
      error: "Database connection failed",
    });
  }
});

// Gemini AI Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

async function generateAIResponse(prompt) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      return response.text;
    } catch (error) {
      console.error(`Gemini attempt ${attempt} failed`);

      if (attempt === 3) throw error;

      await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
    }
  }
}

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/saved-responses", savedResponseRoutes);

// Test API
app.get("/api/test", (req, res) => {
  res.json({
    message: "Backend is working!",
  });
});

// Explain API
app.post("/api/explain", async (req, res) => {
  try {
    const { code, language } = req.body;

    if (!code || !language) {
      return res.status(400).json({
        error: "Code and language are required",
      });
    }

    const prompt = `
You are an intelligent coding assistant.
Analyze the following ${language} code.

Keep the response concise and useful.
Use simple language.
Mention time and space complexity when applicable.

Code:
${code}
`;

    const explanation = await generateAIResponse(prompt);

    res.json({ explanation });
  } catch (error) {
    console.error("Explain error:", error.message);

    res.status(500).json({
      error: "Something went wrong while communicating with Gemini.",
    });
  }
});

// Debug API
app.post("/api/debug", async (req, res) => {
  try {
    const { code, language } = req.body;

    if (!code || !language) {
      return res.status(400).json({
        error: "Code and language are required",
      });
    }

    const prompt = `
You are an expert coding assistant.
Debug the following ${language} code.

If correct, say: No major issues found.

Otherwise explain:
1. Problem
2. Why it happens
3. Fix
4. Corrected code

Code:
${code}
`;

    const debug = await generateAIResponse(prompt);

    res.json({ debug });
  } catch (error) {
    console.error("Debug error:", error.message);

    res.status(500).json({
      error: "Something went wrong while debugging the code.",
    });
  }
});

// Optimize API
app.post("/api/optimize", async (req, res) => {
  try {
    const { code, language } = req.body;

    if (!code || !language) {
      return res.status(400).json({
        error: "Code and language are required",
      });
    }

    const prompt = `
You are an expert software engineer.
Review the following ${language} code.

Explain useful improvements, why they matter,
complexity and optimized code where appropriate.

Code:
${code}
`;

    const optimization = await generateAIResponse(prompt);

    res.json({ optimization });
  } catch (error) {
    console.error("Optimize error:", error.message);

    res.status(500).json({
      error: "Something went wrong while optimizing the code.",
    });
  }
});

// Local development
if (require.main === module) {
  const PORT = process.env.PORT || 3000;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

// Vercel serverless export
module.exports = app;
