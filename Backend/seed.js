require("dotenv").config({quiet:true});
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Event = require("./models/Event");
const database = require("./config/database");

const sampleEvents = [
    // Event code, name, venue, category, days from today, time in India, price, seats, optional cover
    ["JAZZ", "Jazz After Hours", "The Piano Man, Delhi", "Music", 2, "20:00", 799, 42],
    ["OPEN", "The Comedy Club", "The Laugh Store, Delhi", "Comedy", 3, "19:30", 499, 8],
    ["RUN", "Sunrise 10K Run", "Lodhi Garden, Delhi", "Sports", 4, "06:00", 350, 120],
    ["ECHO", "Echo Valley Festival", "JLN Stadium, Delhi", "Music", 6, "18:30", 1499, 750, "festival"],
    ["STAGE", "A Midsummer Night’s Dream", "Kamani Auditorium, Delhi", "Theatre", 7, "19:00", 699, 56],
    ["BUILD", "Dev Summit India", "India Habitat Centre, Delhi", "Tech", 8, "10:00", 0, 65],
    ["ART", "Colour & Canvas", "Triveni Kala Sangam, Delhi", "Art", 9, "15:00", 599, 0],
    ["BAND", "Indie Sessions", "The Backyard, Delhi", "Concert", 12, "20:30", 899, 38, "live"],
    ["AI", "Future of Design", "Bharat Mandapam, Delhi", "Conference", 15, "11:00", 1250, 82],
    ["NIGHT", "Neon Nights", "One Horizon, Gurugram", "Music", 19, "21:00", 1099, 184, "club"]
];

const seed = async (email, password)=>{
    if(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password ||
        password.trim().length < 8 || Buffer.byteLength(password) > 72){
        throw new Error("Set a valid ADMIN_EMAIL and ADMIN_PASSWORD (8 characters minimum, 72 bytes maximum)");
    }
    const existing = await User.findOne({email});
    if(existing && existing.role !== "Admin") throw new Error("That email already belongs to a regular user");
    if(!existing){
        await User.create({name:"Event Admin", email, password:await bcrypt.hash(password,10), role:"Admin"});
    }

    for(const [eventCode,name,venue,category,days,time,ticketPrice,seatsAvailable,cover] of sampleEvents){
        const date = new Date(Date.now()+days*86400000+19800000).toISOString().slice(0,10);
        const dateTime = new Date(date+"T"+time+":00+05:30");
        await Event.updateOne({eventCode}, {$setOnInsert:{
            name, venue, category, dateTime, ticketPrice, seatsAvailable, capacity:seatsAvailable, cover
        }}, {upsert:true, timestamps:false});
    }
};

if(require.main === module){
    database.connect()
        .then(()=>seed(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD))
        .then(()=>console.log("Admin and sample events are ready"))
        .catch(error=>{
            console.error("Seed failed:", error.message);
            process.exitCode = 1;
        })
        .finally(()=>mongoose.disconnect());
}
module.exports = seed;
