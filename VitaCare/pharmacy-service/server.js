const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// ── MongoDB Connection ───────────────────────────────────────────────
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/vitacare_pharmacy';

mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Pharmacy-Service connected to MongoDB'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ── Medicine Schema ──────────────────────────────────────────────────
const medicineSchema = new mongoose.Schema({
  name:         { type: String, required: true },
  brand:        { type: String, required: true },
  category:     { type: String, enum: ['tablet', 'capsule', 'syrup', 'injection', 'ointment', 'drops'], default: 'tablet' },
  price:        { type: Number, required: true },
  stock:        { type: Number, default: 0 },
  prescription: { type: Boolean, default: false },
  description:  { type: String, default: '' },
  expiryDate:   { type: Date },
  createdAt:    { type: Date, default: Date.now }
});

const Medicine = mongoose.model('Medicine', medicineSchema);

// ── Health Check ─────────────────────────────────────────────────────
app.get('/api/pharmacy/health', (req, res) => {
  res.json({ status: 'ok', service: 'pharmacy-service' });
});

// ── Get All Medicines ────────────────────────────────────────────────
app.get('/api/pharmacy', async (req, res) => {
  try {
    const medicines = await Medicine.find().sort({ createdAt: -1 });
    res.json(medicines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Get Medicine by ID ───────────────────────────────────────────────
app.get('/api/pharmacy/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findById(req.params.id);
    if (!medicine) return res.status(404).json({ error: 'Medicine not found' });
    res.json(medicine);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Add Medicine ─────────────────────────────────────────────────────
app.post('/api/pharmacy', async (req, res) => {
  try {
    const medicine = await Medicine.create(req.body);
    res.status(201).json({ message: 'Medicine added successfully', medicine });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Update Medicine ──────────────────────────────────────────────────
app.put('/api/pharmacy/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!medicine) return res.status(404).json({ error: 'Medicine not found' });
    res.json({ message: 'Medicine updated successfully', medicine });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Delete Medicine ──────────────────────────────────────────────────
app.delete('/api/pharmacy/:id', async (req, res) => {
  try {
    const medicine = await Medicine.findByIdAndDelete(req.params.id);
    if (!medicine) return res.status(404).json({ error: 'Medicine not found' });
    res.json({ message: 'Medicine deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Start Server ─────────────────────────────────────────────────────
const PORT = process.env.PORT || 3002;
app.listen(PORT, () => console.log(`🚀 Pharmacy-Service running on port ${PORT}`));
