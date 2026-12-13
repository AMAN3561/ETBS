const mongoose = require("mongoose");

const userSchema = mongoose.Schema({
    name: {type: String, required: true, trim: true, maxlength: 60},
    email: {type: String, required: true, unique: true, trim: true, lowercase: true},
    password: {type: String, required: true, select: false},
    role: {type: String, enum: ["User", "Admin"], default: "User"}
}, {timestamps: true});

module.exports = mongoose.model("User", userSchema);
