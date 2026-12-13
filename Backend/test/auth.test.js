const {test} = require("node:test");
const assert = require("node:assert/strict");
const {api, account} = require("./setup");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

test("registration creates a regular user, hashes the password and issues a usable token", async ()=>{
    const {body} = await api.post("/api/auth/register")
        .send({...account, email: " ANIKA@example.com ", role: "Admin"}).expect(201);
    assert.equal(body.success, true);
    assert.equal(body.user.email, account.email);
    assert.equal(body.user.role, "User");
    assert.equal(body.user.password, undefined);
    const storedUser = await mongoose.connection.collection("users").findOne({email: account.email});
    assert.notEqual(storedUser.password, account.password);
    const profile = await api.get("/api/auth/me").auth(body.token, {type: "bearer"}).expect(200);
    assert.deepEqual(profile.body.user, body.user);
});

test("email is unique regardless of whitespace and case", async ()=>{
    await api.post("/api/auth/register").send(account).expect(201);
    const response = await api.post("/api/auth/register")
        .send({...account, email: " ANIKA@EXAMPLE.COM "}).expect(409);
    assert.match(response.body.message, /email/i);
});

test("registration rejects missing fields, invalid email and invalid password lengths", async ()=>{
    for(const invalid of [{name: " "}, {email: "wrong"}, {password: "short"}, {password: "a".repeat(73)}]){
        await api.post("/api/auth/register").send({...account, ...invalid}).expect(400);
    }
    await api.post("/api/auth/register").expect(400);
});

test("login accepts valid credentials and rejects bad or unknown credentials", async ()=>{
    await api.post("/api/auth/register").send(account).expect(201);
    const result = await api.post("/api/auth/login").send({...account, email:"ANIKA@example.com"}).expect(200);
    assert.ok(result.body.token);
    assert.equal(result.body.user.password, undefined);
    await api.post("/api/auth/login").send({...account, password:"incorrect"}).expect(401);
    await api.post("/api/auth/login").send({...account, email:"other@example.com"}).expect(401);
    await api.post("/api/auth/login").send({email: {$ne: 1}}).expect(400);
});

test("private routes reject missing, malformed, expired and deleted-user tokens", async ()=>{
    await api.get("/api/auth/me").expect(401);
    await api.get("/api/auth/me").set("Authorization","Bearer broken").expect(401);
    const {body} = await api.post("/api/auth/register").send(account).expect(201);
    const expired = jwt.sign({id:body.user._id}, process.env.JWT_SECRET, {expiresIn: -1});
    await api.get("/api/auth/me").auth(expired, {type: "bearer"}).expect(401);
    await mongoose.connection.collection("users").deleteOne({email:account.email});
    await api.get("/api/auth/me").auth(body.token, {type: "bearer"}).expect(401);
});
