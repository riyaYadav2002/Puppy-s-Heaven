// server.js
// Backend for the Puppy's Heavens pet-healthcare website.
// Handles the two forms in P1.html:
//   1) Contact form  -> POST /api/contact
//   2) Appointment/Help form -> POST /api/appointment
//
// Run:  npm install   then   npm start
// Server runs on http://localhost:5000 by default.

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const nodemailer = require('nodemailer');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

// ---- Middleware ----
app.use(cors());                 // allow the frontend (different origin/port) to call this API
app.use(express.json());         // parse JSON request bodies
app.use(express.urlencoded({ extended: true })); // parse form-encoded bodies too

// ---- Simple local "database" (JSON file) ----
// Good enough for a college project. Swap for MongoDB/MySQL later if needed.
const DATA_DIR = path.join(__dirname, 'data');
const CONTACT_FILE = path.join(DATA_DIR, 'contacts.json');
const APPOINTMENT_FILE = path.join(DATA_DIR, 'appointments.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);
if (!fs.existsSync(CONTACT_FILE)) fs.writeFileSync(CONTACT_FILE, '[]');
if (!fs.existsSync(APPOINTMENT_FILE)) fs.writeFileSync(APPOINTMENT_FILE, '[]');

function saveRecord(file, record) {
  const existing = JSON.parse(fs.readFileSync(file, 'utf-8'));
  existing.push({ ...record, submittedAt: new Date().toISOString() });
  fs.writeFileSync(file, JSON.stringify(existing, null, 2));
}

// ---- Mail transporter (uses .env credentials) ----
// If .env is not filled in, emails are skipped but data is still saved
// to the JSON files above, so the forms still "work" for a demo.
let transporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendMail({ subject, text }) {
  if (!transporter) return { sent: false, reason: 'SMTP not configured in .env' };
  await transporter.sendMail({
    from: `"Puppy's Heavens Website" <${process.env.SMTP_USER}>`,
    to: process.env.RECEIVING_EMAIL || process.env.SMTP_USER,
    subject,
    text,
  });
  return { sent: true };
}

// ---- Routes ----

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running' });
});

// Contact form  (matches form fields: name, email, subject, message)
app.post('/api/contact', async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, error: 'All fields are required.' });
    }

    saveRecord(CONTACT_FILE, { name, email, subject, message });

    const mailResult = await sendMail({
      subject: `New Contact Message: ${subject}`,
      text: `From: ${name} <${email}>\n\n${message}`,
    });

    res.json({ success: true, message: 'Your message has been sent. Thank you!', mail: mailResult });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Something went wrong, please try again later.' });
  }
});

// Appointment / Help form
// (matches form fields: name, email, phone, date, message; department & doctor
//  are optional since the current HTML form doesn't collect them yet)
app.post('/api/appointment', async (req, res) => {
  try {
    const { name, email, phone, date, department, doctor, message } = req.body;

    if (!name || !email || !phone || !date) {
      return res.status(400).json({ success: false, error: 'Name, email, phone and date are required.' });
    }

    saveRecord(APPOINTMENT_FILE, { name, email, phone, date, department, doctor, message });

    const mailResult = await sendMail({
      subject: 'New Appointment Request',
      text:
        `Name: ${name}\nEmail: ${email}\nPhone: ${phone}\nDate: ${date}\n` +
        `Department: ${department || 'N/A'}\nDoctor: ${doctor || 'N/A'}\nMessage: ${message || 'N/A'}`,
    });

    res.json({ success: true, message: 'Your help request has been sent successfully. Thank you!', mail: mailResult });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: 'Something went wrong, please try again later.' });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Backend running at http://localhost:${PORT}`);
});