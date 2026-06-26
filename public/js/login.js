// Lógica de inicio de sesión

const form = document.getElementById('loginForm');
const errorEl = document.getElementById('loginError');

// Si ya hay sesión, ir directo al panel
(async function checkSession() {
  try {
    const { user } = await API.get('/api/auth/me');
    if (user && user.role === 'admin') {
      window.location.href = '/admin';
    }
  } catch (_e) { /* sin sesión */ }
})();

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  errorEl.textContent = '';
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  try {
    await API.post('/api/auth/login', { username, password });
    window.location.href = '/admin';
  } catch (err) {
    errorEl.textContent = err.message;
  }
});
