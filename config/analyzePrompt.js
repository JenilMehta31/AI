const { countTokens } = require("./tokenizer.js");
const FILLERS = require("./fillerPhrases.js");

function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports.analyzePrompt = (text) => {
    const suggestions = [];
    const lower = text.toLowerCase();

    FILLERS.forEach(({ phrase, replacement }) => {
        const re = new RegExp(escapeRegex(phrase), "gi");
        const matches = lower.match(re);

        if (matches && matches.length) {
            const phraseTokens = countTokens(phrase);
            const replacementTokens = replacement ? countTokens(replacement) : 0;
            const savingsPerOccurrence = phraseTokens - replacementTokens;
            const totalSavings = savingsPerOccurrence * matches.length;

            suggestions.push({
                type: "filler",
                phrase,
                replacement: replacement || "(remove)",
                occurrences: matches.length,
                tokensSaved: totalSavings,
            });
        }
    });

    const multiSpace = text.match(/ {2,}/g);
    if (multiSpace) {
        suggestions.push({
            type: "formatting",
            phrase: "repeated spaces",
            occurrences: multiSpace.length,
            note: "Collapse double spaces to single.",
        });
    }

    const blankLines = text.match(/\n{3,}/g);
    if (blankLines) {
        suggestions.push({
            type: "formatting",
            phrase: "excess blank lines",
            occurrences: blankLines.length,
            note: "Two or more consecutive blank lines can usually be one.",
        });
    }

    const longSentences = (text.match(/[^.!?]+[.!?]/g) || []).filter(
        (s) => (s.trim().match(/\S+/g) || []).length > 40
    );
    if (longSentences.length) {
        suggestions.push({
            type: "structure",
            phrase: "long sentences (40+ words)",
            occurrences: longSentences.length,
            note: "Consider splitting into shorter, more direct instructions.",
        });
    }

    return suggestions;
};

module.exports.buildOptimizedText = (text) => {
    let result = text;

    // Apply filler-phrase replacements (longest phrases first, so substrings don't interfere)
    const sortedFillers = [...FILLERS].sort((a, b) => b.phrase.length - a.phrase.length);

    sortedFillers.forEach(({ phrase, replacement }) => {
        const re = new RegExp(escapeRegex(phrase), "gi");
        result = result.replace(re, replacement || "");
    });

    // Clean up formatting side-effects from removals
    result = result.replace(/ {2,}/g, " ");
    result = result.replace(/\n{3,}/g, "\n\n");
    result = result.replace(/ +([.,!?])/g, "$1");
    result = result.replace(/^\s+|\s+$/g, "");

    return result;
};