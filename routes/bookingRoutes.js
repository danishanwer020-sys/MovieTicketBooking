
const express = require('express');
const router = express.Router();
const db = require('../config/db');

// CREATE BOOKING
router.post('/', (req, res) => {
    const { user_id, show_id, seat_ids } = req.body;

    if (!user_id || !show_id || !Array.isArray(seat_ids) || seat_ids.length === 0) {
        return res.status(400).json({
            message: 'Enter user_id, show_id and seat_ids'
        });
    }

    const ids = seat_ids.map(Number);

    if (
        ids.some(id => !Number.isInteger(id) || id <= 0) ||
        new Set(ids).size !== ids.length
    ) {
        return res.status(400).json({ message: 'Invalid or duplicate seat IDs' });
    }

    db.beginTransaction(err => {
        if (err) {
            return res.status(500).json({ message: 'Transaction failed' });
        }

        function fail(message, status = 400) {
            return db.rollback(() => res.status(status).json({ message }));
        }

        // CHECK SHOW
        db.query('SELECT * FROM shows WHERE id = ?', [show_id], (err, shows) => {
            if (err) return fail('Database error', 500);
            if (shows.length === 0) return fail('Show not found');

            const show = shows[0];

            // CHECK SEATS
            db.query(
                'SELECT id FROM seats WHERE theatre_id = ? AND id IN (?)',
                [show.theatre_id, ids],
                (err, seats) => {
                    if (err) return fail('Database error', 500);

                    if (seats.length !== ids.length) {
                        return fail('Some seats do not belong to this theatre');
                    }

                    // CHECK EXISTING BOOKINGS
                    db.query(
                        `SELECT seat_id FROM booking_seats
                         WHERE show_id = ? AND seat_id IN (?)
                         FOR UPDATE`,
                        [show_id, ids],
                        (err, occupied) => {
                            if (err) return fail('Database error', 500);

                            if (occupied.length > 0) {
                                return fail('One or more seats are already booked');
                            }

                            const total = ids.length * Number(show.ticket_price);

                            // INSERT BOOKING
                            db.query(
                                `INSERT INTO bookings
                                 (user_id, show_id, total_amount)
                                 VALUES (?, ?, ?)`,
                                [user_id, show_id, total],
                                (err, result) => {
                                    if (err) return fail('Booking creation failed. Check user ID.');

                                    const bookingId = result.insertId;

                                    // INSERT BOOKED SEATS
                                    const values = ids.flatMap(seatId => [
                                        bookingId, show_id, seatId
                                    ]);

                                    const placeholders = ids.map(() => '(?, ?, ?)').join(', ');

                                    db.query(
                                        `INSERT INTO booking_seats
                                         (booking_id, show_id, seat_id)
                                         VALUES ${placeholders}`,
                                        values,
                                        err => {
                                            if (err) return fail('Seat booking failed', 409);

                                            db.commit(err => {
                                                if (err) {
                                                    return fail('Booking could not be saved', 500);
                                                }

                                                res.status(201).json({
                                                    message: 'Tickets booked successfully!',
                                                    bookingId,
                                                    seats: ids,
                                                    totalAmount: total
                                                });
                                            });
                                        }
                                    );
                                }
                            );
                        }
                    );
                }
            );
        });
    });
});

// GET ALL BOOKINGS
router.get('/', (req, res) => {
    const sql = `
        SELECT b.*, u.name, m.title, s.show_date, s.show_time
        FROM bookings b
        JOIN users u ON b.user_id = u.id
        JOIN shows s ON b.show_id = s.id
        JOIN movies m ON s.movie_id = m.id
    `;

    db.query(sql, (err, result) => {
        if (err) return res.status(500).json({ message: 'Database error' });
        res.json(result);
    });
});


// GET BOOKING HISTORY BY USER ID
router.get('/user/:userId', (req, res) => {
    const sql = `
        SELECT b.*, m.title, s.show_date, s.show_time,
               bs.seat_id, seats.seat_number
        FROM bookings b
        JOIN shows s ON b.show_id = s.id
        JOIN movies m ON s.movie_id = m.id
        LEFT JOIN booking_seats bs ON b.id = bs.booking_id
        LEFT JOIN seats ON bs.seat_id = seats.id
        WHERE b.user_id = ?
    `;

    db.query(sql, [req.params.userId], (err, result) => {
        if (err) {
            return res.status(500).json({ message: 'Database error' });
        }

        res.json(result);
    });
});


// GET BOOKING BY ID
router.get('/:id', (req, res) => {
    const sql = `
        SELECT b.*, bs.seat_id
        FROM bookings b
        LEFT JOIN booking_seats bs ON b.id = bs.booking_id
        WHERE b.id = ?
    `;

    db.query(sql, [req.params.id], (err, result) => {
        if (err) return res.status(500).json({ message: 'Database error' });

        if (result.length === 0) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        res.json(result);
    });
});

// CANCEL BOOKING
router.patch('/:id/cancel', (req, res) => {
    const bookingId = req.params.id;

    db.beginTransaction(err => {
        if (err) {
            return res.status(500).json({ message: 'Transaction failed' });
        }

        db.query(
            'SELECT * FROM bookings WHERE id = ? FOR UPDATE',
            [bookingId],
            (err, result) => {
                if (err) {
                    return db.rollback(() =>
                        res.status(500).json({ message: 'Database error' })
                    );
                }

                if (result.length === 0) {
                    return db.rollback(() =>
                        res.status(404).json({ message: 'Booking not found' })
                    );
                }

                if (result[0].status === 'CANCELLED') {
                    return db.rollback(() =>
                        res.status(400).json({ message: 'Booking already cancelled' })
                    );
                }

                db.query(
                    "UPDATE bookings SET status = 'CANCELLED' WHERE id = ?",
                    [bookingId],
                    err => {
                        if (err) {
                            return db.rollback(() =>
                                res.status(500).json({ message: 'Cancellation failed' })
                            );
                        }

                        db.query(
                            'DELETE FROM booking_seats WHERE booking_id = ?',
                            [bookingId],
                            err => {
                                if (err) {
                                    return db.rollback(() =>
                                        res.status(500).json({ message: 'Seat release failed' })
                                    );
                                }

                                db.commit(err => {
                                    if (err) {
                                        return db.rollback(() =>
                                            res.status(500).json({ message: 'Commit failed' })
                                        );
                                    }

                                    res.json({
                                        message: 'Booking cancelled successfully!'
                                    });
                                });
                            }
                        );
                    }
                );
            }
        );
    });
});


module.exports = router;
