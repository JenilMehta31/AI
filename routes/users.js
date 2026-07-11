const passport = require("passport");
const express = require('express');
const wrapAsync = require("../config/wrapAsync.js");
const router = express.Router({mergeParams: true});
const User = require("../models/users.js");
const userController = require("../controller/users.js");

router
    .route("/signup")
    .get(wrapAsync(userController.signUpPage))
    .post(wrapAsync(userController.signUp));

router.get(
    "/auth/google",
    passport.authenticate("google", {
        scope: ["profile", "email"],
    })
);

router.get(
    "/auth/google/callback",
    passport.authenticate("google", {
        failureRedirect: "/login",
    }),
    userController.googleLogin
);

router.get(
    "/auth/microsoft",
    passport.authenticate("microsoft")
);

router.get(
    "/auth/microsoft/callback",
    passport.authenticate("microsoft", {
        failureRedirect: "/login"
    }),
    userController.microsoftLogin
);

router
    .route("/login")
    .get(wrapAsync(userController.loginPage))
    .post(
        passport.authenticate("local", {
            failureRedirect: "/login",
            failureFlash: true,
        }),
        userController.login
    );

router
    .route("/forgot-password")
    .get(userController.forgotPasswordPage)
    .post(wrapAsync(userController.forgotPassword));

router
    .route("/reset-password")
    .get(userController.resetPasswordPage)
    .post(wrapAsync(userController.resetPassword));

router.get("/logout", wrapAsync(userController.logout));

module.exports = router;