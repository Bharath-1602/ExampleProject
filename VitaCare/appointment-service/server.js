const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ── MongoDB Connection ───────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/vitacare_appointments';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Appointment-Service connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ── Appointment Schema ───────────────────────────────────────────────
const appointmentSchema = new mongoose.Schema({
  patientName:  { type: String, required: true },
  patientEmail: { type: String, required: true },
  doctorName:   { type: String, required: true },
  department:   { type: String, enum: ['cardiology', 'dermatology', 'neurology', 'orthopedics', 'pediatrics', 'general'], default: 'general' },
  date:         { type: Date, required: true },
  time:         { type: String, required: true },
  status:       { type: String, enum: ['scheduled', 'completed', 'cancelled'], default: 'scheduled' },
  notes:        { type: String, default: '' },
  createdAt:    { type: Date, default: Date.now }
});

const Appointment = mongoose.model('Appointment', appointmentSchema);

// ── Health Check ─────────────────────────────────────────────────────
app.get('/api/appointments/health', (req, res) => {
  res.json({ status: 'ok', service: 'appointment-service' });
});

// ── Get All Appointments ─────────────────────────────────────────────
app.get('/api/appointments', async (req, res) => {
  try {
    const appointments = await Appointment.find().sort({ date: -1 });
    res.json(appointments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Get Appointment by ID ────────────────────────────────────────────
app.get('/api/appointments/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    res.json(appointment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Create Appointment ───────────────────────────────────────────────
app.post('/api/appointments', async (req, res) => {
  try {
    const appointment = await Appointment.create(req.body);
    res.status(201).json({ message: 'Appointment created successfully', appointment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Update Appointment ───────────────────────────────────────────────
app.put('/api/appointments/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    res.json({ message: 'Appointment updated successfully', appointment });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Delete Appointment ───────────────────────────────────────────────
app.delete('/api/appointments/:id', async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndDelete(req.params.id);
    if (!appointment) return res.status(404).json({ error: 'Appointment not found' });
    res.json({ message: 'Appointment deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Start Server ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 3003;
app.listen(PORT, () => console.log(`🚀 Appointment-Service running on port ${PORT}`));
