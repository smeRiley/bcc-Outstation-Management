// ==========================
// IMPORTS
// ==========================
const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const bodyParser = require("body-parser");
require("dotenv").config();
const path = require("path");
const authorizeRoles = require('./middleware/roleAuth');
const authRoutes = require("./routes/auth");



//Route for signup
//const bcrypt = require('bcryptjs');
// const jwt = require('jsonwebtoken');


// at top of server.js (near other requires)
const PDFDocument = require('pdfkit');

// ==========================
// APP SETUP
// ==========================
const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "default_secret_key";

app.use(cors());
app.use(bodyParser.json());
app.use(express.static("public"));

// ==========================
// MYSQL CONNECTION POOL
// ==========================
const db = mysql.createPool({
    host: 'localhost',
    user: 'Riley',
    password: 'nicola1234567890',
    database: 'bccdb',
});

(async() => {
    try {
        const conn = await db.getConnection();
        console.log('✅ MySQL Connected...');
        conn.release();
    } catch (err) {
        console.error('❌ MySQL Connection Error:', err);
    }
})();


// =====================
// FETCH ALL STATIONS removed
// =====================
app.get('/stations', authenticateToken, async(req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM stations');
        res.json(rows);
    } catch (err) {
        console.error('Error fetching stations:', err);
        res.status(500).json({ error: 'Server error fetching stations' });
    }
});



// route for signup
app.post('/signup', async(req, res) => {
    try {
        const { username, password, role } = req.body;

        // Check if user exists
        const [existingUser] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (existingUser.length > 0) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert new user
        await db.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, hashedPassword, role]);

        res.json({ message: 'User registered successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});



// ==========================
// AUTH MIDDLEWARE
// ==========================
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}
app.use("/api/auth", authRoutes);

// ==========================
// AUTH ROUTE
// ==========================
app.post('/login', async(req, res) => {
    try {
        const { username, password } = req.body;
        const [results] = await db.query('SELECT * FROM users WHERE username = ?', [username]);

        if (results.length === 0)
            return res.status(401).json({ message: 'Invalid username or password' });

        const user = results[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch)
            return res.status(401).json({ message: 'Invalid username or password' });
        //updated login role
        const token = jwt.sign({ username: user.username, role: user.role },
            JWT_SECRET, { expiresIn: '2h' }
        );
        res.json({ token, role: user.role });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// ==========================
// CRUD ROUTES FOR STATIONS
// ==========================
// 🟢 View all stations — everyone logged in can view
app.get('/stations', authenticateToken, authorizeRoles('admin', 'clerk', 'viewer'), async(req, res) => {
    try {
        const [results] = await db.query('SELECT * FROM stations ORDER BY id DESC');
        res.json(results);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});



// ✅ Get stations with leases expiring within 60 days
app.get('/stations/expiring', authenticateToken, async(req, res) => {
    try {
        const [results] = await db.query(`
        SELECT 
          id,
          stationName,
          Suburb,
          manager,
          managerEmail,
          Date_Expire
        FROM stations
        WHERE DATEDIFF(Date_Expire, CURDATE()) <= 60
          AND DATEDIFF(Date_Expire, CURDATE()) >= 0
        ORDER BY Date_Expire ASC
      `);
        res.json(results);
    } catch (err) {
        console.error('❌ Error fetching expiring stations:', err);
        res.status(500).json({ error: 'Database error' });
    }
});

// ==========================
// STATION INSERT + UPDATE + DELETE
// ==========================
app.post('/stations', authenticateToken, async(req, res) => {
    try {
        const station = req.body;
        const sql = `
            INSERT INTO stations 
            (stationName, location, manager, managerEmail, Reference, Areas_Reference, Stand_No, Suburb, Land_Area, Use_Purpose, Acc_No, Rent_Usd, Tenure, Council_Residual, Date_Signing, Date_Expire, Contacts, Comments)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const values = [
            station.stationName, station.location, station.manager, station.managerEmail,
            station.Reference, station.Areas_Reference, station.Stand_No, station.Suburb, station.Land_Area,
            station.Use_Purpose, station.Acc_No, station.Rent_Usd, station.Tenure,
            station.Council_Residual, station.Date_Signing, station.Date_Expire, station.Contacts, station.Comments
        ];
        const [result] = await db.query(sql, values);
        res.json({ message: 'Station added successfully', stationId: result.insertId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 🟠 Add new station — only Admins or Clerks
app.post('/stations', authenticateToken, authorizeRoles('admin', 'clerk'), async(req, res) => {
    try {
        const station = req.body;
        const sql = `
            INSERT INTO stations 
            (stationName, location, manager, managerEmail, Reference, Areas_Reference, Stand_No, Suburb, Land_Area, Use_Purpose, Acc_No, Rent_Usd, Tenure, Council_Residual, Date_Signing, Date_Expire, Contacts, Comments)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const values = [
            station.stationName, station.location, station.manager, station.managerEmail,
            station.Reference, station.Areas_Reference, station.Stand_No, station.Suburb,
            station.Land_Area, station.Use_Purpose, station.Acc_No, station.Rent_Usd,
            station.Tenure, station.Council_Residual, station.Date_Signing, station.Date_Expire,
            station.Contacts, station.Comments
        ];
        const [result] = await db.query(sql, values);
        res.json({ message: 'Station added successfully', stationId: result.insertId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});



// 🟢 View single station — everyone logged in can view
app.get('/stations/:id', authenticateToken, authorizeRoles('admin', 'clerk', 'viewer'), async(req, res) => {
    try {
        const [results] = await db.query('SELECT * FROM stations WHERE id = ?', [req.params.id]);
        if (results.length === 0)
            return res.status(404).json({ message: 'Station not found' });
        res.json(results[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// 🟡 Update existing station — only Admins or Clerks
app.put('/stations/:id', authenticateToken, authorizeRoles('admin', 'clerk'), async(req, res) => {
    try {
        const station = req.body;
        const sql = `
            UPDATE stations SET
            stationName=?, location=?, manager=?, managerEmail=?, Reference=?, Areas_Reference=?, Stand_No=?, Suburb=?, Land_Area=?, Use_Purpose=?, Acc_No=?, Rent_Usd=?, Tenure=?, Council_Residual=?, Date_Signing=?, Date_Expire=?, Contacts=?, Comments=?
            WHERE id=?
        `;
        const values = [
            station.stationName, station.location, station.manager, station.managerEmail,
            station.Reference, station.Areas_Reference, station.Stand_No, station.Suburb,
            station.Land_Area, station.Use_Purpose, station.Acc_No, station.Rent_Usd,
            station.Tenure, station.Council_Residual, station.Date_Signing, station.Date_Expire,
            station.Contacts, station.Comments, req.params.id
        ];
        await db.query(sql, values);
        res.json({ message: 'Station updated successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


// 🔴 Delete station — ONLY Admins
app.delete('/stations/:id', authenticateToken, authorizeRoles('admin'), async(req, res) => {
    try {
        await db.query('DELETE FROM stations WHERE id = ?', [req.params.id]);
        res.json({ message: 'Station deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});



// signin route
app.post('/signup', async(req, res) => {
    try {
        const { username, password, role } = req.body;

        // Check if user exists
        const [existingUser] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
        if (existingUser.length > 0) {
            return res.status(400).json({ error: 'Username already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Insert new user
        await db.query('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, hashedPassword, role]);

        res.json({ message: 'User registered successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});





// ==========================
// ANALYTICS ROUTES
// ==========================

app.get('/analytics/total-stations', authenticateToken, authorizeRoles('admin', 'clerk', 'viewer'), async(req, res) => {
    try {
        const [result] = await db.query('SELECT COUNT(*) AS total FROM stations');
        res.json(result[0]);
    } catch (err) {
        res.status(500).send(err);
    }
});

app.get('/analytics/expiring-soon', authenticateToken, authorizeRoles('admin', 'clerk', 'viewer'), async(req, res) => {
    try {
        const [result] = await db.query(`
            SELECT COUNT(*) AS expiringSoon
            FROM stations
            WHERE Date_Expire BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 3 MONTH)
        `);
        res.json(result[0]);
    } catch (err) {
        res.status(500).send(err);
    }
});




// =========================
//  GET: Stations expiring soon
// =========================
app.get('/api/stations/expiring', async(req, res) => {
    try {
        const [rows] = await db.query(`
        SELECT *
        FROM stations
        WHERE Date_Expire <= DATE_ADD(CURDATE(), INTERVAL 60 DAY)
        ORDER BY Date_Expire ASC
      `);

        res.json(rows);
    } catch (err) {
        console.error('❌ Error fetching expiring stations:', err);
        res.status(500).json({ message: 'Server error fetching expiring stations' });
    }
});

// for download button

app.get('/api/analytics/pdf', authenticateToken, async(req, res) => {
    try {
        // === Fetch analytics data from database ===
        const [
            [totalResult]
        ] = await db.query('SELECT COUNT(*) AS total FROM stations');
        const [
            [expiringResult]
        ] = await db.query(`
            SELECT COUNT(*) AS expiringSoon
            FROM stations
            WHERE Date_Expire BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 30 DAY)
        `);
        const [expiringStations] = await db.query(`
            SELECT stationName, Suburb, manager, managerEmail, Date_Expire
            FROM stations
            WHERE Date_Expire BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 60 DAY)
            ORDER BY Date_Expire ASC
        `);

        const PDFDocument = require('pdfkit');
        const doc = new PDFDocument({ size: 'A4', margin: 50 });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="analytics_report.pdf"');
        doc.pipe(res);

        // === Header ===
        doc
            .fontSize(20)
            .fillColor('#003366')
            .text('City of Bulawayo — Outstations Analytics Report', { align: 'center' })
            .moveDown(0.3);
        doc
            .fontSize(10)
            .fillColor('#333')
            .text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' })
            .moveDown(1.5);

        // === Summary Section ===
        doc
            .fontSize(14)
            .fillColor('#005aad')
            .text('Summary Overview', { underline: true })
            .moveDown(0.6);

        doc
            .fontSize(12)
            .fillColor('#333')
            .text(`• Total Stations: ${totalResult.total}`)
            .text(`• Expiring Soon (Next 30 Days): ${expiringResult.expiringSoon}`)
            .moveDown(1.5);

        // === Expiring Stations Table ===
        doc
            .fontSize(14)
            .fillColor('#003366')
            .text('Stations Expiring in Next 60 Days', { underline: true })
            .moveDown(0.8);

        const tableTop = doc.y;
        const colWidths = { name: 150, suburb: 100, manager: 120, expiry: 100 };

        // Header row
        doc
            .rect(50, tableTop, 460, 20)
            .fill('#003366');
        doc
            .fillColor('white')
            .fontSize(10)
            .text('Station', 55, tableTop + 5, { width: colWidths.name })
            .text('Suburb', 55 + colWidths.name, tableTop + 5, { width: colWidths.suburb })
            .text('Manager', 55 + colWidths.name + colWidths.suburb, tableTop + 5, { width: colWidths.manager })
            .text('Expiry', 55 + colWidths.name + colWidths.suburb + colWidths.manager, tableTop + 5, { width: colWidths.expiry });

        doc.moveDown();
        let y = tableTop + 25;
        let row = 0;

        if (expiringStations.length === 0) {
            doc.fillColor('#555').text('No stations expiring within the next 60 days.', 50, y + 10);
        } else {
            expiringStations.forEach((station) => {
                const fillColor = row % 2 === 0 ? '#f9f9f9' : '#ffffff';
                doc.rect(50, y - 2, 460, 18).fill(fillColor);
                doc.fillColor('#000').fontSize(9);
                doc.text(station.stationName, 55, y, { width: colWidths.name });
                doc.text(station.Suburb || '-', 55 + colWidths.name, y, { width: colWidths.suburb });
                doc.text(station.manager || '-', 55 + colWidths.name + colWidths.suburb, y, { width: colWidths.manager });
                doc.text(new Date(station.Date_Expire).toLocaleDateString(), 55 + colWidths.name + colWidths.suburb + colWidths.manager, y, { width: colWidths.expiry });
                y += 18;
                row++;

                // Auto-add new page if overflow
                if (y > 750) {
                    doc.addPage();
                    y = 60;
                }
            });
        }

        // === Footer ===
        doc.moveDown(2);
        doc
            .fontSize(9)
            .fillColor('#777')
            .text('Generated automatically by the Outstations Management System © 2025', { align: 'center' });

        doc.end();
    } catch (err) {
        console.error('Error generating PDF:', err);
        res.status(500).json({ error: 'Failed to generate PDF.' });
    }
});





// ==========================
// START SERVER
// ==========================
app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});