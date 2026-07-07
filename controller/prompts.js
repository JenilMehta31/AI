const Prompt = require("../models/prompt.js");
const PromptVersion = require("../models/promptVersion.js");
const { analyzePrompt, buildOptimizedText } = require("../config/analyzePrompt.js");
const { countTokens } = require("../config/tokenizer.js");
const modelRates = require("../config/modelRates.js");

module.exports.index = async (req, res) => {
    const prompts = await Prompt.find({ owner: req.user._id }).sort({ updatedAt: -1 });
    res.render("prompts/index.ejs", { prompts });
};

module.exports.renderNewForm = (req, res) => {
    res.render("prompts/new.ejs", { modelRates });
};

module.exports.create = async (req, res) => {
    const { title, content, category } = req.body;
    const tokenCount = countTokens(content);

    const prompt = new Prompt({
        owner: req.user._id,
        title,
        currentContent: content,
        currentTokenCount: tokenCount,
        category: category || "general",
    });

    const firstVersion = new PromptVersion({
        prompt: prompt._id,
        owner: req.user._id,
        content,
        tokenCount,
        versionNumber: 1,
    });

    prompt.activeVersion = firstVersion._id;

    await firstVersion.save();
    await prompt.save();

    req.flash("success", "Prompt created");
    res.redirect(`/prompts/${prompt._id}`);
};

module.exports.show = async (req, res) => {
    const { id } = req.params;
    const prompt = await Prompt.findById(id);

    if (!prompt || !prompt.owner.equals(req.user._id)) {
        req.flash("error", "Prompt not found");
        return res.redirect("/prompts");
    }

    const versions = await PromptVersion.find({ prompt: id }).sort({ versionNumber: -1 });
    res.render("prompts/show.ejs", { prompt, versions, modelRates });
};

module.exports.update = async (req, res) => {
    const { id } = req.params;
    const { title, content, category } = req.body;

    const prompt = await Prompt.findById(id);

    const contentChanged = content !== prompt.currentContent;
    const tokenCount = countTokens(content);

    if (contentChanged) {
        const versionCount = await PromptVersion.countDocuments({ prompt: id });
        const newVersion = new PromptVersion({
            prompt: id,
            owner: req.user._id,
            content,
            tokenCount,
            versionNumber: versionCount + 1,
        });
        await newVersion.save();
        prompt.activeVersion = newVersion._id;
    }

    prompt.title = title;
    prompt.currentContent = content;
    prompt.currentTokenCount = tokenCount;
    prompt.category = category || prompt.category;
    await prompt.save();

    req.flash("success", "Prompt updated");
    res.redirect(`/prompts/${id}`);
};

module.exports.destroy = async (req, res) => {
    const { id } = req.params;
    await PromptVersion.deleteMany({ prompt: id });
    await Prompt.findByIdAndDelete(id);

    req.flash("success", "Prompt deleted");
    res.redirect("/prompts");
};

module.exports.duplicate = async (req, res) => {
    const { id } = req.params;
    const original = await Prompt.findById(id);

    if (!original || !original.owner.equals(req.user._id)) {
        req.flash("error", "Prompt not found");
        return res.redirect("/prompts");
    }

    const tokenCount = countTokens(original.currentContent);

    const newPrompt = new Prompt({
        owner: req.user._id,
        title: `${original.title} (Copy)`,
        currentContent: original.currentContent,
        currentTokenCount: tokenCount,
        category: original.category,
    });

    const firstVersion = new PromptVersion({
        prompt: newPrompt._id,
        owner: req.user._id,
        content: original.currentContent,
        tokenCount,
        versionNumber: 1,
    });

    newPrompt.activeVersion = firstVersion._id;

    await firstVersion.save();
    await newPrompt.save();

    req.flash("success", "Prompt duplicated");
    res.redirect(`/prompts/${newPrompt._id}`);
};

module.exports.countTokensLive = (req, res) => {
    const { content } = req.body;
    const tokenCount = countTokens(content || "");
    res.json({ tokenCount });
};

module.exports.analyze = (req, res) => {
    const { content } = req.body;
    const text = content || "";

    const suggestions = analyzePrompt(text);
    const optimizedText = buildOptimizedText(text);

    res.json({
        suggestions,
        originalTokenCount: countTokens(text),
        optimizedText,
        optimizedTokenCount: countTokens(optimizedText),
    });
};