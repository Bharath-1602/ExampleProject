const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ── MongoDB Connection ───────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/vitacare_records';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Health-Record-Service connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ── Health Record Schema ─────────────────────────────────────────────
const recordSchema = new mongoose.Schema({
  patientName:  { type: String, required: true },
  patientEmail: { type: String, required: true },
  age:          { type: Number, required: true },
  bloodGroup:   { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], required: true },
  diagnosis:    { type: String, required: true },
  treatment:    { type: String, required: true },
  doctorName:   { type: String, required: true },
  medications:  { type: [String], default: [] },
  notes:        { type: String, default: '' },
  recordDate:   { type: Date, default: Date.now },
  createdAt:    { type: Date, default: Date.now }
});

const HealthRecord = mongoose.model('HealthRecord', recordSchema);

// ── Health Check ─────────────────────────────────────────────────────
app.get('/api/records/health', (req, res) => {
  res.json({ status: 'ok', service: 'health-record-service' });
});

// ── Get All Records ──────────────────────────────────────────────────
app.get('/api/records', async (req, res) => {
  try {
    const records = await HealthRecord.find().sort({ createdAt: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Get Records by Patient Email ─────────────────────────────────────
app.get('/api/records/patient/:email', async (req, res) => {
  try {
    const records = await HealthRecord.find({ patientEmail: req.params.email }).sort({ recordDate: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Get Record by ID ─────────────────────────────────────────────────
app.get('/api/records/:id', async (req, res) => {
  try {
    const record = await HealthRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json(record);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Create Record ────────────────────────────────────────────────────
app.post('/api/records', async (req, res) => {
  try {
    const record = await HealthRecord.create(req.body);
    res.status(201).json({ message: 'Health record created successfully', record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Update Record ────────────────────────────────────────────────────
app.put('/api/records/:id', async (req, res) => {
  try {
    const record = await HealthRecord.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json({ message: 'Health record updated successfully', record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Delete Record ────────────────────────────────────────────────────
app.delete('/api/records/:id', async (req, res) => {
  try {
    const record = await HealthRecord.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ error: 'Record not found' });
    res.json({ message: 'Health record deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Start Server ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 3004;
app.listen(PORT, () => console.log(`🚀 Health-Record-Service running on port ${PORT}`));
