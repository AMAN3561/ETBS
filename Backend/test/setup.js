const {before, after, beforeEach} = require("node:test");
const {randomBytes} = require("node:crypto");
const mongoose = require("mongoose");
const {startMongo} = require("../config/localMongo");
const request = require("supertest");
const database = require("../config/database");
const app = require("../app");

let mongo;
before(async ()=>{
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    mongo = await startMongo();
    process.env.MONGODB_URL = mongo.getUri("encore_test");
    await database.connect();
});

beforeEach(async ()=>{
    for(const model of Object.values(mongoose.models)){
        await model.deleteMany({});
    }
});

after(async ()=>{
    await mongoose.disconnect();
    if(mongo) await mongo.stop();
});

const account = {name: "Anika", email: "anika@example.com", password: "test-pass-221"};
exports.api = request(app);
exports.account = account;

const User = require("../models/User");
const jwt = require("jsonwebtoken");

exports.createAccount = async (role = "User", email = "user@example.com")=>{
    const user = await User.create({name: "Anika", email, password: "unused", role});
    const token = jwt.sign({id:user._id}, process.env.JWT_SECRET, {expiresIn:"5m"});
    return {id: user.id, header: "Bearer " + token};
};

exports.newEvent = (changes = {})=>({
    eventCode: "JAZZ-01",
    name: "Jazz Nights",
    venue: "The Piano Man, Delhi",
    category: "Music",
    dateTime: new Date(Date.now() + 86400000).toISOString(),
    ticketPrice: 99.95,
    seatsAvailable: 5,
    ...changes
});
