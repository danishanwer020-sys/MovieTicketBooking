
const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcryptjs');

// REGISTER USER
router.post('/register', async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            message: 'Please enter all details'
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const sql = 'INSERT INTO users (name, email, password) VALUES (?, ?, ?)';

        db.query(sql, [name, email, hashedPassword], (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') {
                    return res.status(409).json({
                        message: 'Email already registered'
                    });
                }

                return res.status(500).json({ message: 'Registration failed' });
            }

            res.status(201).json({
                message: 'User registered successfully!',
                userId: result.insertId
            });
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// LOGIN USER
router.post('/login', (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: 'Please enter email and password'
        });
    }

    db.query('SELECT * FROM users WHERE email = ?', [email],
        async (err, result) => {
            if (err) {
                return res.status(500).json({ message: 'Database error' });
            }

            if (result.length === 0) {
                return res.status(401).json({
                    message: 'Invalid email or password'
                });
            }

            const user = result[0];
            const match = await bcrypt.compare(password, user.password);

            if (!match) {
                return res.status(401).json({
                    message: 'Invalid email or password'
                });
            }

            res.json({
                message: 'Login successful!',
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email
                }
            });
        });
});

module.exports = router;
