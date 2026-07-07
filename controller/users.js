const User = require("../models/users.js");
const passport = require("passport");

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
            req.flash("success" , "Welcome to AI Token Manager");
            return res.redirect("/prompts");
        });
    } catch (error) {
        req.flash("error", error.message);
        res.redirect("/signup");
    }
}

module.exports.googleLogin = (req, res) => {
    req.flash("success", "Welcome to AI Tokenizer!");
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
    req.flash("success", "Welcome back!");
    res.redirect("/prompts");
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