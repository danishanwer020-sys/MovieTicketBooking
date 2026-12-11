
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ADD THEATRE
router.post('/', (req, res) => {
    const { name, location } = req.body;

    if (!name || !location) {
        return res.status(400).json({ message: 'Enter all details' });
    }

    const sql = 'INSERT INTO theatres (name, location) VALUES (?, ?)';

    db.query(sql, [name, location], (err, result) => {
        if (err) {
            return res.status(500).json({ message: 'Theatre addition failed' });
        }

        res.status(201).json({
            message: 'Theatre added successfully!',
            theatreId: result.insertId
        });
    });
});

// GET ALL THEATRES
router.get('/', (req, res) => {
    db.query('SELECT * FROM theatres', (err, result) => {
        if (err) {
            return res.status(500).json({ message: 'Database error' });
        }

        res.json(result);
    });
});

// GET THEATRE BY ID
router.get('/:id', (req, res) => {
    db.query('SELECT * FROM theatres WHERE id = ?', [req.params.id],
        (err, result) => {
            if (err) {
                return res.status(500).json({ message: 'Database error' });
            }

            if (result.length === 0) {
                return res.status(404).json({ message: 'Theatre not found' });
            }

            res.json(result[0]);
        }
    );
});

// UPDATE THEATRE
router.put('/:id', (req, res) => {
    const { name, location } = req.body;

    const sql = 'UPDATE theatres SET name = ?, location = ? WHERE id = ?';

    db.query(sql, [name, location, req.params.id], (err, result) => {
        if (err) {
            return res.status(500).json({ message: 'Update failed' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Theatre not found' });
        }

        res.json({ message: 'Theatre updated successfully!' });
    });
});

// DELETE THEATRE
router.delete('/:id', (req, res) => {
    db.query('DELETE FROM theatres WHERE id = ?', [req.params.id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    message: 'Delete failed. Theatre may be linked to shows or seats.'
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ message: 'Theatre not found' });
            }

            res.json({ message: 'Theatre deleted successfully!' });
        }
    );
});

module.exports = router;
