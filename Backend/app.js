const express = require("express");
const app = express();

app.use(express.json({limit: "32kb"}));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/events", require("./routes/eventRoutes"));
app.use("/api/bookings", require("./routes/bookingRoutes"));

app.use("/api", (req, res)=>res.status(404).json({success: false, message: "Route not found"}));
app.use(require("./middlewares/errorHandler").errorHandler);

module.exports = app;
