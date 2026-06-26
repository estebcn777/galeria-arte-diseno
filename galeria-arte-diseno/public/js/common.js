// Utilidades compartidas por todas las páginas

const API = {
  async request(url, options = {}) {
    const res = await fetch(url, { credentials: 'same-origin', ...options });
    let data = null;
    const text = await res.text();
    if (text) {
      try { data = JSON.parse(text); } catch (_e) { data = text; }
    }
    if (!res.ok) {
      const msg = (data && data.error) || 'Ocurrió un error.';
      throw new Error(msg);
    }
    return data;
  },
  get(url) { return this.request(url); },
  post(url, body) {
    return this.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  },
  postForm(url, formData) {
    return this.request(url, { method: 'POST', body: formData });
  },
  putForm(url, formData) {
    return this.request(url, { method: 'PUT', body: formData });
  },
  put(url, body) {
    return this.request(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
  },
  del(url) { return this.request(url, { method: 'DELETE' }); },
};

function formatPrice(value) {
  const n = Number(value) || 0;
  return n.toLocaleString('es-CO', { style: 'currency', currency: 'COP', minimumFractionDigits: 0 });
}

function imageUrl(filename) {
  return `/uploads/${filename}`;
}

function primaryImage(product) {
  if (!product.images || product.images.length === 0) return null;
  const primary = product.images.find((i) => i.is_primary) || product.images[0];
  return primary;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Toasts
function toast(message, type = 'ok') {
  const area = document.getElementById('toastArea');
  if (!area) return alert(message);
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  area.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.3s';
    setTimeout(() => el.remove(), 300);
  }, 3200);
}
