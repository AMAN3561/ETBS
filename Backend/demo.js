const {randomBytes} = require("node:crypto");
const {mkdirSync} = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const {startMongo} = require("./config/localMongo");
const startServer = require("./index");
const seed = require("./seed");
const User = require("./models/User");

let server, mongo;
const isTest = process.argv.includes("--test");

const stop = async ()=>{
    if(server) server.close();
    await mongoose.disconnect();
    if(mongo) await mongo.stop({doCleanup:isTest});
};

const startDemo = async ()=>{
    const dbPath = isTest ? undefined : path.resolve(".data");
    if(dbPath) mkdirSync(dbPath, {recursive:true});
    mongo = await startMongo(dbPath);
    // Never seed demo credentials into an external database.
    process.env.MONGODB_URL = mongo.getUri("encore_demo");
    process.env.JWT_SECRET = randomBytes(32).toString("hex");
    const port = isTest ? 4190 : 4000;
    server = await startServer(port, "127.0.0.1", async ()=>{
        if(!await User.exists({email: "admin@example.test"})){
            await seed("admin@example.test","encore-demo");
        }
    });
    console.log("Local demo ready at http://127.0.0.1:"+port);
    console.log("Admin login: admin@example.test / encore-demo");
};

process.once("SIGINT", stop);
process.once("SIGTERM", stop);
startDemo().catch(async error=>{
    console.error(error.message);
    process.exitCode = 1;
    await stop();
});
