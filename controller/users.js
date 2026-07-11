const User = require("../models/users.js");
const passport = require("passport");
const crypto = require("crypto");
const { sendOTPEmail } = require("../config/mailer.js");

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
const REMEMBER_ME_MAX_AGE = 30 * 24 * 60 * 60 * 1000; // 30 days

function generateOTP() {
    return String(Math.floor(100000 + Math.random() * 900000)); // 6 digits, no leading zero issues
}

function hashOTP(otp) {
    return crypto.createHash("sha256").update(otp).digest("hex");
}

module.exports.signUpPage = (req,res) => {
    res.render("users/signup.ejs");
};

module.exports.signUp = async (req,res) => {
    try {
        let { username, email, password } = req.body;
        const newUser = new User({ username, email });
        const registeredUser = await User.register(newUser, password);
        req.login(registeredUser, (err) =>  {
            if(err) {
                console.log(err);
                return next(err);
            }
            req.flash("success" , "Welcome to PromptLab");
            return res.redirect("/prompts");
        });
    } catch (error) {
        req.flash("error", error.message);
        res.redirect("/signup");
    }
}

module.exports.googleLogin = (req, res) => {
    req.flash("success", "Welcome to PromptLab!");
    res.redirect("/prompts");
};

module.exports.microsoftLogin = (req,res)=>{

    req.flash("success","Logged in with Microsoft!");
    res.redirect("/prompts");

};

module.exports.loginPage = (req,res) => {
    res.render("users/login.ejs");
};

module.exports.login = async (req, res) => {
    if (req.body.rememberMe) {
        req.session.cookie.maxAge = REMEMBER_ME_MAX_AGE;
    } else {
        // Session-only cookie: browser discards it on close, instead of
        // persisting for the default session lifetime set in server.js.
        req.session.cookie.expires = false;
    }
    req.flash("success", "Welcome back!");
    res.redirect("/prompts");
};

module.exports.forgotPasswordPage = (req, res) => {
    res.render("users/forgot-password.ejs");
};

module.exports.forgotPassword = async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always show the same message whether or not the account exists —
    // otherwise this endpoint becomes a way to check which emails are registered.
    const genericMessage = "If that email is registered, a reset code has been sent.";

    if (!user) {
        req.flash("success", genericMessage);
        return res.redirect("/forgot-password");
    }

    const otp = generateOTP();
    user.resetOTPHash = hashOTP(otp);
    user.resetOTPExpires = new Date(Date.now() + OTP_EXPIRY_MS);
    await user.save();

    try {
        await sendOTPEmail(user.email, otp);
    } catch (err) {
        console.error("Failed to send OTP email:", err.message);
        req.flash(
            "error",
            err.code === "NO_EMAIL_CONFIG"
                ? "Email sending isn't configured yet. Contact the site owner."
                : "Couldn't send the reset email. Try again in a moment."
        );
        return res.redirect("/forgot-password");
    }

    req.flash("success", genericMessage);
    res.redirect(`/reset-password?email=${encodeURIComponent(user.email)}`);
};

module.exports.resetPasswordPage = (req, res) => {
    const { email } = req.query;
    res.render("users/reset-password.ejs", { email: email || "" });
};

module.exports.resetPassword = async (req, res) => {
    const { email, otp, password, confirmPassword } = req.body;

    if (!email || !otp || !password) {
        req.flash("error", "All fields are required.");
        return res.redirect(`/reset-password?email=${encodeURIComponent(email || "")}`);
    }

    if (password !== confirmPassword) {
        req.flash("error", "Passwords don't match.");
        return res.redirect(`/reset-password?email=${encodeURIComponent(email)}`);
    }

    const user = await User.findOne({ email }).select("+resetOTPHash +resetOTPExpires");

    if (!user || !user.resetOTPHash || !user.resetOTPExpires) {
        req.flash("error", "Invalid or expired reset code. Request a new one.");
        return res.redirect("/forgot-password");
    }

    if (user.resetOTPExpires.getTime() < Date.now()) {
        req.flash("error", "This reset code has expired. Request a new one.");
        return res.redirect("/forgot-password");
    }

    if (hashOTP(otp) !== user.resetOTPHash) {
        req.flash("error", "Incorrect code. Check your email and try again.");
        return res.redirect(`/reset-password?email=${encodeURIComponent(email)}`);
    }

    await user.setPassword(password);
    user.resetOTPHash = undefined;
    user.resetOTPExpires = undefined;
    await user.save();

    req.flash("success", "Password updated. Log in with your new password.");
    res.redirect("/login");
};

module.exports.logout = (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        req.flash("success", "Logged out successfully");
        res.redirect("/login");
    });
};