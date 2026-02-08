/**
 * Main Entry Point
 * Initializes the game and handles UI events
 */

let game;

/**
 * Get CSRF token from cookie
 * @returns {string|null} The CSRF token or null if not found
 */
function getCsrfToken() {
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'csrf_token') {
            return decodeURIComponent(value);
        }
    }
    return null;
}

/**
 * Fetch wrapper that includes CSRF token
 * @param {string} url - The URL to fetch
 * @param {object} options - Fetch options
 * @returns {Promise<Response>} The fetch response
 */
async function fetchWithCsrf(url, options = {}) {
    const csrfToken = getCsrfToken();

    // Initialize headers if not present
    if (!options.headers) {
        options.headers = {};
    }

    // Add CSRF token to headers for non-GET requests
    if (options.method && options.method !== 'GET' && options.method !== 'HEAD') {
        if (csrfToken) {
            options.headers['X-CSRF-Token'] = csrfToken;
        }
    }

    return fetch(url, options);
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    // Wait for audio context to be ready
    document.body.addEventListener('click', async () => {
        await soundSystem.resume();
    }, { once: true });

    document.body.addEventListener('keydown', async (e) => {
        // Skip Space key - it's handled by setupGlobalKeyHandlers for starting game
        if (e.code === 'Space') return;
        await soundSystem.resume();
    }, { once: true });

    // Initialize game
    game = new Game('game-canvas');

    // Fetch initial high scores
    await game.fetchHighScores();

    // Set up UI event handlers
    setupUIHandlers();

    // Set up global keyboard event handlers
    setupGlobalKeyHandlers();
});

/**
 * Set up global keyboard event handlers
 */
function setupGlobalKeyHandlers() {
    // Handle Space key for starting game from start screen
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space') {
            // Only start game if we're on the start screen
            const startScreen = document.getElementById('start-screen');
            if (startScreen && startScreen.classList.contains('active')) {
                // Prevent default (scrolling)
                e.preventDefault();
                // Switch to game screen and start the game
                showScreen('game-screen');
                game.start();
            }
        }
    });
}

function setupUIHandlers() {
    // Start button
    document.getElementById('start-btn').addEventListener('click', () => {
        showScreen('game-screen');
        game.start();
    });

    // Help button
    document.getElementById('help-btn').addEventListener('click', () => {
        showScreen('help-screen');
    });

    // Rankings button
    document.getElementById('rankings-btn').addEventListener('click', async () => {
        showScreen('rankings-screen');
        await displayRankings();
    });

    // Back from help
    document.getElementById('back-from-help-btn').addEventListener('click', () => {
        showScreen('start-screen');
    });

    // Back from rankings
    document.getElementById('back-from-rankings-btn').addEventListener('click', () => {
        showScreen('start-screen');
    });

    // Pause button
    document.getElementById('pause-btn').addEventListener('click', () => {
        if (game.state === 'playing') {
            game.pause();
        }
    });

    // Resume button
    document.getElementById('resume-btn').addEventListener('click', () => {
        game.resume();
    });

    // Quit button
    document.getElementById('quit-btn').addEventListener('click', () => {
        game.state = 'start';
        showScreen('start-screen');
    });

    // Restart button
    document.getElementById('restart-btn').addEventListener('click', () => {
        showScreen('game-screen');
        game.start();
    });

    // Menu button
    document.getElementById('menu-btn').addEventListener('click', () => {
        game.state = 'start';
        showScreen('start-screen');
    });

    // Submit score button
    document.getElementById('submit-score-btn').addEventListener('click', async () => {
        const nameInput = document.getElementById('player-name');
        const name = nameInput.value.trim() || 'Anonymous';

        const success = await game.submitScore(name);
        if (success) {
            nameInput.value = '';
            document.getElementById('high-score-form').style.display = 'none';
        }
    });

    // Enter key to submit score
    document.getElementById('player-name').addEventListener('keypress', async (e) => {
        if (e.key === 'Enter') {
            const name = e.target.value.trim() || 'Anonymous';
            await game.submitScore(name);
            if (success) {
                e.target.value = '';
                document.getElementById('high-score-form').style.display = 'none';
            }
        }
    });
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

async function displayRankings() {
    const rankingsList = document.getElementById('rankings-list');
    rankingsList.innerHTML = '<p>Loading rankings...</p>';

    try {
        const response = await fetch('/api/scores');
        if (response.ok) {
            const scores = await response.json();

            if (scores.length === 0) {
                rankingsList.innerHTML = '<p>No scores yet. Be the first!</p>';
                return;
            }

            let html = '';
            scores.forEach((entry, index) => {
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}.`;
                html += `
                    <div class="ranking-item ${index < 3 ? 'highlight' : ''}">
                        <span class="ranking-rank">${medal}</span>
                        <span class="ranking-name">${escapeHtml(entry.name)}</span>
                        <span class="ranking-score">${entry.score.toLocaleString()}</span>
                    </div>
                `;
            });

            rankingsList.innerHTML = html;
        } else if (response.status === 429) {
            rankingsList.innerHTML = '<p>Too many requests. Please wait a moment before trying again.</p>';
        } else {
            rankingsList.innerHTML = '<p>Failed to load rankings.</p>';
        }
    } catch (error) {
        console.error('Failed to fetch rankings:', error);
        rankingsList.innerHTML = '<p>Failed to load rankings.</p>';
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
