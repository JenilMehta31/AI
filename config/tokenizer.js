const { encode, decodeGenerator } = require("gpt-tokenizer");

module.exports.countTokens = (text) => {
    return encode(text).length;
};

// Splits text into an ordered array of token-chunk strings, e.g.
// "Hello world!" -> ["Hello", " world", "!"]
// Each chunk already includes its own leading space (if any), so
// consumers should render chunks back-to-back without adding extra spaces.
module.exports.tokenizeToChunks = (text) => {
    if (!text) return [];
    const ids = encode(text);
    const chunks = [];
    for (const decoded of decodeGenerator(ids)) {
        chunks.push(decoded);
    }
    return chunks;
};