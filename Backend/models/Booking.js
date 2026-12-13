const mongoose = require("mongoose");

const bookingSchema = mongoose.Schema({
    userId: {type: mongoose.Schema.Types.ObjectId, ref: "User", required: true},
    eventId: {type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true},
    tickets: {type: Number, required: true, min: 1, validate: Number.isInteger},
    ticketPrice: {type: Number, required: true, min: 0},
    totalPrice: {type: Number, required: true, min: 0},
    status: {type: String, enum: ["confirmed", "cancelled"], default: "confirmed"},
    cancelledAt: Date,
    // Keep the original event details for cancelled tickets if an admin deletes the event.
    eventSnapshot: {
        eventCode: String, name: String, venue: String, category: String, dateTime: Date, cover: String
    }
}, {timestamps: true});

bookingSchema.index({userId: 1, createdAt: -1});
module.exports = mongoose.model("Booking", bookingSchema);
