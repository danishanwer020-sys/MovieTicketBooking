
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// CREATE - Add Movie
router.post('/', (req, res) => {

    const { title, genre, duration, language, description } = req.body;

    const sql = `INSERT INTO movies
    (title, genre, duration, language, description)
    VALUES (?, ?, ?, ?, ?)`;

    db.query(sql, [title, genre, duration, language, description],
        (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json({
                message: 'Movie added successfully!',
                movieId: result.insertId
            });
        });
});

// READ - Get All Movies
router.get('/', (req, res) => {

    db.query('SELECT * FROM movies', (err, result) => {

        if (err) {
            return res.status(500).json(err);
        }

        res.json(result);
    });
});

// READ - Get Movie By ID
router.get('/:id', (req, res) => {

    db.query('SELECT * FROM movies WHERE id = ?',
        [req.params.id], (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            if (result.length === 0) {
                return res.status(404).json({
                    message: 'Movie not found'
                });
            }

            res.json(result[0]);
        });
});

// UPDATE - Update Movie
router.put('/:id', (req, res) => {

    const { title, genre, duration, language, description } = req.body;

    const sql = `UPDATE movies SET
    title = ?, genre = ?, duration = ?, language = ?, description = ?
    WHERE id = ?`;

    db.query(sql,
        [title, genre, duration, language, description, req.params.id],
        (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: 'Movie not found'
                });
            }

            res.json({
                message: 'Movie updated successfully!'
            });
        });
});

// DELETE - Delete Movie
router.delete('/:id', (req, res) => {

    db.query('DELETE FROM movies WHERE id = ?',
        [req.params.id], (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: 'Movie not found'
                });
            }

            res.json({
                message: 'Movie deleted successfully!'
            });
        });
});

module.exports = router;
