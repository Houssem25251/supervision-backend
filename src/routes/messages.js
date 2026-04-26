const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
    const userId = req.user.id;
    try {
        const result = await pool.query(
            `SELECT m.*, 
                    ps.nompers || ' ' || ps.prenompers as sender_nom,
                    pr.nompers || ' ' || pr.prenompers as receiver_nom
             FROM Messages m
             JOIN Personnel ps ON m.sender_id = ps.idpers
             JOIN Personnel pr ON m.receiver_id = pr.idpers
             WHERE m.receiver_id = $1 OR m.sender_id = $1
             ORDER BY m.created_at DESC LIMIT 50`,
            [userId]
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/', auth, async (req, res) => {
    const { receiver_id, contenu, nocde, type } = req.body;
    const sender_id = req.user.id;
    try {
        const result = await pool.query(
            `INSERT INTO Messages (sender_id, receiver_id, contenu, nocde, type)
             VALUES ($1,$2,$3,$4,$5) RETURNING *`,
            [sender_id, receiver_id, contenu, nocde || null, type || 'info']
        );
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.patch('/:id/lu', auth, async (req, res) => {
    try {
        await pool.query(`UPDATE Messages SET lu = TRUE WHERE id = $1`, [req.params.id]);
        res.json({ message: 'Message marqué comme lu' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
