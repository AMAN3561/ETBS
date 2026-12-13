const mongoose = require("mongoose");

exports.connect = async ()=>{
    if(!process.env.MONGODB_URL){
        throw new Error("Set MONGODB_URL in .env");
    }
    await mongoose.connect(process.env.MONGODB_URL, {serverSelectionTimeoutMS: 10000});
    const info = await mongoose.connection.db.admin().command({hello: 1});
    if(!info.setName && info.msg !== "isdbgrid"){
        throw new Error("Booking transactions need a MongoDB replica set. See README for setup.");
    }

    // Ensure unique indexes are ready before serving any requests.
    await Promise.all(Object.values(mongoose.models).map(model => model.init()));
};
