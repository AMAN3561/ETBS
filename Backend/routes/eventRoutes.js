const express = require("express");
const router = express.Router();

const {createEvent, getEvents, updateEvent, deleteEvent, addSeats} = require("../controllers/Event");
const {bookTickets} = require("../controllers/Booking");
const {auth} = require("../middlewares/auth");
const {authorizedroles} = require("../middlewares/authorizedroles");
const {validateId} = require("../middlewares/validateId");

router.use(auth);
router.param("eventId", validateId);

router.get("/", getEvents);
router.get("/search", getEvents);
router.post("/:eventId/book", bookTickets);
router.post("/", authorizedroles("Admin"), createEvent);
router.put("/:eventId", authorizedroles("Admin"), updateEvent);
router.delete("/:eventId", authorizedroles("Admin"), deleteEvent);
router.post("/:eventId/add-seats", authorizedroles("Admin"), addSeats);

module.exports = router;
