
const API = 'http://localhost:3000/api';

let allMovies = [];
let selectedShow = null;
let selectedSeats = [];

// HTML ELEMENTS
const movieContainer = document.getElementById('moviesContainer');
const showContainer = document.getElementById('showContainer');

// SAFE HTML DISPLAY
function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    })[char]);
}

// LOAD MOVIES FROM DATABASE
async function loadMovies() {
    try {
        movieContainer.innerHTML = '<p>Loading movies...</p>';

        const response = await fetch(`${API}/movies`);

        if (!response.ok) {
            throw new Error('Unable to load movies');
        }

        allMovies = await response.json();

        displayMovies(allMovies);

    } catch (error) {
        console.error(error);
        movieContainer.innerHTML =
            '<p>Unable to load movies. Check your server!</p>';
    }
}

// DISPLAY MOVIES WITH POSTERS
function displayMovies(movies) {
    movieContainer.innerHTML = '';

    document.getElementById('movieCount').textContent =
        `${movies.length} Movies Available`;

    if (movies.length === 0) {
        movieContainer.innerHTML = '<p>No movies found!</p>';
        return;
    }

    movies.forEach(movie => {
        const card = document.createElement('div');
        card.className = 'movie-card';

        const poster = movie.poster_url ||
            'https://placehold.co/400x600/222222/ffffff?text=Movie+Poster';

        card.innerHTML = `
            <img
                class="movie-poster"
                src="${escapeHTML(poster)}"
                alt="${escapeHTML(movie.title)} poster"
                onerror="this.onerror=null;this.src='https://placehold.co/400x600/222222/ffffff?text=Poster+Unavailable'"
            >

            <div class="movie-info">
                <h3>${escapeHTML(movie.title)}</h3>

                <p>Genre: ${escapeHTML(movie.genre)}</p>

                <p>Duration: ${movie.duration} minutes</p>

                <p>Language: ${escapeHTML(movie.language)}</p>

                <button class="book-btn">Book Tickets</button>
            </div>
        `;

        card.querySelector('.book-btn').addEventListener('click', () => {
            loadShows(movie.id, movie.title);
        });

        movieContainer.appendChild(card);
    });
}

// SEARCH, FILTER AND SORT
function filterMovies() {
    const search = document
        .getElementById('search')
        .value.toLowerCase();

    const genre = document.getElementById('genreFilter').value;

    const sort = document.getElementById('sortMovies').value;

    let filteredMovies = allMovies.filter(movie => {
        const matchesSearch =
            movie.title.toLowerCase().includes(search);

        const matchesGenre =
            genre === 'All' || movie.genre === genre;

        return matchesSearch && matchesGenre;
    });

    if (sort === 'az') {
        filteredMovies.sort((a, b) =>
            a.title.localeCompare(b.title)
        );
    }

    if (sort === 'za') {
        filteredMovies.sort((a, b) =>
            b.title.localeCompare(a.title)
        );
    }

    displayMovies(filteredMovies);
}

document.getElementById('search')
    .addEventListener('input', filterMovies);

document.getElementById('genreFilter')
    .addEventListener('change', filterMovies);

document.getElementById('sortMovies')
    .addEventListener('change', filterMovies);


// LOAD SHOWS FOR SELECTED MOVIE
async function loadShows(movieId, movieTitle) {
    selectedShow = null;
    selectedSeats = [];

    showContainer.innerHTML = '<p>Loading shows...</p>';

    document.getElementById('shows').scrollIntoView({
        behavior: 'smooth'
    });

    try {
        const response = await fetch(`${API}/shows`);

        if (!response.ok) {
            throw new Error('Unable to load shows');
        }

        const shows = await response.json();

        const movieShows = shows.filter(show =>
            Number(show.movie_id) === Number(movieId)
        );

        showContainer.innerHTML = `
            <h2>${escapeHTML(movieTitle)}</h2>
        `;

        if (movieShows.length === 0) {
            showContainer.innerHTML +=
                '<p>No shows available for this movie.</p>';
            return;
        }

        movieShows.forEach(show => {
            const card = document.createElement('div');

            card.className = 'show-card';

            card.innerHTML = `
                <h3>${escapeHTML(show.theatre_name)}</h3>

                <p>Date: ${escapeHTML(show.show_date)}</p>

                <p>Time: ${escapeHTML(show.show_time)}</p>

                <p>Ticket Price: ₹${Number(show.ticket_price).toFixed(2)}</p>

                <button class="choose-btn">Choose Seats</button>
            `;

            card.querySelector('.choose-btn')
                .addEventListener('click', () => {
                    loadSeats(show);
                });

            showContainer.appendChild(card);
        });

    } catch (error) {
        console.error(error);
        showContainer.innerHTML =
            '<p>Unable to load shows.</p>';
    }
}


// LOAD SEATS
async function loadSeats(show) {
    selectedShow = show;
    selectedSeats = [];

    showContainer.innerHTML = '<p>Loading seats...</p>';

    try {
        const response = await fetch(
            `${API}/seats/theatre/${show.theatre_id}`
        );

        if (!response.ok) {
            throw new Error('Unable to load seats');
        }

        const seats = await response.json();

        showContainer.innerHTML = `
            <h2>Select Your Seats</h2>

            <p>Movie: ${escapeHTML(show.title)}</p>

            <p>Theatre: ${escapeHTML(show.theatre_name)}</p>

            <p>Ticket Price: ₹${Number(show.ticket_price).toFixed(2)}</p>

            <h3 class="screen">SCREEN</h3>

            <div id="seatList" class="seat-list"></div>

            <p id="selectedSeatText">Selected Seats: None</p>

            <h3 id="totalPrice">Total: ₹0</h3>

            <div class="booking-user">
                <label>User ID:</label>
                <input
                    id="bookingUserId"
                    type="number"
                    min="1"
                    placeholder="Enter your user ID"
                >
            </div>

            <button id="confirmBooking">
                Confirm Booking
            </button>
        `;

        const seatList = document.getElementById('seatList');

        if (seats.length === 0) {
            seatList.textContent = 'No seats available.';
            return;
        }

        seats.forEach(seat => {
            const label = document.createElement('label');

            label.className = 'seat';

            label.innerHTML = `
                <input type="checkbox" value="${seat.id}">
                <span>${escapeHTML(seat.seat_number)}</span>
            `;

            const checkbox = label.querySelector('input');

            checkbox.addEventListener('change', () => {
                const seatId = Number(checkbox.value);

                if (checkbox.checked) {
                    selectedSeats.push(seatId);
                } else {
                    selectedSeats = selectedSeats.filter(
                        id => id !== seatId
                    );
                }

                updateTotal();
            });

            seatList.appendChild(label);
        });

        document.getElementById('confirmBooking')
            .addEventListener('click', confirmBooking);

        showContainer.scrollIntoView({
            behavior: 'smooth'
        });

    } catch (error) {
        console.error(error);
        showContainer.innerHTML =
            '<p>Unable to load seats.</p>';
    }
}


// UPDATE TOTAL PRICE
function updateTotal() {
    const total =
        selectedSeats.length * Number(selectedShow.ticket_price);

    document.getElementById('selectedSeatText').textContent =
        'Selected Seats: ' +
        (selectedSeats.length ? selectedSeats.join(', ') : 'None');

    document.getElementById('totalPrice').textContent =
        `Total: ₹${total.toFixed(2)}`;
}


// CONFIRM BOOKING
async function confirmBooking() {
    const userId = Number(
        document.getElementById('bookingUserId').value
    );

    if (!userId) {
        alert('Please enter a valid User ID!');
        return;
    }

    if (selectedSeats.length === 0) {
        alert('Please select at least one seat!');
        return;
    }

    const confirmButton =
        document.getElementById('confirmBooking');

    confirmButton.disabled = true;
    confirmButton.textContent = 'Booking...';

    try {
        const response = await fetch(`${API}/bookings`, {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            body: JSON.stringify({
                user_id: userId,
                show_id: selectedShow.id,
                seat_ids: selectedSeats
            })
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.message || 'Booking failed!');
            confirmButton.disabled = false;
            confirmButton.textContent = 'Confirm Booking';
            return;
        }

        showContainer.innerHTML = `
            <div class="success-box">
                <h2>🎉 Booking Successful!</h2>

                <p>Booking ID: ${result.bookingId}</p>

                <p>Seats: ${result.seats.join(', ')}</p>

                <h3>Total Amount: ₹${result.totalAmount}</h3>

                <p>Enjoy your movie!</p>

                <button onclick="loadMovies()">
                    Back to Movies
                </button>
            </div>
        `;

        selectedSeats = [];

    } catch (error) {
        console.error(error);
        alert('Server connection failed!');

        confirmButton.disabled = false;
        confirmButton.textContent = 'Confirm Booking';
    }
}


// START WEBSITE
loadMovies();
