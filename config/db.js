const mysql = require('mysql2');

const con = mysql.createConnection({
    host: '127.0.0.1',
    user: 'root',
    password: 'root@0786',
    database: 'movie_ticket_booking',
    port: 3306,
    allowPublicKeyRetrieval: true
});

con.connect((err) => {
    if (err) {
        console.log("Database connection failed!", err);
    } else {
        console.log("MySQL Connected Successfully!");
    }
});

module.exports = con;