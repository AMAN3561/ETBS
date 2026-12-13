const {test, beforeEach} = require("node:test");
const assert = require("node:assert/strict");
const {api, createAccount, newEvent} = require("./setup");
const mongoose = require("mongoose");

let admin, user;
beforeEach(async ()=>{
    admin = (await createAccount("Admin", "admin@example.com")).header;
    user = (await createAccount()).header;
});

const add = (data = {})=>api.post("/api/events").set("Authorization", admin).send(newEvent(data));
const search = (query)=>api.get("/api/events/search").set("Authorization", user).query(query);

test("all event routes require login and only an admin can change an event", async ()=>{
    const id = new mongoose.Types.ObjectId();
    await api.get("/api/events").expect(401);
    await api.get("/api/events/search").expect(401);
    for(const [method, path] of [["post",""], ["put","/"+id], ["delete","/"+id], ["post","/"+id+"/add-seats"]]){
        await api[method]("/api/events"+path).expect(401);
        await api[method]("/api/events"+path).set("Authorization", user).send(newEvent()).expect(403);
    }
});

test("admin can create, edit, add seats and delete an event", async ()=>{
    const {body:{event}} = await add({eventCode:"  live-1 "}).expect(201);
    assert.equal(event.eventCode, "LIVE-1");
    const path = "/api/events/" + event._id;
    const edit = await api.put(path).set("Authorization", admin).send({name:"New name", ticketPrice:0}).expect(200);
    assert.equal(edit.body.event.name, "New name");
    assert.equal(edit.body.event.ticketPrice, 0);
    const extra = await api.post(path+"/add-seats").set("Authorization", admin).send({seats:3}).expect(200);
    assert.equal(extra.body.event.seatsAvailable, 8);
    await api.delete(path).set("Authorization", admin).expect(200);
    await api.delete(path).set("Authorization", admin).expect(404);
    assert.deepEqual((await search({})).body.events, []);
});

test("duplicate event codes are rejected on create and edit, including case variants", async ()=>{
    await add().expect(201);
    const duplicate = await add({eventCode:" jazz-01 "}).expect(409);
    assert.match(duplicate.body.message, /event code/i);
    const {body:{event}} = await add({eventCode:"JAZZ-02"}).expect(201);
    await api.put("/api/events/"+event._id).set("Authorization", admin).send({eventCode:"jazz-01"}).expect(409);
    assert.equal((await search({})).body.events.length, 2);
});

test("rejects missing fields, bad IDs, invalid dates, prices and seat changes", async ()=>{
    for(const data of [{name:" "}, {venue:1}, {eventCode:""}, {category:"unknown"}, {dateTime:"soon"},
        {dateTime:"2020-01-01T00:00:00Z"}, {ticketPrice:-1}, {ticketPrice:1.005}, {seatsAvailable:1.5}]){
        await add(data).expect(400);
    }
    const {body:{event}} = await add().expect(201);
    const path = "/api/events/"+event._id;
    await api.put(path).set("Authorization", admin).send({seatsAvailable:99}).expect(400);
    await api.put(path).set("Authorization", admin).send({}).expect(400);
    await api.delete("/api/events/bad").set("Authorization", admin).expect(400);
    for(const seats of [0, -1, 0.5, "2", null, 1000001]){
        await api.post(path+"/add-seats").set("Authorization", admin).send({seats}).expect(400);
    }
    assert.equal((await search({})).body.events[0].seatsAvailable, 5);
});

test("upcoming list is chronological, excludes past events and includes sold-out events", async ()=>{
    await add({eventCode:"LATE", dateTime:new Date(Date.now()+2*86400000)}).expect(201);
    await add({seatsAvailable:0}).expect(201);
    await mongoose.connection.collection("events").insertOne({dateTime:new Date(0)});
    const list = await api.get("/api/events").set("Authorization", user).expect(200);
    assert.deepEqual(list.body.events.map(event=>event.eventCode), ["JAZZ-01","LATE"]);
});

test("search combines name, venue, category, date and price with inclusive endpoints", async ()=>{
    const dateTime = new Date(Date.now()+86400000).toISOString();
    await add({dateTime}).expect(201);
    await add({eventCode:"RUN", category:"Sports", name:"Fun Run", venue:"Park", ticketPrice:0,
        dateTime:new Date(Date.now()+4*86400000)}).expect(201);
    for(const filter of [{name:"jAZz"}, {venue:"piano"}, {category:"music"}, {minPrice:99.95},
        {startDate:dateTime, endDate:dateTime}, {q:"delhi"}, {name:"nights", venue:"Delhi", maxPrice:99.95}]){
        const result = await search(filter).expect(200);
        assert.deepEqual(result.body.events.map(event=>event.eventCode), ["JAZZ-01"]);
    }
    assert.equal((await search({maxPrice:0})).body.events[0].eventCode, "RUN");
    assert.deepEqual((await search({name:".*"})).body.events, []);
    assert.deepEqual((await search({name:"jazz",category:"Sports"})).body.events, []);
});

test("malformed and reversed search ranges return clear errors", async ()=>{
    for(const filter of [{startDate:"tomorrow"}, {minPrice:-1}, {maxPrice:"oops"},
        {minPrice:100, maxPrice:20}, {startDate:"2030-05-10", endDate:"2030-05-09"}, {name:["a","b"]}]){
        const result = await search(filter).expect(400);
        assert.equal(result.body.success, false);
        assert.ok(result.body.message);
    }
});

test("capacity additions cannot overflow the limit and malformed JSON is rejected", async ()=>{
    const {body:{event}} = await add({seatsAvailable:999999}).expect(201);
    const path = "/api/events/"+event._id;
    await api.post(path+"/add-seats").set("Authorization",admin).send({seats:2}).expect(409);
    await api.post(path+"/add-seats").set("Authorization",admin).send({seats:1}).expect(200);
    await api.put(path).set("Authorization",admin).send({name:"x".repeat(91)}).expect(400);
    await api.put(path).set("Authorization",admin).type("json").send("{").expect(400);
    assert.equal((await search({})).body.events[0].seatsAvailable,1000000);
});
