const {test, beforeEach} = require("node:test");
const assert = require("node:assert/strict");
const {api, createAccount, newEvent} = require("./setup");
const mongoose = require("mongoose");
const Event = require("../models/Event");

let user, other, admin, event;
beforeEach(async ()=>{
    user = await createAccount();
    other = await createAccount("User", "other@example.com");
    admin = await createAccount("Admin", "admin@example.com");
    event = await Event.create({...newEvent(), capacity:5});
});

const book = (tickets, who = user, id = event.id)=>api.post("/api/events/"+id+"/book")
    .set("Authorization",who.header).send({tickets});
const cancel = (id, who = user)=>api.post("/api/bookings/"+id+"/cancel").set("Authorization",who.header);
const mine = (who = user)=>api.get("/api/bookings/me").set("Authorization",who.header);
const seats = async ()=>(await Event.findById(event.id)).seatsAvailable;

test("booking routes require authentication and reject invalid IDs", async ()=>{
    await api.post("/api/events/"+event.id+"/book").expect(401);
    await api.get("/api/bookings/me").expect(401);
    await api.post("/api/bookings/"+event.id+"/cancel").expect(401);
    await book(1,user,"bad").expect(400);
    await cancel("bad").expect(400);
    await book(1,user,new mongoose.Types.ObjectId()).expect(404);
    await cancel(new mongoose.Types.ObjectId()).expect(404);
});

test("a confirmed booking keeps its original price, owner, tickets, event and timestamp", async ()=>{
    const {body:{booking}} = await book(3).expect(201);
    assert.equal(booking.status,"confirmed");
    assert.equal(booking.userId,user.id);
    assert.equal(booking.eventId,event.id);
    assert.equal(booking.tickets,3);
    assert.equal(booking.totalPrice,299.85);
    assert.ok(Date.parse(booking.createdAt));
    assert.equal(await seats(),2);
    await Event.findByIdAndUpdate(event.id,{ticketPrice:200});
    const history = (await mine().expect(200)).body.bookings;
    assert.equal(history[0].totalPrice,299.85);
    assert.equal(history[0].eventId.name,event.name);
    assert.deepEqual((await mine(other)).body.bookings,[]);
});

test("missing, negative, zero, fractional, string and excess tickets leave seats intact", async ()=>{
    for(const count of [undefined,null,0,-1,1.5,"2",true,9007199254740992]){
        await book(count).expect(400);
    }
    const response = await book(6).expect(409);
    assert.match(response.body.message,/seat/i);
    assert.equal(await seats(),5);
    assert.deepEqual((await mine()).body.bookings,[]);
});

test("cannot book or cancel once the event starts", async ()=>{
    const {body:{booking}} = await book(2).expect(201);
    await Event.updateOne({_id:event.id},{dateTime:new Date(0)});
    await book(1).expect(409);
    await cancel(booking._id).expect(409);
    assert.equal(await seats(),3);
    assert.equal((await mine()).body.bookings[0].status,"confirmed");
});

test("only the owner may cancel, once, restoring the exact quantity", async ()=>{
    const {body:{booking}} = await book(4).expect(201);
    await cancel(booking._id,other).expect(403);
    await cancel(booking._id,admin).expect(403);
    assert.equal(await seats(),1);
    await cancel(booking._id).expect(200);
    await cancel(booking._id).expect(409);
    assert.equal(await seats(),5);
    assert.equal((await mine()).body.bookings[0].status,"cancelled");
});

test("two requests for the last seat produce one confirmation", async ()=>{
    await book(4).expect(201);
    const results = await Promise.all([book(1),book(1,other)]);
    assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
    assert.equal(await seats(),0);
    await book(1).expect(409);
    assert.equal(await mongoose.connection.collection("bookings").countDocuments(),2);
});

test("two simultaneous cancellations restore tickets only once", async ()=>{
    const {body:{booking}} = await book(5).expect(201);
    const results = await Promise.all([cancel(booking._id),cancel(booking._id)]);
    assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
    assert.equal(await seats(),5);
});

test("failed booking insert rolls back the seat deduction", async t=>{
    const Booking = mongoose.model("Booking");
    t.mock.method(Booking,"create",async ()=>{throw new Error("simulated write failure")});
    t.mock.method(console,"error",()=>{});
    await book(3).expect(500);
    assert.equal(await seats(),5);
    assert.deepEqual((await mine()).body.bookings,[]);
});

test("confirmed tickets block deletion and cancelled history survives deletion", async ()=>{
    const {body:{booking}} = await book(1).expect(201);
    const remove = ()=>api.delete("/api/events/"+event.id).set("Authorization",admin.header);
    await remove().expect(409);
    await cancel(booking._id).expect(200);
    await remove().expect(200);
    const [record] = (await mine()).body.bookings;
    assert.equal(record.eventSnapshot.name,event.name);
    assert.equal(record.status,"cancelled");
});

test("an admin reschedule updates the booking without changing the price paid",async ()=>{
    const {body:{booking}} = await book(2).expect(201);
    const dateTime = new Date(Date.now()+3*86400000).toISOString();
    await api.put("/api/events/"+event.id).set("Authorization",admin.header)
        .send({dateTime,ticketPrice:1}).expect(200);
    await api.post("/api/events/"+event.id+"/add-seats").set("Authorization",admin.header)
        .send({seats:4}).expect(200);
    const [record] = (await mine()).body.bookings;
    assert.equal(record.eventId.dateTime,dateTime);
    assert.equal(record.totalPrice,199.90);
    await cancel(booking._id).expect(200);
    assert.equal(await seats(),9);
});
