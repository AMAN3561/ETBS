const express = require("express");
const router = express.Router();

const {getMyBookings, cancelBooking} = require("../controllers/Booking");
const {auth} = require("../middlewares/auth");
const {validateId} = require("../middlewares/validateId");

router.use(auth);
router.param("bookingId", validateId);
router.get("/me", getMyBookings);
router.post("/:bookingId/cancel", cancelBooking);

module.exports = router;
