const express = require("express");
const router = express.Router();
const wrapAsync = require("../config/wrapAsync.js");
const promptController = require("../controller/prompts.js");
const { isLoggedIn, isOwner } = require("../middleware/prompts.js");

router
    .route("/")
    .get(isLoggedIn, wrapAsync(promptController.index))
    .post(isLoggedIn, wrapAsync(promptController.create));

router.get("/new", isLoggedIn, promptController.renderNewForm);

router.post("/count", isLoggedIn, promptController.countTokensLive);
router.post("/tokenize-chunks", isLoggedIn, promptController.tokenizeChunks);
router.post("/analyze", isLoggedIn, promptController.analyze);
router.post("/:id/duplicate", isLoggedIn, isOwner, wrapAsync(promptController.duplicate));
router.get("/:id/diff", isLoggedIn, isOwner, wrapAsync(promptController.diffVersions));

router
    .route("/:id")
    .get(isLoggedIn, wrapAsync(promptController.show))
    .put(isLoggedIn, isOwner, wrapAsync(promptController.update))
    .delete(isLoggedIn, isOwner, wrapAsync(promptController.destroy));

module.exports = router;