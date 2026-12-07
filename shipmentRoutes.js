const express = require('express');
const pool = require('./db');
const authenticateToken = require('./authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM shipments ORDER BY created_at DESC'
    );
    res.status(200).json({ shipments: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch shipments' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM shipments WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Shipment not found' });
    }

    res.status(200).json({ shipment: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch shipment' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { tracking_code, sender_name, recipient_name, origin, destination, status } = req.body;

    if (!tracking_code || !sender_name || !recipient_name || !origin || !destination) {
      return res.status(400).json({
        error: 'tracking_code, sender_name, recipient_name, origin, and destination are required',
      });
    }

    const result = await pool.query(
      `INSERT INTO shipments
        (tracking_code, sender_name, recipient_name, origin, destination, status, user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        tracking_code,
        sender_name,
        recipient_name,
        origin,
        destination,
        status || 'pending',
        req.user.id,
      ]
    );

    res.status(201).json({ shipment: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Tracking code already exists' });
    }
    res.status(500).json({ error: 'Failed to create shipment' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, destination } = req.body;

    const result = await pool.query(
      `UPDATE shipments
       SET status = COALESCE($1, status),
           destination = COALESCE($2, destination),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING *`,
      [status || null, destination || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Shipment not found' });
    }

    res.status(200).json({ shipment: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update shipment' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM shipments WHERE id = $1 RETURNING id',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Shipment not found' });
    }

    res.status(200).json({ message: 'Shipment deleted', id: result.rows[0].id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete shipment' });
  }
});

module.exports = router;
