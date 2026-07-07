const mongoose = require("mongoose");

const promptVersionSchema = new mongoose.Schema(
    {
        prompt: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Prompt",
            required: true,
            index: true,
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        content: {
            type: String,
            required: true,
        },
        tokenCount: {
            type: Number,
            default: 0,
        },
        versionNumber: {
            type: Number,
            required: true,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("PromptVersion", promptVersionSchema);