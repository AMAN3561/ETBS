const BookingError = require("../utils/BookingError");

exports.errorHandler = (error, req, res, next)=>{
    if(error instanceof BookingError){
        return res.status(error.status).json({success: false, message: error.message});
    }
    if(error.type === "entity.parse.failed" || error.type === "entity.too.large"){
        return res.status(error.status).json({success: false, message: "Invalid or oversized JSON body"});
    }
    if(error.code === 11000 && error.keyPattern?.eventCode){
        return res.status(409).json({success: false, message: "Event code already exists"});
    }
    if(error.name === "ValidationError"){
        return res.status(400).json({success: false, message: "Check the length and format of your fields"});
    }
    console.error(req.method, req.path, error.message);
    return res.status(500).json({success: false, message: "Something went wrong. Please try again."});
};
