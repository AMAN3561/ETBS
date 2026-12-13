const {MongoMemoryReplSet} = require("mongodb-memory-server-core");

// Local development and tests only. The normal server uses MONGODB_URL.
exports.startMongo = async (dbPath)=>{
    const args = ["--wiredTigerCacheSizeGB", "0.25", "--setParameter", "diagnosticDataCollectionEnabled=false"];
    if(process.platform !== "win32") args.push("--nounixsocket");
    return MongoMemoryReplSet.create({
        instanceOpts: dbPath ? [{dbPath, port:27039}] : [],
        replSet: {count: 1, storageEngine: "wiredTiger", args}
    });
};
