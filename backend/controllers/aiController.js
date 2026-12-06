import { GoogleGenAI } from "@google/genai";
import pool from "../config/db.js";

// Gemini configuration
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta"
});

// AI Assistant Controller
export const chatWithAI = async (req, res) => {
  try {
    const { message, language } = req.body;

    // Validate question
    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question."
      });
    }

    // Supported languages
    const supportedLanguages = [
      "English",
      "Telugu",
      "Hindi"
    ];

    const selectedLanguage =
      supportedLanguages.includes(language)
        ? language
        : "English";

    // STEP 1: Retrieve schemes from PostgreSQL
    const result = await pool.query(`
      SELECT
        scheme_name,
        ministry,
        category,
        description,
        benefits,
        eligibility,
        required_documents,
        state,
        official_url
      FROM schemes
      WHERE is_active = TRUE
      ORDER BY scheme_name ASC
    `);

    const schemes = result.rows;

    // STEP 2: Prepare database information
    const schemeInformation = JSON.stringify(
      schemes,
      null,
      2
    );

    // STEP 3: Create AI prompt
    const prompt = `
You are Sahayak AI, an intelligent government schemes
and public benefits assistant.

Your purpose is to help people understand government
schemes and benefits in simple language.

IMPORTANT INSTRUCTIONS:

1. Always respond in ${selectedLanguage}.

2. Use the following PostgreSQL database information
   as the primary source for scheme-related answers.

3. Explain scheme names, benefits, eligibility,
   required documents and application websites.

4. If the user asks which schemes are available,
   recommend relevant schemes from the database.

5. Explain eligibility requirements clearly.

6. Do not guarantee that a person will receive a
   government benefit.

7. Do not invent scheme details, financial assistance,
   eligibility requirements or application deadlines.

8. If the database does not contain the requested
   information, clearly say that the information
   is not available in the current scheme database.

9. If the user asks about a scheme that is not in
   the database, explain that you cannot verify
   its details from the available records.

10. Provide the official website when available.

11. Never ask users for passwords, OTPs, PINs or
    other confidential banking information.

12. Use simple, friendly language that everyone
    can understand.

13. Format answers clearly using headings and
    bullet points when useful.

GOVERNMENT SCHEMES FROM POSTGRESQL DATABASE:

${schemeInformation}

USER QUESTION:

${message}

Provide a helpful answer in ${selectedLanguage}.
`;

    // STEP 4: Generate Gemini response
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt
    });

    const reply =
      response.text ||
      "Sorry, I could not generate a response.";

    // STEP 5: Send response to frontend
    return res.status(200).json({
      success: true,
      reply: reply
    });

  } catch (error) {
    console.error("AI Assistant Error:", error);

    return res.status(500).json({
      success: false,
      message:
        "AI Assistant is temporarily unavailable. Please try again."
    });
  }
};