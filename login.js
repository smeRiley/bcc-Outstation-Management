// public/js/login.js

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('loginForm');
    const message = document.getElementById('login-message');

    form.addEventListener('submit', async(e) => {
        e.preventDefault();

        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value.trim();

        if (!username || !password) {
            message.textContent = "Please enter both username and password.";
            return;
        }

        try {
            const response = await fetch('http://localhost:3000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password }),
            });

            const data = await response.json();

            if (!response.ok) {
                message.textContent = data.message || "Login failed. Try again.";
                return;
            }

            // ✅ Save token and role in localStorage
            localStorage.setItem('token', data.token);
            localStorage.setItem('role', data.role);

            // ✅ Redirect to dashboard
            window.location.href = 'dashboard.html';
        } catch (err) {
            console.error('Login error:', err);
            message.textContent = "Server error. Please try again later.";
        }
    });
});