const GEMINI_MODEL = "gemini-2.5-flash";
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

const SYSTEM_INSTRUCTION = `You are a prompt engineering assistant. You will be given a prompt that a user intends to send to an AI model. Rewrite it to be clearer, more specific, and more professionally structured, while preserving the original intent and requirements exactly.

Rules:
- Do not add new requirements or change the meaning.
- Do not answer the prompt itself — only rewrite it.
- Remove vague language and replace it with concrete instructions where the intent is clear.
- Keep it concise; do not pad the prompt with unnecessary length.
- Return ONLY the rewritten prompt text. No preamble, no explanation, no markdown formatting, no quotation marks around it.`;

/**
 * Sends a prompt to Gemini for rewriting. Throws a descriptive error on failure
 * so the controller can decide how to surface it (missing key, rate limit, etc.)
 * @param {string} text
 * @returns {Promise<string>} the rewritten prompt text
 */
async function improveWithGemini(text) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        const err = new Error(
            "GEMINI_API_KEY is not configured. Add it to your .env file to enable AI Improve."
        );
        err.code = "NO_API_KEY";
        throw err;
    }

    if (!text || !text.trim()) {
        const err = new Error("Nothing to improve — the prompt is empty.");
        err.code = "EMPTY_INPUT";
        throw err;
    }

    const response = await fetch(GEMINI_ENDPOINT, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
            system_instruction: {
                parts: [{ text: SYSTEM_INSTRUCTION }],
            },
            contents: [
                {
                    role: "user",
                    parts: [{ text }],
                },
            ],
            generationConfig: {
                temperature: 0.4,
                maxOutputTokens: 1024,
            },
        }),
    });

    if (!response.ok) {
        const errorBody = await response.text().catch(() => "");
        const err = new Error(
            `Gemini API request failed (${response.status}): ${errorBody.slice(0, 300)}`
        );
        err.code = response.status === 429 ? "RATE_LIMITED" : "API_ERROR";
        throw err;
    }

    const data = await response.json();
    const improved = data?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!improved || !improved.trim()) {
        const err = new Error("Gemini returned an empty response. Try again.");
        err.code = "EMPTY_RESPONSE";
        throw err;
    }

    return improved.trim();
}

module.exports = { improveWithGemini };
