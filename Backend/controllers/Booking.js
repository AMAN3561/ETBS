const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Event = require("../models/Event");

const BookingError = require("../utils/BookingError");

exports.bookTickets = async(req, res, next)=>{
    try{
        const {eventId} = req.params;
        const {tickets} = req.body ?? {};
        const userId = req.user.id;
        if(!Number.isSafeInteger(tickets) || tickets < 1){
            return res.status(400).json({success: false, message: "Tickets must be a whole number of at least 1"});
        }

        const booking = await mongoose.connection.transaction(async session=>{
            // 1. Check availability and deduct seats in the same write.
            const event = await Event.findOneAndUpdate(
                {_id: eventId, dateTime: {$gt: new Date()}, seatsAvailable: {$gte: tickets}},
                {$inc: {seatsAvailable: -tickets}},
                {session, returnDocument: "after"}
            );
            if(!event){
                const existingEvent = await Event.findById(eventId).session(session);
                if(!existingEvent) throw new BookingError(404, "Event not found");
                if(existingEvent.dateTime <= new Date()) throw new BookingError(409, "Event has already started");
                throw new BookingError(409, "Not enough seats available");
            }

            // 2. Multiply in whole paise so 3 tickets at ₹99.95 cost exactly ₹299.85.
            const {name, venue, category, dateTime, eventCode, ticketPrice, cover} = event;
            const totalPrice = Math.round(ticketPrice * 100) * tickets / 100;
            const [newBooking] = await Booking.create([{
                userId, eventId, tickets, ticketPrice, totalPrice,
                eventSnapshot: {name, venue, category, dateTime, eventCode, cover}
            }], {session});
            return newBooking;
        });
        return res.status(201).json({success: true, booking, message: "Booking confirmed"});
    }
    catch(error){
        next(error);
    }
};

exports.getMyBookings = async(req, res, next)=>{
    try{
        const bookings = await Booking.find({userId: req.user.id})
                                      .sort({createdAt: -1})
                                      .populate("eventId", "name venue category dateTime eventCode cover");
        return res.status(200).json({success: true, bookings});
    }
    catch(error){
        next(error);
    }
};

exports.cancelBooking = async(req, res, next)=>{
    try{
        const {bookingId} = req.params;
        const userId = req.user.id;
        const booking = await mongoose.connection.transaction(async session=>{
            // 1. A retry after a concurrent cancellation sees the updated status.
            const record = await Booking.findById(bookingId).session(session);
            if(!record) throw new BookingError(404, "Booking not found");
            if(!record.userId.equals(userId)) throw new BookingError(403, "You can only cancel your own booking");
            if(record.status === "cancelled") throw new BookingError(409, "Booking already cancelled");

            // 2. Check the current start time, including any admin reschedule.
            const result = await Event.updateOne(
                {_id: record.eventId, dateTime: {$gt: new Date()}},
                {$inc: {seatsAvailable: record.tickets}},
                {session}
            );
            if(!result.matchedCount) throw new BookingError(409, "Event has already started or is unavailable");

            record.status = "cancelled";
            record.cancelledAt = new Date();
            return record.save({session});
        });
        return res.status(200).json({success: true, booking, message: "Booking cancelled"});
    }
    catch(error){
        next(error);
    }
};
