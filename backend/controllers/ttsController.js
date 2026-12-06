export const generateSpeech = async (req, res) => {
  try {
    const { text, language } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Text is required."
      });
    }

    const languageCodes = {
      English: "en-IN",
      Telugu: "te-IN",
      Hindi: "hi-IN"
    };

    const languageCode = languageCodes[language];

    if (!languageCode) {
      return res.status(400).json({
        success: false,
        message: "Unsupported language."
      });
    }

    const response = await fetch(
      "https://api.sarvam.ai/text-to-speech",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": process.env.SARVAM_API_KEY
        },
        body: JSON.stringify({
          text: text.slice(0, 2500),
          target_language_code: languageCode,
          language_code: languageCode,
          model: "bulbul:v3",
          speaker: "shubh",
          output_audio_codec: "wav"
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Sarvam Error:", data);

      return res.status(response.status).json({
        success: false,
        message: "Unable to generate voice."
      });
    }

    res.status(200).json({
      success: true,
      audio: data.audios[0]
    });

  } catch (error) {
    console.error("Text-to-speech error:", error);

    res.status(500).json({
      success: false,
      message: "Voice generation failed."
    });
  }
};