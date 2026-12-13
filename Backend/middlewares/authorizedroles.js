exports.authorizedroles = (...roles)=>(req, res, next)=>{
    if(!roles.includes(req.user.role)){
        return res.status(403).json({success: false, message: "Admin access required"});
    }
    next();
};
