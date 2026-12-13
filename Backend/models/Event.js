const mongoose = require("mongoose");

const eventSchema = mongoose.Schema({
    eventCode: {type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 24},
    name: {type: String, required: true, trim: true, maxlength: 90},
    venue: {type: String, required: true, trim: true, maxlength: 120},
    category: {
        type: String,
        required: true,
        enum: ["Music", "Comedy", "Sports", "Theatre", "Tech", "Art", "Concert", "Conference"]
    },
    dateTime: {type: Date, required: true, index: true},
    ticketPrice: {type: Number, required: true, min: 0, max: 1000000},
    seatsAvailable: {type: Number, required: true, min: 0, validate: Number.isInteger},
    capacity: {type: Number, required: true, min: 0, max: 1000000, validate: Number.isInteger},
    cover: {type: String, enum: ["festival", "club", "live"], default: undefined}
}, {timestamps: true});

module.exports = mongoose.model("Event", eventSchema);
