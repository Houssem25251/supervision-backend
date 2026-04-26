const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

router.post('/login', async (req, res) => {
    const { login, password } = req.body;
    try {
        const result = await pool.query(
            `SELECT p.*, po.libelle as role FROM Personnel p
             JOIN Postes po ON p.codeposte = po.codeposte
             WHERE p.login = $1`,
            [login]
        );
        if (result.rows.length === 0) return res.status(401).json({ error: 'Utilisateur introuvable' });
        const user = result.rows[0];
        const valid = await bcrypt.compare(password, user.motp);
        if (!valid) return res.status(401).json({ error: 'Mot de passe incorrect' });
        const token = jwt.sign(
            { id: user.idpers, login: user.login, role: user.role, nom: user.nompers, prenom: user.prenompers },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        res.json({ token, user: { id: user.idpers, nom: user.nompers, prenom: user.prenompers, role: user.role } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/register', async (req, res) => {
    const { nompers, prenompers, login, password, codeposte, telpers, adrpers, villepers } = req.body;
    try {
        const hash = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO Personnel (nompers, prenompers, login, motp, codeposte, telpers, adrpers, villepers, d_embauche)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,CURRENT_DATE) RETURNING idpers`,
            [nompers, prenompers, login, hash, codeposte, telpers, adrpers, villepers]
        );
        res.json({ id: result.rows[0].idpers, message: 'Utilisateur créé' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
