const express = require('express');
const router = express.Router();
const pool = require('../config/db');
const auth = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
    const { debut, fin, livreur, etat, client, nocde } = req.query;
    let query = `
        SELECT lc.nocde, lc.dateliv, lc.etatliv, lc.modepay, lc.remarque,
               p.nompers || ' ' || p.prenompers as livreur,
               p.idpers as livreur_id,
               c.nomclt || ' ' || COALESCE(c.prenomclt,'') as client,
               c.noclt, c.telclt, c.adrclt, c.villeclt,
               cmd.datecde, cmd.etatcde,
               COALESCE(SUM(a.prixv * lg.qtecde), 0) as montant,
               COALESCE(SUM(lg.qtecde), 0) as nb_articles
        FROM LivraisonCom lc
        JOIN Commandes cmd ON lc.nocde = cmd.nocde
        JOIN Clients c ON cmd.noclt = c.noclt
        JOIN Personnel p ON lc.livreur = p.idpers
        LEFT JOIN LigCdes lg ON lg.nocde = lc.nocde
        LEFT JOIN Articles a ON a.refart = lg.refart
        WHERE 1=1
    `;
    const params = [];
    let idx = 1;
    if (debut) { query += ` AND lc.dateliv >= $${idx++}`; params.push(debut); }
    if (fin) { query += ` AND lc.dateliv <= $${idx++}`; params.push(fin); }
    if (livreur) { query += ` AND lc.livreur = $${idx++}`; params.push(livreur); }
    if (etat) { query += ` AND lc.etatliv = $${idx++}`; params.push(etat); }
    if (client) { query += ` AND c.noclt = $${idx++}`; params.push(client); }
    if (nocde) { query += ` AND lc.nocde = $${idx++}`; params.push(nocde); }
    query += ` GROUP BY lc.nocde, lc.dateliv, lc.etatliv, lc.modepay, lc.remarque,
               p.nompers, p.prenompers, p.idpers, c.nomclt, c.prenomclt, c.noclt,
               c.telclt, c.adrclt, c.villeclt, cmd.datecde, cmd.etatcde
               ORDER BY lc.dateliv DESC`;
    try {
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/today', auth, async (req, res) => {
    const userId = req.user.id;
    const role = req.user.role;
    let query = `
        SELECT lc.nocde, lc.dateliv, lc.etatliv, lc.modepay, lc.remarque,
               p.nompers || ' ' || p.prenompers as livreur, p.idpers as livreur_id,
               c.nomclt || ' ' || COALESCE(c.prenomclt,'') as client,
               c.noclt, c.telclt, c.adrclt, c.villeclt, c.code_postal,
               cmd.datecde,
               COALESCE(SUM(a.prixv * lg.qtecde), 0) as montant,
               COALESCE(SUM(lg.qtecde), 0) as nb_articles,
               ROW_NUMBER() OVER (ORDER BY lc.nocde) as ordre
        FROM LivraisonCom lc
        JOIN Commandes cmd ON lc.nocde = cmd.nocde
        JOIN Clients c ON cmd.noclt = c.noclt
        JOIN Personnel p ON lc.livreur = p.idpers
        LEFT JOIN LigCdes lg ON lg.nocde = lc.nocde
        LEFT JOIN Articles a ON a.refart = lg.refart
        WHERE lc.dateliv = CURRENT_DATE
    `;
    const params = [];
    if (role === 'Livreur') { query += ` AND lc.livreur = $1`; params.push(userId); }
    query += ` GROUP BY lc.nocde, lc.dateliv, lc.etatliv, lc.modepay, lc.remarque,
               p.nompers, p.prenompers, p.idpers, c.nomclt, c.prenomclt, c.noclt,
               c.telclt, c.adrclt, c.villeclt, c.code_postal, cmd.datecde
               ORDER BY lc.nocde`;
    try {
        const result = await pool.query(query, params);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/dashboard', auth, async (req, res) => {
    try {
        const byLivreurEtat = await pool.query(`
            SELECT p.nompers || ' ' || p.prenompers as livreur, lc.etatliv, COUNT(*) as total
            FROM LivraisonCom lc
            JOIN Personnel p ON lc.livreur = p.idpers
            WHERE lc.dateliv = CURRENT_DATE
            GROUP BY p.nompers, p.prenompers, lc.etatliv ORDER BY livreur
        `);
        const byClientEtat = await pool.query(`
            SELECT c.nomclt || ' ' || COALESCE(c.prenomclt,'') as client, lc.etatliv, COUNT(*) as total
            FROM LivraisonCom lc
            JOIN Commandes cmd ON lc.nocde = cmd.nocde
            JOIN Clients c ON cmd.noclt = c.noclt
            WHERE lc.dateliv = CURRENT_DATE
            GROUP BY c.nomclt, c.prenomclt, lc.etatliv ORDER BY client
        `);
        res.json({ byLivreurEtat: byLivreurEtat.rows, byClientEtat: byClientEtat.rows });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.patch('/:nocde/etat', auth, async (req, res) => {
    const { nocde } = req.params;
    const { etatliv, remarque } = req.body;
    try {
        await pool.query(
            `UPDATE LivraisonCom SET etatliv = $1, remarque = $2 WHERE nocde = $3`,
            [etatliv, remarque || null, nocde]
        );
        res.json({ message: 'Livraison mise à jour' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/livreurs', auth, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT p.idpers, p.nompers, p.prenompers, p.telpers
             FROM Personnel p JOIN Postes po ON p.codeposte = po.codeposte
             WHERE po.libelle = 'Livreur'`
        );
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
