// routes/stations.js
const express = require("express");
const router = express.Router();
const mysql = require("mysql2/promise");
require("dotenv").config();

// ✅ Create connection pool
const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "Riley",
    password: process.env.DB_PASS || "nicola1234567890",
    database: process.env.DB_NAME || "bccdb",
});

// ✅ Middleware stub (optional if you already have it globally)
function authenticateToken(req, res, next) {
    next(); // skip token check for now to test
}

// ✅ All stations
router.get("/", authenticateToken, async(req, res) => {
    try {
        const [rows] = await db.query("SELECT * FROM stations");
        res.json(rows);
    } catch (err) {
        console.error("❌ Error fetching stations:", err);
        res.status(500).json({ message: "Server error fetching stations" });
    }
});

// ✅ Expiring stations
router.get("/expiring", authenticateToken, async(req, res) => {
    try {
        const [rows] = await db.query(`
      SELECT id, stationName, manager, managerEmail, Suburb, Date_Expire
      FROM stations
      WHERE DATEDIFF(Date_Expire, CURDATE()) <= 60
        AND DATEDIFF(Date_Expire, CURDATE()) >= 0
      ORDER BY Date_Expire ASC
    `);
        res.json(rows);
    } catch (err) {
        console.error("❌ Error fetching expiring stations:", err);
        res.status(500).json({ message: "Database error fetching expiring stations" });
    }
});

module.exports = router;