const env = require("../config/env");
const logger = require("../utils/logger");

/**
 * AI SERVICE — generates the 2-letter school code from the school name.
 *
 * The plan: admin types the school name, AI produces a short 2-letter code,
 * e.g. "AK Academy" → "AK", "The Educator" → "TE".
 *
 * Implementation:
 * - When AI_API_KEY is set, calls any OpenAI-compatible chat-completions
 *   endpoint (OpenAI, Groq, DeepSeek, ...) with a strict prompt.
 * - The response is validated to exactly 2 letters; anything else falls back.
 * - When AI is not configured, a deterministic fallback is used:
 *   first letters of the first two words ("The Educator" → "TE",
 *   "AK Academy" → "AA"), or the first two letters of a single word.
 */

const fallbackCode = (name) => {
  const clean = String(name || "")
    .replace(/[^a-zA-Z0-9 ]/g, " ")
    .trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  const single = (words[0] || "SC").toUpperCase();
  return single.slice(0, 2) || "SC";
};

/**
 * Asks the configured AI model for a 2-letter school code.
 * Returns null on any failure so callers can fall back.
 */
const askAiForCode = async (schoolName) => {
  if (!env.aiApiKey) return null;

  const prompt = [
    "You generate 2-letter short codes for school names.",
    "Reply with ONLY 2 uppercase letters, no punctuation, no explanation.",
    `School name: ${schoolName}`,
  ].join("\n");

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(`${env.aiBaseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.aiApiKey}`,
      },
      body: JSON.stringify({
        model: env.aiModel,
        messages: [{ role: "user", content: prompt }],
        temperature: 0,
        max_tokens: 4,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) {
      logger.warn(`[AI] school-code request failed: ${res.status} ${res.statusText}`);
      return null;
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || "";
    const match = String(text).match(/[A-Za-z]{2}/);
    return match ? match[0].toUpperCase() : null;
  } catch (err) {
    logger.warn(`[AI] school-code request error: ${err.message}`);
    return null;
  }
};

/**
 * Returns a 2-letter school code (AI when available, deterministic fallback).
 * @param {string} schoolName
 * @returns {Promise<string>}
 */
const generateAiShortCode = async (schoolName) => {
  const aiCode = await askAiForCode(schoolName);
  return aiCode || fallbackCode(schoolName);
};

module.exports = { generateAiShortCode, fallbackCode };
