require("dotenv").config();
const express = require('express');
const app = express();
const path = require('path');
const ejsMate = require("ejs-mate");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const mongoose = require("mongoose");
const flash = require("connect-flash");
const passport = require("passport");
const methodOverride = require("method-override");
require("./config/passport");

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/AI_Token_Manager";
const SESSION_SECRET = process.env.SESSION_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

if (IS_PRODUCTION && !SESSION_SECRET) {
  // Fail loudly rather than silently running an insecure production session.
  throw new Error(
    "SESSION_SECRET environment variable is required in production. Set it before starting the server."
  );
}

const user = require("./routes/users.js");
const prompts = require("./routes/prompts.js");

async function main() {
  await mongoose.connect(MONGO_URI);
}

main()
  .then(() => {
    console.log("Connected to MongoDB");
  })
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    process.exit(1);
  });

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.engine("ejs", ejsMate);
app.use(methodOverride("_method"));

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Required on Render/Railway/Heroku/etc. so secure cookies work correctly
// behind their HTTPS-terminating reverse proxy.
if (IS_PRODUCTION) {
  app.set("trust proxy", 1);
}

const sessionStore = MongoStore.create({
  mongoUrl: MONGO_URI,
  touchAfter: 24 * 3600, // only rewrite session doc once/day if unchanged, reduces write load
});

sessionStore.on("error", (err) => {
  console.error("Session store error:", err.message);
});

console.log(process.env.EMAIL_USER);
console.log(process.env.EMAIL_PASS ? "PASS FOUND" : "PASS MISSING");

app.use(
  session({
    secret: SESSION_SECRET || "dev-only-insecure-secret",
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      secure: IS_PRODUCTION,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

app.use(flash());

app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.error = req.flash("error");
  res.locals.isAuthenticated = req.isAuthenticated ? req.isAuthenticated() : false;
  next();
});

app.get("/", (req, res) => {
  if (req.isAuthenticated && req.isAuthenticated()) {
    return res.redirect("/prompts");
  }
  res.sendFile(path.join(__dirname, "public", "landing", "index.html"));
});

app.use("/", user);
app.use("/prompts", prompts);

app.use((err, req, res, next) => {
  let { statusCode = 500, message = "Something went wrong" } = err;
  res.status(statusCode).render("layout/error.ejs", { message });
});

// Last-resort safety net: if something crashes the process unexpectedly
// (e.g. the DB drops mid-run and a dependent library mishandles it), log
// clearly and exit so a process manager can restart cleanly, instead of
// leaving a cryptic stack trace as the only clue.
process.on("uncaughtException", (err) => {
  console.error("Uncaught exception, shutting down:", err);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection, shutting down:", reason);
  process.exit(1);
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
