// Panel de administración

// ---- Verificar sesión ----
let currentUser = null;
(async function init() {
  try {
    const { user } = await API.get('/api/auth/me');
    if (!user || user.role !== 'admin') {
      window.location.href = '/login';
      return;
    }
    currentUser = user;
    document.getElementById('welcomeUser').textContent = `Hola, ${user.username}`;
    loadProducts();
  } catch (_e) {
    window.location.href = '/login';
  }
})();

// ---- Elementos ----
const grid = document.getElementById('grid');
const emptyState = document.getElementById('emptyState');
const searchInput = document.getElementById('searchInput');

const productModal = document.getElementById('productModal');
const productForm = document.getElementById('productForm');
const modalTitle = document.getElementById('modalTitle');
const productError = document.getElementById('productError');
const imgPreviewGrid = document.getElementById('imgPreviewGrid');

const fileInput = document.getElementById('fileInput');
const cameraBox = document.getElementById('cameraBox');
const cameraVideo = document.getElementById('cameraVideo');
const cameraCanvas = document.getElementById('cameraCanvas');

// Estado del modal de producto
let editingId = null;
let existingImages = []; // imágenes ya guardadas en el servidor (modo edición)
let pendingImages = [];  // nuevas imágenes { file, url, isPrimary }
let cameraStream = null;

// ---------- Listado ----------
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
        ${count > 0 ? `<span class="badge-count">${count} foto${count > 1 ? 's' : ''}</span>` : ''}
      </div>
      <div class="card-body">
        <h3>${escapeHtml(p.name)}</h3>
        <p class="card-features">${escapeHtml(p.features || 'Sin descripción.')}</p>
        <div class="card-price">${formatPrice(p.price)}</div>
        <div class="card-actions">
          <button class="btn small edit-btn" style="flex:1; justify-content:center;">Editar</button>
          <button class="btn small danger del-btn">Eliminar</button>
        </div>
      </div>
    `;
    card.querySelector('.edit-btn').addEventListener('click', () => openProductModal(p.id));
    card.querySelector('.del-btn').addEventListener('click', () => deleteProduct(p));
    grid.appendChild(card);
  });
}

// ---------- Abrir modal ----------
function resetModalState() {
  editingId = null;
  existingImages = [];
  pendingImages.forEach((p) => URL.revokeObjectURL(p.url));
  pendingImages = [];
  productForm.reset();
  document.getElementById('productId').value = '';
  productError.textContent = '';
  stopCamera();
  renderImagePreviews();
}

async function openProductModal(id = null) {
  resetModalState();
  if (id) {
    try {
      const p = await API.get(`/api/products/${id}`);
      editingId = p.id;
      modalTitle.textContent = 'Editar producto';
      document.getElementById('productId').value = p.id;
      document.getElementById('name').value = p.name;
      document.getElementById('features').value = p.features || '';
      document.getElementById('price').value = p.price;
      existingImages = p.images || [];
      renderImagePreviews();
    } catch (err) {
      toast(err.message, 'error');
      return;
    }
  } else {
    modalTitle.textContent = 'Nuevo producto';
  }
  productModal.classList.add('open');
}

function closeProductModal() {
  productModal.classList.remove('open');
  resetModalState();
}

document.getElementById('newProductBtn').addEventListener('click', () => openProductModal());
productModal.addEventListener('click', (e) => {
  if (e.target === productModal || e.target.hasAttribute('data-close-product')) {
    closeProductModal();
  }
});

// ---------- Previsualización de imágenes ----------
function renderImagePreviews() {
  imgPreviewGrid.innerHTML = '';

  // Imágenes existentes (servidor)
  existingImages.forEach((img) => {
    const div = document.createElement('div');
    div.className = 'img-preview' + (img.is_primary ? ' primary' : '');
    div.innerHTML = `
      <img src="${imageUrl(img.filename)}" alt="imagen" />
      ${img.is_primary ? '<span class="primary-tag">PRINCIPAL</span>' : ''}
      <div class="img-tools">
        ${img.is_primary ? '' : '<button type="button" data-action="primary">Hacer principal</button>'}
        <button type="button" data-action="delete">Eliminar</button>
      </div>
    `;
    div.querySelector('[data-action="delete"]').addEventListener('click', () => deleteExistingImage(img));
    const pBtn = div.querySelector('[data-action="primary"]');
    if (pBtn) pBtn.addEventListener('click', () => setExistingPrimary(img));
    imgPreviewGrid.appendChild(div);
  });

  // Imágenes pendientes (nuevas, aún no guardadas)
  pendingImages.forEach((img, index) => {
    const div = document.createElement('div');
    const showPrimaryTag = !editingId && img.isPrimary;
    div.className = 'img-preview' + (showPrimaryTag ? ' primary' : '');
    div.innerHTML = `
      <img src="${img.url}" alt="nueva imagen" />
      ${showPrimaryTag ? '<span class="primary-tag">PRINCIPAL</span>' : ''}
      <div class="img-tools">
        ${(!editingId && !img.isPrimary) ? '<button type="button" data-action="setprimary">Hacer principal</button>' : ''}
        <button type="button" data-action="remove">Quitar</button>
      </div>
    `;
    div.querySelector('[data-action="remove"]').addEventListener('click', () => {
      URL.revokeObjectURL(img.url);
      pendingImages.splice(index, 1);
      renderImagePreviews();
    });
    const sp = div.querySelector('[data-action="setprimary"]');
    if (sp) sp.addEventListener('click', () => {
      pendingImages.forEach((x) => (x.isPrimary = false));
      img.isPrimary = true;
      renderImagePreviews();
    });
    imgPreviewGrid.appendChild(div);
  });

  if (!existingImages.length && !pendingImages.length) {
    imgPreviewGrid.innerHTML = '<p class="muted" style="grid-column:1/-1; font-size:0.85rem;">No hay imágenes todavía.</p>';
  }
}

function addPendingFile(file) {
  const url = URL.createObjectURL(file);
  // La primera imagen de un producto nuevo es principal por defecto
  const isFirst = !editingId && existingImages.length === 0 && pendingImages.length === 0;
  pendingImages.push({ file, url, isPrimary: isFirst });
  renderImagePreviews();
}

// ---- Subir desde almacenamiento ----
document.getElementById('uploadBtn').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  Array.from(fileInput.files).forEach(addPendingFile);
  fileInput.value = '';
});

// ---- Cámara ----
document.getElementById('cameraBtn').addEventListener('click', async () => {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    cameraVideo.srcObject = cameraStream;
    cameraBox.classList.remove('hidden');
  } catch (_err) {
    toast('No se pudo acceder a la cámara. Revisa los permisos del navegador.', 'error');
  }
});

document.getElementById('captureBtn').addEventListener('click', () => {
  if (!cameraStream) return;
  const w = cameraVideo.videoWidth;
  const h = cameraVideo.videoHeight;
  cameraCanvas.width = w;
  cameraCanvas.height = h;
  cameraCanvas.getContext('2d').drawImage(cameraVideo, 0, 0, w, h);
  cameraCanvas.toBlob((blob) => {
    if (!blob) return;
    const file = new File([blob], `captura-${Date.now()}.jpg`, { type: 'image/jpeg' });
    addPendingFile(file);
    toast('Foto capturada.', 'ok');
  }, 'image/jpeg', 0.92);
});

document.getElementById('closeCameraBtn').addEventListener('click', stopCamera);

function stopCamera() {
  if (cameraStream) {
    cameraStream.getTracks().forEach((t) => t.stop());
    cameraStream = null;
  }
  cameraBox.classList.add('hidden');
}

// ---- Gestión de imágenes existentes (servidor) ----
async function setExistingPrimary(img) {
  try {
    const updated = await API.put(`/api/products/${editingId}/images/${img.id}/primary`);
    existingImages = updated.images;
    renderImagePreviews();
    toast('Imagen principal actualizada.', 'ok');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteExistingImage(img) {
  if (!confirm('¿Eliminar esta imagen?')) return;
  try {
    await API.del(`/api/products/${editingId}/images/${img.id}`);
    const p = await API.get(`/api/products/${editingId}`);
    existingImages = p.images || [];
    renderImagePreviews();
    toast('Imagen eliminada.', 'ok');
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ---------- Guardar producto ----------
document.getElementById('saveProductBtn').addEventListener('click', saveProduct);

async function saveProduct() {
  productError.textContent = '';
  const name = document.getElementById('name').value.trim();
  const features = document.getElementById('features').value.trim();
  const price = document.getElementById('price').value || '0';

  if (!name) {
    productError.textContent = 'El nombre es obligatorio.';
    return;
  }

  const fd = new FormData();
  fd.append('name', name);
  fd.append('features', features);
  fd.append('price', price);

  pendingImages.forEach((img) => fd.append('images', img.file));

  // Índice de la imagen principal (solo relevante al crear)
  if (!editingId) {
    const primaryIndex = pendingImages.findIndex((img) => img.isPrimary);
    fd.append('primaryIndex', primaryIndex >= 0 ? primaryIndex : 0);
  }

  const btn = document.getElementById('saveProductBtn');
  btn.disabled = true;
  try {
    if (editingId) {
      await API.putForm(`/api/products/${editingId}`, fd);
      toast('Producto actualizado.', 'ok');
    } else {
      await API.postForm('/api/products', fd);
      toast('Producto creado.', 'ok');
    }
    closeProductModal();
    loadProducts(searchInput.value.trim());
  } catch (err) {
    productError.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

// ---------- Eliminar producto ----------
async function deleteProduct(p) {
  if (!confirm(`¿Eliminar "${p.name}"? Esta acción no se puede deshacer.`)) return;
  try {
    await API.del(`/api/products/${p.id}`);
    toast('Producto eliminado.', 'ok');
    loadProducts(searchInput.value.trim());
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ---------- Búsqueda ----------
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadProducts(searchInput.value.trim()), 300);
});

// ---------- Salir ----------
document.getElementById('logoutBtn').addEventListener('click', async () => {
  try { await API.post('/api/auth/logout', {}); } catch (_e) {}
  window.location.href = '/';
});

// ---------- Cambiar contraseña ----------
const passModal = document.getElementById('passModal');
const passError = document.getElementById('passError');

document.getElementById('changePassBtn').addEventListener('click', () => {
  passError.textContent = '';
  document.getElementById('currentPassword').value = '';
  document.getElementById('newPassword').value = '';
  passModal.classList.add('open');
});

passModal.addEventListener('click', (e) => {
  if (e.target === passModal || e.target.hasAttribute('data-close-pass')) {
    passModal.classList.remove('open');
  }
});

document.getElementById('savePassBtn').addEventListener('click', async () => {
  passError.textContent = '';
  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  try {
    await API.post('/api/auth/change-password', { currentPassword, newPassword });
    passModal.classList.remove('open');
    toast('Contraseña actualizada.', 'ok');
  } catch (err) {
    passError.textContent = err.message;
  }
});

// Cerrar modales con Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (productModal.classList.contains('open')) closeProductModal();
    passModal.classList.remove('open');
  }
});
