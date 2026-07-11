const mongoose = require("mongoose");
const passportLocalMongoose = require("passport-local-mongoose").default;

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
    },
    googleId: {
        type: String
    },
    microsoftId:{
        type:String,
},
    resetOTPHash: {
        type: String,
        select: false, // never included in normal queries, only when explicitly requested
    },
    resetOTPExpires: {
        type: Date,
        select: false,
    },
});

userSchema.plugin(passportLocalMongoose, {
    usernameField: "email",
});

module.exports = mongoose.model("User", userSchema);