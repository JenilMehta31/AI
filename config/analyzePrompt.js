const { countTokens } = require("./tokenizer.js");
const FILLERS = require("./fillerPhrases.js");

function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitSentences(text) {
    return (text.match(/[^.!?\n]+[.!?\n]?/g) || [])
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
}

function wordSet(sentence) {
    return new Set(
        sentence
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, "")
            .split(/\s+/)
            .filter(Boolean)
    );
}

function jaccardSimilarity(setA, setB) {
    if (!setA.size && !setB.size) return 0;
    let intersection = 0;
    setA.forEach((w) => {
        if (setB.has(w)) intersection++;
    });
    const unionSize = setA.size + setB.size - intersection;
    return unionSize === 0 ? 0 : intersection / unionSize;
}

const DUPLICATE_SIMILARITY_THRESHOLD = 0.6;
const MIN_WORDS_FOR_DUPLICATE_CHECK = 4;

function findRepeatedInstructions(text) {
    const sentences = splitSentences(text).filter(
        (s) => (s.match(/\S+/g) || []).length >= MIN_WORDS_FOR_DUPLICATE_CHECK
    );

    const flagged = [];
    const seenIndices = new Set();

    for (let i = 0; i < sentences.length; i++) {
        if (seenIndices.has(i)) continue;
        const setA = wordSet(sentences[i]);

        for (let j = i + 1; j < sentences.length; j++) {
            if (seenIndices.has(j)) continue;
            const setB = wordSet(sentences[j]);
            const similarity = jaccardSimilarity(setA, setB);

            if (similarity >= DUPLICATE_SIMILARITY_THRESHOLD) {
                flagged.push({
                    first: sentences[i],
                    duplicate: sentences[j],
                    similarity: Math.round(similarity * 100),
                    tokensSaved: countTokens(sentences[j]),
                });
                seenIndices.add(j);
            }
        }
    }

    return flagged;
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

    const repeated = findRepeatedInstructions(text);
    repeated.forEach(({ first, duplicate, similarity, tokensSaved }) => {
        suggestions.push({
            type: "duplicate",
            phrase: duplicate.length > 80 ? duplicate.slice(0, 80) + "…" : duplicate,
            note: `~${similarity}% similar to an earlier instruction: "${
                first.length > 60 ? first.slice(0, 60) + "…" : first
            }"`,
            occurrences: 1,
            tokensSaved,
        });
    });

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