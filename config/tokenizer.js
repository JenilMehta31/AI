const { encode } = require("gpt-tokenizer");

module.exports.countTokens = (text) => {
    return encode(text).length;
};