require("dotenv").config();
const express = require('express');
const app = express();
const path = require('path');
const ejsMate = require("ejs-mate");
const session = require("express-session");
const mongoose = require("mongoose");   
const flash = require("connect-flash");
const passport = require("passport");
const User = require("./models/users.js");
require("./config/passport");
const port = 3000;



const user = require("./routes/users.js");
const prompts = require("./routes/prompts.js");


main()
  .then(() => {
    console.log("Connected to MongoDB");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect("mongodb://127.0.0.1:27017/AI_Token_Manager");
}

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.engine("ejs", ejsMate);
const methodOverride = require("method-override");
app.use(methodOverride("_method"));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(
  session({
    secret: "mysupersecretcode",
    resave: false,
    saveUninitialized: true,
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use(flash());

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});

app.use((req,res,next) => {
    res.locals.success = req.flash("success");
    res.locals.error  = req.flash("error");
    next();
});

app.get("/", (req, res) => {
  res.redirect("/prompts");
});

app.use("/", user);
app.use("/prompts", prompts);

app.use((err, req, res, next) => {
    let { statusCode = 500, message = "Something went wrong" } = err;
    res.status(statusCode).render("layout/error.ejs", {message});
});