// routes/auth.js

const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2/promise");
require("dotenv").config();

// Connect to your MySQL database
const db = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "Riley",
    password: process.env.DB_PASS || "nicola1234567890",
    database: process.env.DB_NAME || "bccdb",
});

// JWT Secret
const JWT_SECRET = process.env.JWT_SECRET || "supersecretkey";



// ✅ Signup route
router.post('/signup', async(req, res) => {
    try {
        const { username, password, role } = req.body;

        const [existingUser] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (existingUser.length > 0) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await db.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, hashedPassword, role]);

        res.json({ message: 'User registered successfully' });
    } catch (err) {
        console.error('Signup error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});





// ===========================
// 📌 LOGIN ROUTE
// ===========================
router.post("/login", async(req, res) => {
    try {
        const { username, password } = req.body;

        // 1️⃣ Check if user exists
        const [rows] = await db.query("SELECT * FROM users WHERE username = ?", [username]);
        if (rows.length === 0) {
            return res.status(401).json({ message: "Invalid username or password" });
        }

        const user = rows[0];

        // 2️⃣ Compare password (works with both plain or hashed passwords)
        let isMatch = false;

        if (user.password.startsWith("$2a$") || user.password.startsWith("$2b$")) {
            // Password is hashed
            isMatch = await bcrypt.compare(password, user.password);
        } else {
            // Plain text (temporary fallback)
            isMatch = password === user.password;
        }

        if (!isMatch) {
            return res.status(401).json({ message: "Invalid username or password" });
        }

        // 3️⃣ Generate token with role
        const token = jwt.sign({ username: user.username, role: user.role },
            JWT_SECRET, { expiresIn: "2h" }
        );

        // 4️⃣ Return token and role
        res.json({
            message: "Login successful",
            token,
            role: user.role,
        });

    } catch (err) {
        console.error("❌ Login error:", err);
        res.status(500).json({ message: "Server error during login." });
    }
});

// ===========================
// 📌 REGISTER ROUTE (OPTIONAL — for testing new users)
// ===========================
router.post("/register", async(req, res) => {
    try {
        const { username, password, role } = req.body;

        if (!username || !password || !role) {
            return res.status(400).json({ message: "Please provide username, password, and role" });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        await db.query("INSERT INTO users (username, password, role) VALUES (?, ?, ?)", [
            username,
            hashedPassword,
            role,
        ]);

        res.json({ message: "User registered successfully!" });
    } catch (err) {
        console.error("❌ Register error:", err);
        res.status(500).json({ message: "Server error during registration." });
    }
});

module.exports = router;