import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./AIAssistant.css";
import API_BASE_URL from "../config/api";

function AIAssistant() {
  const [language, setLanguage] = useState("English");
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Hello! I am Sahayak AI. Ask me anything about government schemes and benefits.",
      language: "English",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognitionRef = useRef(null);
  const audioRef = useRef(null);
  const playbackIdRef = useRef(0);
  const finalTranscriptRef = useRef("");
  const shouldSubmitRef = useRef(false);

  const languageCodes = {
    English: "en-IN",
    Telugu: "te-IN",
    Hindi: "hi-IN",
  };

  // Stop all audio
  const stopAudio = () => {
    playbackIdRef.current++;

    window.speechSynthesis?.cancel();

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }

    setIsSpeaking(false);
  };

  // Telugu voice using Sarvam AI
  const speakTelugu = async (text) => {
    stopAudio();

    const currentPlaybackId = playbackIdRef.current;

    try {
      setIsSpeaking(true);

      const response = await fetch(
       `${API_BASE_URL}/api/tts/speak`
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: text.slice(0, 2500),
            language: "Telugu",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.audio) {
        throw new Error("Unable to generate Telugu voice.");
      }

      if (currentPlaybackId !== playbackIdRef.current) return;

      const audioBytes = Uint8Array.from(
        atob(data.audio),
        (character) => character.charCodeAt(0)
      );

      const audioBlob = new Blob([audioBytes], {
        type: "audio/wav",
      });

      const audioURL = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioURL);

      audioRef.current = audio;

      audio.onended = () => {
        URL.revokeObjectURL(audioURL);

        if (currentPlaybackId === playbackIdRef.current) {
          audioRef.current = null;
          setIsSpeaking(false);
        }
      };

      audio.onerror = () => {
        URL.revokeObjectURL(audioURL);

        if (currentPlaybackId === playbackIdRef.current) {
          audioRef.current = null;
          setIsSpeaking(false);
        }

        console.error("Unable to play Telugu audio.");
      };

      await audio.play();
    } catch (error) {
      console.error("Telugu voice error:", error);

      if (currentPlaybackId === playbackIdRef.current) {
        setIsSpeaking(false);
      }
    }
  };

  // English and Hindi browser voice
  const speakBrowserVoice = (text, selectedLanguage) => {
    if (!("speechSynthesis" in window)) return;

    stopAudio();

    const currentPlaybackId = playbackIdRef.current;

    const cleanText = text.replace(/[*#_`]/g, "");

    const sentences =
      cleanText.match(/[^.!?।]+[.!?।]?/g) || [cleanText];

    let index = 0;

    const speakNext = () => {
      if (currentPlaybackId !== playbackIdRef.current) return;

      if (index >= sentences.length) {
        setIsSpeaking(false);
        return;
      }

      const speech = new SpeechSynthesisUtterance(
        sentences[index]
      );

      speech.lang = languageCodes[selectedLanguage];
      speech.rate = 0.9;
      speech.pitch = 1;

      setIsSpeaking(true);

      speech.onend = () => {
        if (currentPlaybackId !== playbackIdRef.current) return;

        index++;

        if (index < sentences.length) {
          speakNext();
        } else {
          setIsSpeaking(false);
        }
      };

      speech.onerror = () => {
        if (currentPlaybackId === playbackIdRef.current) {
          setIsSpeaking(false);
        }
      };

      window.speechSynthesis.speak(speech);
    };

    speakNext();
  };

  // Select voice according to language
  const speakResponse = (text, selectedLanguage) => {
    if (selectedLanguage === "Telugu") {
      speakTelugu(text);
    } else {
      speakBrowserVoice(text, selectedLanguage);
    }
  };

  // Send message to Gemini AI
  const sendMessage = async (text = input) => {
    const messageText = text.trim();

    if (!messageText || loading) return;

    stopAudio();

    const selectedLanguage = language;

    setMessages((previousMessages) => [
      ...previousMessages,
      {
        role: "user",
        text: messageText,
        language: selectedLanguage,
      },
    ]);

    setInput("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/ai/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: messageText,
            language: selectedLanguage,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "AI response failed.");
      }

      const reply =
        data.reply || "Sorry, I could not generate a response.";

      setMessages((previousMessages) => [
        ...previousMessages,
        {
          role: "assistant",
          text: reply,
          language: selectedLanguage,
        },
      ]);

      speakResponse(reply, selectedLanguage);
    } catch (error) {
      console.error("AI Assistant Error:", error);

      setMessages((previousMessages) => [
        ...previousMessages,
        {
          role: "assistant",
          text: "Sorry, something went wrong. Please try again.",
          language: selectedLanguage,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Start microphone
  const startListening = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Your browser does not support voice recognition. Please use Chrome.");
      return;
    }

    stopAudio();

    const recognition = new SpeechRecognition();

    recognition.lang = languageCodes[language];
    recognition.continuous = true;
    recognition.interimResults = true;

    recognitionRef.current = recognition;

    finalTranscriptRef.current = "";
    shouldSubmitRef.current = false;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      let interimTranscript = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const transcript = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          finalTranscriptRef.current += transcript + " ";
        } else {
          interimTranscript += transcript;
        }
      }

      setInput(
        finalTranscriptRef.current + interimTranscript
      );
    };

    recognition.onerror = (event) => {
      console.error("Microphone error:", event.error);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);

      if (shouldSubmitRef.current) {
        shouldSubmitRef.current = false;

        const spokenText = finalTranscriptRef.current.trim();

        if (spokenText) {
          sendMessage(spokenText);
        }
      }
    };

    recognition.start();
  };

  // Stop microphone and submit recognized question
  const stopListening = () => {
    shouldSubmitRef.current = true;
    recognitionRef.current?.stop();
  };

  // Clean up audio and microphone when leaving page
  useEffect(() => {
    return () => {
      playbackIdRef.current++;

      window.speechSynthesis?.cancel();

      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }

      recognitionRef.current?.stop();
    };
  }, []);

  return (
    <div className="ai-assistant-container">

      <div className="assistant-header">
        <Link to="/dashboard" className="back-link">
          ← Dashboard
        </Link>

        <h2>🤖 Sahayak AI Assistant</h2>

        <p>
          Ask questions about government schemes and benefits.
        </p>
      </div>

      <div className="language-selection">
        <label>Select Language: </label>

        <select
          value={language}
          onChange={(event) => {
            stopAudio();
            setLanguage(event.target.value);
          }}
          disabled={listening}
        >
          <option value="English">English</option>
          <option value="Telugu">తెలుగు</option>
          <option value="Hindi">हिन्दी</option>
        </select>
      </div>

      <div className="chat-container">

        <div className="chat-messages">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`message ${message.role}`}
            >
              <div className="message-content">

                <strong>
                  {message.role === "assistant"
                    ? "Sahayak AI"
                    : "You"}
                </strong>

                <p>{message.text}</p>

                {message.role === "assistant" && (
                  <button
                    type="button"
                    className="listen-button"
                    onClick={() =>
                      speakResponse(
                        message.text,
                        message.language || "English"
                      )
                    }
                  >
                    🔊 Listen Again
                  </button>
                )}

              </div>
            </div>
          ))}

          {loading && (
            <div className="message assistant">
              <div className="message-content">
                <p>Thinking... Please wait.</p>
              </div>
            </div>
          )}
        </div>

        {isSpeaking && (
          <button
            type="button"
            className="stop-button"
            onClick={stopAudio}
          >
            ⏹ Stop Audio
          </button>
        )}

        {listening && (
          <div className="listening-status">
            🎤 Listening... Speak your question.
          </div>
        )}

        <div className="chat-input-area">

          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Type your question or use the microphone..."
            rows="2"
            disabled={loading || listening}
          />

          <div className="chat-buttons">

            {!listening ? (
              <button
                type="button"
                className="mic-button"
                onClick={startListening}
                disabled={loading}
              >
                🎤 Speak
              </button>
            ) : (
              <button
                type="button"
                className="stop-button"
                onClick={stopListening}
              >
                ⏹ Stop Listening
              </button>
            )}

            <button
              type="button"
              className="send-button"
              onClick={() => sendMessage()}
              disabled={loading || listening || !input.trim()}
            >
              {loading ? "Sending..." : "Send"}
            </button>

          </div>
        </div>

      </div>
    </div>
  );
}

export default AIAssistant;
