const Event = require("../models/Event");
const {validateEvent, validateSearch, endOfRange} = require("../utils/eventValidation");

exports.createEvent = async(req, res, next)=>{
    try{
        const data = req.body ?? {};
        const message = validateEvent(data);
        if(message) return res.status(400).json({success: false, message});

        const event = await Event.create({...data, capacity: data.seatsAvailable});
        return res.status(201).json({success: true, event, message: "Event created successfully"});
    }
    catch(error){
        next(error);
    }
};

exports.getEvents = async(req, res, next)=>{
    try{
        const message = validateSearch(req.query);
        if(message) return res.status(400).json({success: false, message});
        const {q, name, venue, category, startDate, endDate, minPrice, maxPrice} = req.query;
        const filter = {dateTime: {$gt: new Date()}};

        // Escape user text so punctuation is searched literally.
        const literal = text=>text.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if(name) filter.name = new RegExp(literal(name), "i");
        if(venue) filter.venue = new RegExp(literal(venue), "i");
        if(category) filter.category = new RegExp("^"+literal(category)+"$", "i");
        if(q){
            const pattern = new RegExp(literal(q), "i");
            filter.$or = [{name: pattern}, {venue: pattern}, {category: pattern}];
        }
        if(startDate) filter.dateTime.$gte = new Date(startDate);
        if(endDate) filter.dateTime.$lte = endOfRange(endDate);
        if(minPrice || maxPrice) filter.ticketPrice = {};
        if(minPrice) filter.ticketPrice.$gte = Number(minPrice);
        if(maxPrice) filter.ticketPrice.$lte = Number(maxPrice);

        const events = await Event.find(filter).sort({dateTime: 1, _id: 1});
        return res.status(200).json({success: true, events});
    }
    catch(error){
        next(error);
    }
};

exports.updateEvent = async(req, res, next)=>{
    try{
        const {eventId} = req.params;
        const updates = req.body ?? {};
        const message = validateEvent(updates, true);
        if(message) return res.status(400).json({success: false, message});

        const event = await Event.findOneAndUpdate(
            {_id: eventId, dateTime: {$gt: new Date()}},
            {$set: updates},
            {returnDocument: "after", runValidators: true}
        );
        if(!event) return res.status(404).json({success: false, message: "Upcoming event not found"});
        return res.status(200).json({success: true, event, message: "Event updated successfully"});
    }
    catch(error){
        next(error);
    }
};

exports.addSeats = async(req, res, next)=>{
    try{
        const {eventId} = req.params;
        const {seats} = req.body ?? {};
        if(!Number.isInteger(seats) || seats < 1 || seats > 1000000){
            return res.status(400).json({success: false, message: "Seats must be an integer from 1 to 1000000"});
        }
        const event = await Event.findOneAndUpdate(
            {_id: eventId, dateTime: {$gt: new Date()}, capacity: {$lte: 1000000 - seats}},
            {$inc: {seatsAvailable: seats, capacity: seats}},
            {returnDocument: "after"}
        );
        if(!event){
            return res.status(409).json({success: false, message: "Event unavailable or capacity limit exceeded"});
        }
        return res.status(200).json({success: true, event, message: "Seats added successfully"});
    }
    catch(error){
        next(error);
    }
};

exports.deleteEvent = async(req, res, next)=>{
    try{
        const {eventId} = req.params;
        // A concurrent booking must never be left without its event.
        const event = await Event.findOneAndDelete({
            _id: eventId, $expr: {$eq: ["$capacity", "$seatsAvailable"]}
        });
        if(!event){
            if(await Event.exists({_id: eventId})){
                return res.status(409).json({success: false, message: "Cannot delete an event with confirmed bookings"});
            }
            return res.status(404).json({success: false, message: "Event not found"});
        }
        return res.status(200).json({success: true, message: "Event deleted successfully"});
    }
    catch(error){
        next(error);
    }
};
