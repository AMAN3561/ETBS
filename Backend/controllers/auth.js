const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const sendToken = (res, user, status)=>{
    const {_id, name, email, role} = user;
    const token = jwt.sign({id: _id}, process.env.JWT_SECRET, {expiresIn: "8h"});
    return res.status(status).json({
        success: true,
        user: {_id, name, email, role},
        token,
        message: status === 201 ? "Account created successfully" : "Logged in successfully"
    });
};

exports.register = async(req, res, next)=>{
    try{
        const {name, email, password} = req.body ?? {};
        if(typeof name !== "string" || !name.trim() || name.trim().length > 60){
            return res.status(400).json({success: false, message: "Name must be between 1 and 60 characters"});
        }
        if(typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){
            return res.status(400).json({success: false, message: "Enter a valid email address"});
        }
        if(typeof password !== "string" || password.trim().length < 8 || Buffer.byteLength(password) > 72){
            return res.status(400).json({success: false, message: "Password needs at least 8 characters and at most 72 bytes"});
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({name, email, password: hashedPassword});
        return sendToken(res, user, 201);
    }
    catch(error){
        if(error.code === 11000){
            return res.status(409).json({success: false, message: "Email already registered"});
        }
        next(error);
    }
};

exports.login = async(req, res, next)=>{
    try{
        const {email, password} = req.body ?? {};
        if(typeof email !== "string" || !email.trim() || typeof password !== "string" ||
            !password || Buffer.byteLength(password) > 72){
            return res.status(400).json({success: false, message: "Enter your email and password"});
        }
        const user = await User.findOne({email: email.trim().toLowerCase()}).select("+password");
        if(!user || !await bcrypt.compare(password, user.password)){
            return res.status(401).json({success: false, message: "Invalid email or password"});
        }
        return sendToken(res, user, 200);
    }
    catch(error){
        next(error);
    }
};

exports.getProfile = (req, res)=>{
    return res.status(200).json({success: true, user: req.user});
};
