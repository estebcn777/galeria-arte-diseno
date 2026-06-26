// Galería pública (solo lectura)

const grid = document.getElementById('grid');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');
const detailModal = document.getElementById('detailModal');

let searchTimer = null;

async function loadProducts(search = '') {
  try {
    const url = search ? `/api/products?search=${encodeURIComponent(search)}` : '/api/products';
    const products = await API.get(url);
    renderProducts(products);
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderProducts(products) {
  grid.innerHTML = '';
  if (!products.length) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  products.forEach((p) => {
    const primary = primaryImage(p);
    const count = p.images ? p.images.length : 0;
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-img">
        ${primary
          ? `<img src="${imageUrl(primary.filename)}" alt="${escapeHtml(p.name)}" loading="lazy" />`
          : `<div class="no-img">Sin imagen</div>`}
        ${count > 1 ? `<span class="badge-count">${count} fotos</span>` : ''}
      </div>
      <div class="card-body">
        <h3>${escapeHtml(p.name)}</h3>
        <p class="card-features">${escapeHtml(p.features || 'Sin descripción.')}</p>
        <div class="card-price">${formatPrice(p.price)}</div>
        <div class="card-actions">
          <button class="btn small primary" style="width:100%; justify-content:center;">Ver detalle</button>
        </div>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => openDetail(p.id));
    grid.appendChild(card);
  });
}

async function openDetail(id) {
  try {
    const p = await API.get(`/api/products/${id}`);
    document.getElementById('detailName').textContent = p.name;
    document.getElementById('detailPrice').textContent = formatPrice(p.price);
    document.getElementById('detailFeatures').textContent = p.features || 'Sin descripción.';

    const mainImg = document.getElementById('detailMainImg');
    const thumbs = document.getElementById('detailThumbs');
    thumbs.innerHTML = '';

    if (p.images && p.images.length) {
      const primary = primaryImage(p);
      mainImg.src = imageUrl(primary.filename);
      mainImg.classList.remove('hidden');

      p.images.forEach((img) => {
        const t = document.createElement('img');
        t.className = 'thumb' + (img.id === primary.id ? ' active' : '');
        t.src = imageUrl(img.filename);
        t.alt = p.name;
        t.addEventListener('click', () => {
          mainImg.src = imageUrl(img.filename);
          thumbs.querySelectorAll('.thumb').forEach((x) => x.classList.remove('active'));
          t.classList.add('active');
        });
        thumbs.appendChild(t);
      });
    } else {
      mainImg.removeAttribute('src');
    }

    detailModal.classList.add('open');
  } catch (err) {
    toast(err.message, 'error');
  }
}

// Cerrar modal
detailModal.addEventListener('click', (e) => {
  if (e.target === detailModal || e.target.hasAttribute('data-close-detail')) {
    detailModal.classList.remove('open');
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') detailModal.classList.remove('open');
});

// Búsqueda con debounce
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadProducts(searchInput.value.trim()), 300);
});

// Ocultar enlace admin si no hay sesión (cosmético)
(async function () {
  try {
    const { user } = await API.get('/api/auth/me');
    const link = document.getElementById('adminLink');
    if (link) link.textContent = user && user.role === 'admin' ? 'Panel admin' : 'Administración';
  } catch (_e) {}
})();

loadProducts();
