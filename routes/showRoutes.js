
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// ADD SHOW
router.post('/', (req, res) => {
    const { movie_id, theatre_id, show_date, show_time } = req.body;

    if (!movie_id || !theatre_id || !show_date || !show_time) {
        return res.status(400).json({ message: 'Enter all details' });
    }

    const sql = `INSERT INTO shows
                 (movie_id, theatre_id, show_date, show_time)
                 VALUES (?, ?, ?, ?)`;

    db.query(sql, [movie_id, theatre_id, show_date, show_time],
        (err, result) => {
            if (err) {
                return res.status(500).json({ message: 'Show creation failed' });
            }

            res.status(201).json({
                message: 'Show added successfully!',
                showId: result.insertId
            });
        }
    );
});

// GET ALL SHOWS
router.get('/', (req, res) => {
    const sql = `
        SELECT shows.*, movies.title, theatres.name AS theatre_name
        FROM shows
        JOIN movies ON shows.movie_id = movies.id
        JOIN theatres ON shows.theatre_id = theatres.id
    `;

    db.query(sql, (err, result) => {
        if (err) {
            return res.status(500).json({ message: 'Database error' });
        }

        res.json(result);
    });
});

// GET SHOW BY ID
router.get('/:id', (req, res) => {
    db.query('SELECT * FROM shows WHERE id = ?', [req.params.id],
        (err, result) => {
            if (err) {
                return res.status(500).json({ message: 'Database error' });
            }

            if (result.length === 0) {
                return res.status(404).json({ message: 'Show not found' });
            }

            res.json(result[0]);
        }
    );
});

// UPDATE SHOW
router.put('/:id', (req, res) => {
    const { movie_id, theatre_id, show_date, show_time } = req.body;

    const sql = `UPDATE shows
                 SET movie_id = ?, theatre_id = ?, show_date = ?, show_time = ?
                 WHERE id = ?`;

    db.query(sql,
        [movie_id, theatre_id, show_date, show_time, req.params.id],
        (err, result) => {
            if (err) {
                return res.status(500).json({ message: 'Show update failed' });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ message: 'Show not found' });
            }

            res.json({ message: 'Show updated successfully!' });
        }
    );
});

// DELETE SHOW
router.delete('/:id', (req, res) => {
    db.query('DELETE FROM shows WHERE id = ?', [req.params.id],
        (err, result) => {
            if (err) {
                return res.status(500).json({
                    message: 'Delete failed. This show may have bookings.'
                });
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({ message: 'Show not found' });
            }

            res.json({ message: 'Show deleted successfully!' });
        }
    );
});

module.exports = router;
