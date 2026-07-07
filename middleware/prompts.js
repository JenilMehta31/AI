const Prompt = require("../models/prompt.js");

module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.flash("error", "You must be logged in to do that");
        return res.redirect("/login");
    }
    next();
};

module.exports.isOwner = async (req, res, next) => {
    const { id } = req.params;
    const prompt = await Prompt.findById(id);

    if (!prompt) {
        req.flash("error", "Prompt not found");
        return res.redirect("/prompts");
    }

    if (!prompt.owner.equals(req.user._id)) {
        req.flash("error", "You don't have permission to do that");
        return res.redirect("/prompts");
    }

    next();
};