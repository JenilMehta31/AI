const Prompt = require("../models/prompt.js");
const PromptVersion = require("../models/promptVersion.js");
const { analyzePrompt, buildOptimizedText } = require("../config/analyzePrompt.js");
const { countTokens, tokenizeToChunks } = require("../config/tokenizer.js");
const modelRates = require("../config/modelRates.js");
const { diffWords } = require("diff");
const PDFDocument = require("pdfkit");
const crypto = require("crypto");
const { generatePromptReport } = require("../config/generateReport.js");
const { improveWithGemini } = require("../config/geminiImprove.js");

module.exports.index = async (req, res) => {
    const prompts = await Prompt.find({ owner: req.user._id }).sort({ updatedAt: -1 });
    res.render("prompts/index.ejs", { prompts });
};

const promptTemplates = require("../config/promptTemplates.js");

module.exports.renderNewForm = (req, res) => {
    res.render("prompts/new.ejs", { modelRates, promptTemplates });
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

module.exports.diffVersions = async (req, res) => {
    const { id } = req.params;
    const versions = await PromptVersion.find({ prompt: id }).sort({ versionNumber: 1 });

    if (!versions.length) {
        req.flash("error", "No versions found for this prompt");
        return res.redirect(`/prompts/${id}`);
    }

    const requestedFrom = parseInt(req.query.from, 10);
    const requestedTo = parseInt(req.query.to, 10);

    const fromVersion =
        versions.find((v) => v.versionNumber === requestedFrom) || versions[0];
    const toVersion =
        versions.find((v) => v.versionNumber === requestedTo) ||
        versions[versions.length - 1];

    const prompt = await Prompt.findById(id);
    if (!prompt || !prompt.owner.equals(req.user._id)) {
        req.flash("error", "Prompt not found");
        return res.redirect("/prompts");
    }

    const changes = diffWords(fromVersion.content, toVersion.content);

    const tokenCountDelta = toVersion.tokenCount - fromVersion.tokenCount;

    const costComparison = modelRates.map((model) => {
        const fromCost = (fromVersion.tokenCount / 1_000_000) * model.ratePerMillion;
        const toCost = (toVersion.tokenCount / 1_000_000) * model.ratePerMillion;
        return {
            ...model,
            fromCost,
            toCost,
            costDelta: toCost - fromCost,
        };
    });

    res.render("prompts/diff.ejs", {
        prompt,
        versions,
        fromVersion,
        toVersion,
        changes,
        tokenCountDelta,
        costComparison,
    });
};

module.exports.downloadReport = async (req, res) => {
    const { id } = req.params;
    const prompt = await Prompt.findById(id);

    if (!prompt || !prompt.owner.equals(req.user._id)) {
        req.flash("error", "Prompt not found");
        return res.redirect("/prompts");
    }

    const versions = await PromptVersion.find({ prompt: id }).sort({ versionNumber: 1 });
    if (!versions.length) {
        req.flash("error", "No versions found for this prompt");
        return res.redirect(`/prompts/${id}`);
    }

    const suggestions = analyzePrompt(prompt.currentContent || "");

    const safeFilename = prompt.title.replace(/[^a-z0-9\-_ ]/gi, "").trim().replace(/\s+/g, "-") || "prompt";

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${safeFilename}-report.pdf"`);

    const doc = new PDFDocument({ margin: 50, size: "A4" });
    doc.pipe(res);
    generatePromptReport(doc, { prompt, versions, suggestions });
    doc.end();
};

module.exports.share = async (req, res) => {
    const { id } = req.params;
    const prompt = await Prompt.findById(id);

    if (!prompt || !prompt.owner.equals(req.user._id)) {
        req.flash("error", "Prompt not found");
        return res.redirect("/prompts");
    }

    if (!prompt.shareToken) {
        prompt.shareToken = crypto.randomBytes(12).toString("hex");
    }
    prompt.isShared = true;
    await prompt.save();

    res.json({ shareUrl: `${req.protocol}://${req.get("host")}/prompts/shared/${prompt.shareToken}` });
};

module.exports.unshare = async (req, res) => {
    const { id } = req.params;
    const prompt = await Prompt.findById(id);

    if (!prompt || !prompt.owner.equals(req.user._id)) {
        req.flash("error", "Prompt not found");
        return res.redirect("/prompts");
    }

    prompt.isShared = false;
    await prompt.save();

    req.flash("success", "Link sharing turned off");
    res.redirect(`/prompts/${id}`);
};

// Public route — no auth. Only exposes what's needed for a read-only view.
module.exports.viewShared = async (req, res) => {
    const { token } = req.params;
    const prompt = await Prompt.findOne({ shareToken: token, isShared: true });

    if (!prompt) {
        return res.status(404).render("layout/error.ejs", {
            message: "This shared prompt doesn't exist or is no longer being shared.",
        });
    }

    const suggestions = analyzePrompt(prompt.currentContent || "");

    res.render("prompts/shared.ejs", { prompt, suggestions, modelRates });
};

module.exports.aiImprove = async (req, res) => {
    const { content } = req.body;

    try {
        const improvedText = await improveWithGemini(content || "");
        res.json({
            improvedText,
            originalTokenCount: countTokens(content || ""),
            improvedTokenCount: countTokens(improvedText),
        });
    } catch (err) {
        const statusByCode = {
            NO_API_KEY: 501,
            EMPTY_INPUT: 400,
            RATE_LIMITED: 429,
            EMPTY_RESPONSE: 502,
            API_ERROR: 502,
        };
        const status = statusByCode[err.code] || 500;
        res.status(status).json({ error: err.message, code: err.code || "UNKNOWN" });
    }
};

module.exports.countTokensLive = (req, res) => {
    const { content } = req.body;
    const tokenCount = countTokens(content || "");
    res.json({ tokenCount });
};

module.exports.tokenizeChunks = (req, res) => {
    const { content } = req.body;
    const chunks = tokenizeToChunks(content || "");
    res.json({ chunks });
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