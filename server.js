require('dotenv').config();
const path = require('path');
const express = require('express');
const pool = require('./db');
const authRoutes = require('./authRoutes');
const shipmentRoutes = require('./shipmentRoutes');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ok', db: 'connected' });
  } catch (err) {
    res.status(500).json({ status: 'error', db: 'disconnected' });
  }
});

app.use('/auth', authRoutes);
app.use('/shipments', shipmentRoutes);

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
