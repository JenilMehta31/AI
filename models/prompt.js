const mongoose = require("mongoose");

const promptSchema = new mongoose.Schema(
    {
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        currentContent: {
            type: String,
            required: true,
        },
        currentTokenCount: {
            type: Number,
            default: 0,
        },
        category: {
            type: String,
            enum: ['general', 'coding', 'writing', 'analysis', 'creative', 'other'],
            default: 'general',
        },
        activeVersion: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "PromptVersion",
        },
        shareToken: {
            type: String,
            unique: true,
            sparse: true, // allows many docs with no token (null) without violating uniqueness
        },
        isShared: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

module.exports = mongoose.model("Prompt", promptSchema);