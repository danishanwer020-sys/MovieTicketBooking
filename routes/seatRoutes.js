
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ADD SEAT
router.post('/', (req, res) => {
    const { theatre_id, seat_number } = req.body;

    if (!theatre_id || !seat_number) {
        return res.status(400).json({ message: 'Enter all details' });
    }

    const sql = 'INSERT INTO seats (theatre_id, seat_number) VALUES (?, ?)';

    db.query(sql, [theatre_id, seat_number], (err, result) => {
        if (err) {
            return res.status(500).json({ message: 'Seat addition failed' });
        }

        res.status(201).json({
            message: 'Seat added successfully!',
            seatId: result.insertId
        });
    });
});

// GET ALL SEATS
router.get('/', (req, res) => {
    db.query('SELECT * FROM seats', (err, result) => {
        if (err) {
            return res.status(500).json({ message: 'Database error' });
        }

        res.json(result);
    });
});

// GET SEATS BY THEATRE
router.get('/theatre/:theatreId', (req, res) => {
    db.query(
        'SELECT * FROM seats WHERE theatre_id = ?',
        [req.params.theatreId],
        (err, result) => {
            if (err) {
                return res.status(500).json({ message: 'Database error' });
            }

            res.json(result);
        }
    );
});

// UPDATE SEAT
router.put('/:id', (req, res) => {
    const { theatre_id, seat_number } = req.body;

    if (!theatre_id || !seat_number) {
        return res.status(400).json({ message: 'Enter all details' });
    }

    const sql = 'UPDATE seats SET theatre_id = ?, seat_number = ? WHERE id = ?';

    db.query(sql, [theatre_id, seat_number, req.params.id], (err, result) => {
        if (err) {
            return res.status(500).json({ message: 'Seat update failed' });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Seat not found' });
        }

        res.json({ message: 'Seat updated successfully!' });
    });
});

// DELETE SEAT
router.delete('/:id', (req, res) => {
    db.query('DELETE FROM seats WHERE id = ?', [req.params.id], (err, result) => {
        if (err) {
            return res.status(500).json({
                message: 'Delete failed. This seat may be linked to a booking.'
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Seat not found' });
        }

        res.json({ message: 'Seat deleted successfully!' });
    });
});

module.exports = router;
