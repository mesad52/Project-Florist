const darkModeBtn = document.getElementById('dark-mode-toggle');

if (localStorage.getItem('theme') === 'dark') {
  document.body.classList.add('dark-mode');
  if (darkModeBtn) darkModeBtn.textContent = '☀️';
}

if (darkModeBtn) {
  darkModeBtn.addEventListener('click', () => {
    document.body.classList.toggle('dark-mode');
    
    if (document.body.classList.contains('dark-mode')) {
      localStorage.setItem('theme', 'dark');
      darkModeBtn.textContent = '☀️';
    } else {
      localStorage.setItem('theme', 'light');
      darkModeBtn.textContent = '🌙';
    }
  });
}

const params = new URLSearchParams(window.location.search);
const flowerName = params.get('name');
const flowerPriceStr = params.get('price');
const flowerImg = params.get('img');

const buyNameEl = document.getElementById('buy-name');
const buyPriceEl = document.getElementById('buy-price');
const buyImgEl = document.getElementById('buy-img');

let unitPrice = 1900;

if (flowerName && buyNameEl) {
  buyNameEl.textContent = flowerName;
}

if (flowerImg && buyImgEl) {
  buyImgEl.src = flowerImg;
}

if (flowerPriceStr && buyPriceEl) {
  buyPriceEl.textContent = flowerPriceStr;
  const parsed = parseFloat(flowerPriceStr.replace(',', '.'));
  if (!isNaN(parsed)) {
    unitPrice = parsed;
  }
}

const qtyButtons = document.querySelectorAll('.qty-btn');
const qtyCountEl = document.querySelector('.qty-count');

if (qtyButtons.length === 2 && qtyCountEl && buyPriceEl) {
  const decreaseBtn = qtyButtons[0];
  const increaseBtn = qtyButtons[1];
  let quantity = 1;

  function updateTotal() {
    qtyCountEl.textContent = quantity;
    const total = (unitPrice * quantity).toFixed(2).replace('.', ',');
    buyPriceEl.textContent = `${total} TL`;
  }

  increaseBtn.addEventListener('click', () => {
    quantity++;
    updateTotal();
  });

  decreaseBtn.addEventListener('click', () => {
    if (quantity > 1) {
      quantity--;
      updateTotal();
    }
  });
}

const flowersGrid = document.getElementById('flowers');
const careTableBody = document.getElementById('care-table-body');
const flowerForm = document.getElementById('flower-form');
const formMessage = document.getElementById('form-message');
const saveBtn = document.getElementById('save-btn');
const cancelEditBtn = document.getElementById('cancel-edit-btn');

const fields = {
  id: document.getElementById('flower-id'),
  name: document.getElementById('flower-name'),
  price: document.getElementById('flower-price'),
  image: document.getElementById('flower-image'),
  vaseLife: document.getElementById('flower-vase-life'),
  wateringFrequency: document.getElementById('flower-watering'),
  idealPlacement: document.getElementById('flower-placement'),
  stockQty: document.getElementById('flower-stock')
};

function showMessage(text, isError = false) {
  if (!formMessage) return;
  formMessage.textContent = text;
  formMessage.style.color = isError ? '#c0392b' : '#2e6f40';
}

function resetForm() {
  flowerForm.reset();
  fields.id.value = '';
  saveBtn.textContent = 'Add Bouquet';
  cancelEditBtn.style.display = 'none';
}

function getDetailPage(name) {
  const lower = name.toLowerCase();
  if (lower.includes('white rose')) return 'white.html';
  if (lower.includes('red rose')) return 'red.html';
  if (lower.includes('tulip')) return 'tulip.html';
  if (lower.includes('chamomile')) return 'chamomile.html';
  if (lower.includes('lavender')) return 'lavender.html';
  return null;
}

async function loadFlowers() {
  if (!flowersGrid || !careTableBody) return;
  try {
    const res = await fetch('/api/flowers');
    if (!res.ok) throw new Error('Failed to load flowers.');
    const flowers = await res.json();

    flowersGrid.innerHTML = '';
    careTableBody.innerHTML = '';

    flowers.forEach(flower => {
      const detailPage = getDetailPage(flower.name);
      const buyUrl = `buy_screen.html?name=${encodeURIComponent(flower.name)}&price=${encodeURIComponent(flower.price + ',00 TL')}&img=${encodeURIComponent(flower.image || 'images/whiterose.webp')}`;

      const card = document.createElement('div');
      card.className = 'product-card';
      const imgTag = `<img src="${flower.image || 'images/whiterose.webp'}" alt="${flower.name}">`;
      card.innerHTML = `
        ${detailPage ? `<a href="${detailPage}">${imgTag}</a>` : imgTag}
        <h3>${flower.name}</h3>
        <p class="price">${flower.price}₺</p>
        <a href="${buyUrl}"><button type="button">Buy Now</button></a>
      `;
      flowersGrid.appendChild(card);

      const row = document.createElement('tr');
      row.innerHTML = `
        <td><strong>${flower.name}</strong></td>
        <td>${flower.vaseLife}</td>
        <td>${flower.wateringFrequency}</td>
        <td>${flower.idealPlacement}</td>
        <td>${flower.stockQty ?? 0}</td>
        <td>
          <button type="button" class="edit-btn">Edit</button>
          <button type="button" class="delete-btn">Delete</button>
        </td>
      `;

      row.querySelector('.edit-btn').addEventListener('click', () => {
        fields.id.value = flower._id;
        fields.name.value = flower.name;
        fields.price.value = flower.price;
        fields.image.value = flower.image || 'images/whiterose.webp';
        fields.vaseLife.value = flower.vaseLife;
        fields.wateringFrequency.value = flower.wateringFrequency;
        fields.idealPlacement.value = flower.idealPlacement;
        fields.stockQty.value = flower.stockQty ?? 0;
        saveBtn.textContent = 'Update Bouquet';
        cancelEditBtn.style.display = 'inline-block';
        showMessage(`Editing "${flower.name}"...`);
        flowerForm.scrollIntoView({ behavior: 'smooth' });
      });

      row.querySelector('.delete-btn').addEventListener('click', async () => {
        if (!confirm(`Delete "${flower.name}"?`)) return;
        try {
          const delRes = await fetch(`/api/flowers/${flower._id}`, { method: 'DELETE' });
          const data = await delRes.json();
          if (!delRes.ok) throw new Error(data.error || 'Delete failed.');
          showMessage(`Deleted "${flower.name}".`);
          loadFlowers();
        } catch (err) {
          showMessage(err.message, true);
        }
      });

      careTableBody.appendChild(row);
    });
  } catch (err) {
    showMessage(err.message, true);
  }
}

if (flowerForm) {
  flowerForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
      name: fields.name.value.trim(),
      price: Number(fields.price.value),
      image: fields.image.value.trim() || 'images/whiterose.webp',
      vaseLife: fields.vaseLife.value.trim(),
      wateringFrequency: fields.wateringFrequency.value.trim(),
      idealPlacement: fields.idealPlacement.value.trim(),
      stockQty: Number(fields.stockQty.value)
    };

    if (payload.name.length < 2 || payload.price <= 0) {
      showMessage('Please enter a valid bouquet name and positive price.', true);
      return;
    }

    const id = fields.id.value;
    const url = id ? `/api/flowers/${id}` : '/api/flowers';
    const method = id ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.errors ? data.errors.join(' ') : (data.error || 'Request failed.');
        throw new Error(msg);
      }
      showMessage(id ? 'Bouquet updated!' : 'Bouquet added!');
      resetForm();
      loadFlowers();
    } catch (err) {
      showMessage(err.message, true);
    }
  });
}

if (cancelEditBtn) {
  cancelEditBtn.addEventListener('click', () => {
    resetForm();
    showMessage('Edit cancelled.');
  });
}

loadFlowers();

// --- + CREATE NEW BOUQUET BUTTON ---
const createNewBtn = document.getElementById('create-new-btn');
if (createNewBtn && flowerForm) {
  createNewBtn.addEventListener('click', () => {
    resetForm();
    showMessage('Fill out the form below to create a new bouquet.');
    flowerForm.scrollIntoView({ behavior: 'smooth' });
    fields.name.focus();
  });
}

// --- CHECKOUT / ORDERS FORM (buy_screen.html) ---
const confirmOrderBtn = document.querySelector('.order-confirm-btn');
const invoiceForm = document.querySelector('.invoice-form');

if (confirmOrderBtn && invoiceForm) {
  confirmOrderBtn.addEventListener('click', async () => {
    const customerName = document.getElementById('full-name').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const email = document.getElementById('email').value.trim();
    const bouquetName = document.getElementById('buy-name').textContent.trim();
    const quantity = Number(document.querySelector('.qty-count').textContent) || 1;
    const totalPrice = parseFloat(document.getElementById('buy-price').textContent.replace(',', '.')) || 0;

    if (!customerName || !phone || !email) {
      alert('Please fill in your name, phone number, and email.');
      return;
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerName, phone, email, bouquetName, quantity, totalPrice })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Order failed.');

      alert(`Order confirmed for ${customerName}! Saved to database.`);
      invoiceForm.reset();
    } catch (err) {
      alert(err.message);
    }
  });
}

// --- CONTACT FORM (contact_us.html) ---
const contactForm = document.querySelector('.contact-form');

if (contactForm) {
  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('contact-name').value.trim();
    const email = document.getElementById('contact-email').value.trim();
    const subject = document.getElementById('contact-subject').value.trim();
    const message = document.getElementById('contact-msg').value.trim();

    if (!name || !email || !message) {
      alert('Please fill in your name, email, and message.');
      return;
    }

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send message.');

      alert(`Thanks ${name}! Your message has been saved.`);
      contactForm.reset();
    } catch (err) {
      alert(err.message);
    }
  });
}

const ordersTableBody = document.getElementById('orders-table-body');

async function loadOrders() {
  if (!ordersTableBody) return;
  try {
    const res = await fetch('/api/orders');
    if (!res.ok) throw new Error('Failed to load orders.');
    const orders = await res.json();

    ordersTableBody.innerHTML = '';
    if (orders.length === 0) {
      ordersTableBody.innerHTML = '<tr><td colspan="5">No orders yet. Place one from the catalog!</td></tr>';
      return;
    }

    orders.forEach(order => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><strong>${order.customerName}</strong></td>
        <td>${order.bouquetName}</td>
        <td>${order.quantity}</td>
        <td>${order.totalPrice}₺</td>
        <td>${order.status || 'Pending'}</td>
      `;
      ordersTableBody.appendChild(row);
    });
  } catch (err) {
    ordersTableBody.innerHTML = '<tr><td colspan="5">Could not load orders.</td></tr>';
  }
}

loadOrders();

const reviewForm = document.getElementById('review-form');
const reviewsTableBody = document.getElementById('reviews-table-body');
const reviewMessage = document.getElementById('review-message');

async function loadReviews() {
  if (!reviewsTableBody) return;
  try {
    const res = await fetch('/api/reviews');
    if (!res.ok) throw new Error('Failed to load reviews.');
    const reviews = await res.json();

    reviewsTableBody.innerHTML = '';
    if (reviews.length === 0) {
      reviewsTableBody.innerHTML = '<tr><td colspan="4">No reviews yet. Be the first to leave one!</td></tr>';
      return;
    }

    reviews.forEach(review => {
      const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
      const row = document.createElement('tr');
      row.innerHTML = `
        <td><strong>${review.reviewerName}</strong></td>
        <td>${review.bouquetName}</td>
        <td>${stars}</td>
        <td>${review.comment}</td>
      `;
      reviewsTableBody.appendChild(row);
    });
  } catch (err) {
    reviewsTableBody.innerHTML = '<tr><td colspan="4">Could not load reviews.</td></tr>';
  }
}

if (reviewForm) {
  reviewForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const payload = {
      reviewerName: document.getElementById('reviewer-name').value.trim(),
      bouquetName: document.getElementById('review-bouquet').value.trim(),
      rating: Number(document.getElementById('review-rating').value),
      comment: document.getElementById('review-comment').value.trim()
    };

    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit review.');

      if (reviewMessage) {
        reviewMessage.textContent = 'Thank you for your review!';
        reviewMessage.style.color = '#2e6f40';
      }
      reviewForm.reset();
      loadReviews();
    } catch (err) {
      if (reviewMessage) {
        reviewMessage.textContent = err.message;
        reviewMessage.style.color = '#c0392b';
      }
    }
  });
}

loadReviews();