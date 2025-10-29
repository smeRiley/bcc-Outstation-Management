// routes/analytics.js
const express = require('express');
const router = express.Router();
const db = require('../db'); // adjust if your db file has a different path

// Alerts for expiring or due stations
router.get('/alerts', async(req, res) => {
    try {
        const [rows] = await db.query(`
      SELECT stationName, Date_Expire, Rent_Usd
      FROM stations
      WHERE Date_Expire <= DATE_ADD(CURDATE(), INTERVAL 3 MONTH)
      ORDER BY Date_Expire ASC
    `);
        res.json(rows);
    } catch (err) {
        console.error('Error fetching alerts:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;


document.getElementById('downloadPdfBtn').addEventListener('click', async() => {
    const token = localStorage.getItem('token');
    if (!token) {
        alert('Please log in first.');
        return;
    }

    try {
        const response = await fetch('/api/analytics/pdf', {
            method: 'GET',
            headers: { Authorization: 'Bearer ' + token },
        });

        if (!response.ok) {
            throw new Error('Failed to generate PDF');
        }

        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'analytics_report.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    } catch (err) {
        console.error(err);
        alert('Could not download the PDF.');
    }
});