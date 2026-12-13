require("dotenv").config({quiet: true});
const express = require("express");
const mongoose = require("mongoose");
const path = require("node:path");
const app = require("./app");
const database = require("./config/database");

const startServer = async (port, host, onConnected)=>{
    if(!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32){
        throw new Error("Set JWT_SECRET to at least 32 random characters");
    }
    await database.connect();
    if(onConnected) await onConnected();
    app.use(express.static(path.join(__dirname, "../dist")));

    const server = app.listen(port, host, ()=>{
        console.log("Encore is running on port " + server.address().port);
    });
    return server;
};

if(require.main === module){
    startServer(Number(process.env.PORT) || 4000, process.env.HOST).catch(async error=>{
        console.error("Server startup failed:", error.message);
        await mongoose.disconnect();
        process.exitCode = 1;
    });
}
module.exports = startServer;
