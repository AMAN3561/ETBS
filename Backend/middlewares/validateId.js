const mongoose = require("mongoose");

exports.validateId = (req, res, next, id)=>{
    if(!mongoose.Types.ObjectId.isValid(id)){
        return res.status(400).json({success: false, message: "Invalid ID"});
    }
    next();
};
