const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const MicrosoftStrategy = require("passport-microsoft").Strategy;
const User = require("../models/users");
passport.use(new LocalStrategy({ usernameField: "email" }, User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: "/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value;

        // 1. Check if Google account already exists
        let user = await User.findOne({ googleId: profile.id });

        // 2. If not, check if a local account exists with the same email
        if (!user) {
          user = await User.findOne({ email });

          if (user) {
            // Link Google account to the existing user
            user.googleId = profile.id;
            await user.save();
          }
        }

        // 3. If no user exists at all, create a new one
        if (!user) {
          user = await User.create({
            username: profile.displayName,
            email: email,
            googleId: profile.id,
          });
        }

        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);

passport.use(
  new MicrosoftStrategy(
    {
      clientID: process.env.MICROSOFT_CLIENT_ID,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
      callbackURL: "/auth/microsoft/callback",
      scope: ["user.read"],
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails[0].value;

        // Check if Microsoft account already exists
        let user = await User.findOne({
          microsoftId: profile.id,
        });

        // If not, check if a local/Google account exists with the same email
        if (!user) {
          user = await User.findOne({ email });

          if (user) {
            // Link Microsoft account
            user.microsoftId = profile.id;
            await user.save();
          }
        }

        // If user doesn't exist, create one
        if (!user) {
          user = await User.create({
            username: profile.displayName,
            email,
            microsoftId: profile.id,
          });
        }

        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }
  )
);