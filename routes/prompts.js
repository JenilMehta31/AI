const express = require("express");
const router = express.Router();
const wrapAsync = require("../config/wrapAsync.js");
const promptController = require("../controller/prompts.js");
const { isLoggedIn, isOwner } = require("../middleware/prompts.js");

router.get("/shared/:token", wrapAsync(promptController.viewShared)); // public, no auth

router
    .route("/")
    .get(isLoggedIn, wrapAsync(promptController.index))
    .post(isLoggedIn, wrapAsync(promptController.create));

router.get("/new", isLoggedIn, promptController.renderNewForm);

router.post("/count", isLoggedIn, promptController.countTokensLive);
router.post("/tokenize-chunks", isLoggedIn, promptController.tokenizeChunks);
router.post("/analyze", isLoggedIn, promptController.analyze);
router.post("/ai-improve", isLoggedIn, promptController.aiImprove);
router.post("/:id/duplicate", isLoggedIn, isOwner, wrapAsync(promptController.duplicate));
router.get("/:id/diff", isLoggedIn, isOwner, wrapAsync(promptController.diffVersions));
router.get("/:id/report", isLoggedIn, isOwner, wrapAsync(promptController.downloadReport));
router.post("/:id/share", isLoggedIn, isOwner, wrapAsync(promptController.share));
router.post("/:id/unshare", isLoggedIn, isOwner, wrapAsync(promptController.unshare));

router
    .route("/:id")
    .get(isLoggedIn, wrapAsync(promptController.show))
    .put(isLoggedIn, isOwner, wrapAsync(promptController.update))
    .delete(isLoggedIn, isOwner, wrapAsync(promptController.destroy));

module.exports = router;