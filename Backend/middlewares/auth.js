const jwt = require("jsonwebtoken");
const User = require("../models/User");

exports.auth = async(req, res, next)=>{
    try{
        const [type, token] = (req.headers.authorization || "").split(" ");
        if(type !== "Bearer" || !token){
            return res.status(401).json({success: false, message: "Please log in first"});
        }
        const {id} = jwt.verify(token, process.env.JWT_SECRET, {algorithms: ["HS256"]});
        const user = await User.findById(id).select("name email role");
        if(!user){
            return res.status(401).json({success: false, message: "Account no longer exists"});
        }
        req.user = user;
        next();
    }
    catch(error){
        if(error instanceof jwt.JsonWebTokenError){
            return res.status(401).json({success: false, message: "Invalid or expired session. Log in again."});
        }
        next(error);
    }
};
