/* ════════════════════════════════════════
   Father's Day Tribute — script.js
   ════════════════════════════════════════ */

const STORAGE_KEY = 'fathersday_photos';

const SUPABASE_URL = "https://zoolqvhdxbtufriigeux.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpvb2xxdmhkeGJ0dWZyaWlnZXV4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE3NjM1MTIsImV4cCI6MjA5NzMzOTUxMn0.n5h2ttvRPSobf_FoLch_UvJTxKe9a2mF4ecSWXPeuAc";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

/* ── Page Router ── */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  const target = document.getElementById('page-' + id);
  if (target) {
    target.classList.add('active');
    window.scrollTo(0, 0);
  }

  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
  const navLink = document.getElementById('nav-' + id);
  if (navLink) navLink.classList.add('active');

  if (id === 'letter')   initFadeIns();
  if (id === 'timeline') initTimeline();
}

window.showPage = showPage;

/* ── Floating Hearts (Hero) ── */
const emojis = ['❤️', '🧡', '💛', '🤍', '✨', '⭐', '💖', '🫶'];

function initHearts() {
  const container = document.getElementById('heartsContainer');
  if (!container) return;
  container.innerHTML = '';
  for (let i = 0; i < 20; i++) {
    const h = document.createElement('div');
    h.className = 'heart';
    h.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    h.style.left              = Math.random() * 100 + '%';
    h.style.animationDelay    = (Math.random() * 9) + 's';
    h.style.animationDuration = (6 + Math.random() * 6) + 's';
    container.appendChild(h);
  }
}

/* ── Storage Helpers ── */
async function loadPhotos() {
  const { data, error } = await supabaseClient.storage
    .from('memories')
    .list('', {
      sortBy: { column: 'created_at', order: 'asc' }
    });

  if (error) {
    console.error(error);
    return {};
  }

  const photos = {};

  data.forEach((file, index) => {
    const { data: publicData } = supabaseClient.storage
      .from('memories')
      .getPublicUrl(file.name);

    photos[index] = publicData.publicUrl;
  });

  return photos;
}

async function savePhoto(index, file) {
  const fileName = `${Date.now()}-${index}-${file.name}`;

  const { error } = await supabaseClient.storage
    .from('memories')
    .upload(fileName, file);

  if (error) {
    console.error(error);
    alert('Upload failed');
    return null;
  }

  const { data } = supabaseClient.storage
    .from('memories')
    .getPublicUrl(fileName);

  return data.publicUrl;
}

async function clearPhoto(index) {
  const saved = await loadPhotos();
  const imageUrl = saved[index];

  if (!imageUrl) return;

  const fileName = imageUrl.split('/').pop();

  const { error } = await supabaseClient.storage
    .from('memories')
    .remove([fileName]);

  if (error) {
    console.error(error);
  }
}

/* ── Photo Grid ── */
const photoCaptions = [
  'Safe Place',
  'Family MJ',
  'Pure happiness',
  'Smiles that stay forever',
  'Just us together',
  'Always smiling'
];

function makeFileInput(index, slot) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.style.cssText =
    'position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%;z-index:5;';

  input.addEventListener('change', async function () {
    const file = this.files[0];
    if (!file) return;

    const imageUrl = await savePhoto(index, file);

    if (imageUrl) {
      buildSlot(slot, index, imageUrl);
    }
  });

  return input;
}

// Compress a base64 image data URL to a max dimension and quality, then callback with new dataURL
function compressImage(dataUrl, maxDim, quality, cb) {
  const img = new Image();
  img.onload = function () {
    let { width, height } = img;
    if (width > height && width > maxDim) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else if (height > width && height > maxDim) {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    } else if (width > maxDim) {
      width = height = maxDim;
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, width, height);
    // convert to JPEG to reduce size; fallback to original if something goes wrong
    try {
      const compressed = canvas.toDataURL('image/jpeg', quality);
      cb(compressed);
    } catch (err) {
      console.warn('compressImage failed, using original', err);
      cb(dataUrl);
    }
  };
  img.onerror = function (e) { console.error('Image load error', e); cb(dataUrl); };
  img.src = dataUrl;
}

function buildSlot(slot, index, base64) {
  slot.innerHTML = '';

  const img = document.createElement('img');
  img.src = base64;
  img.alt = 'Memory photo';
  slot.appendChild(img);

  // Remove button
  const removeBtn = document.createElement('button');
  removeBtn.textContent = '✕';
  removeBtn.title = 'Remove photo';
  removeBtn.style.cssText = [
    'position:absolute', 'top:8px', 'right:8px',
    'background:rgba(0,0,0,0.55)', 'color:#fff',
    'border:none', 'border-radius:50%',
    'width:26px', 'height:26px',
    'font-size:13px', 'cursor:pointer',
    'display:flex', 'align-items:center', 'justify-content:center',
    'z-index:10', 'line-height:1'
  ].join(';');
  removeBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    clearPhoto(index);
    buildEmpty(slot, index);
  });
  slot.appendChild(removeBtn);

  slot.appendChild(makeFileInput(index, slot));
}

function buildEmpty(slot, index) {
  slot.innerHTML = '';
  const icon = document.createElement('div');
  icon.className = 'slot-icon';
  icon.textContent = '📷';
  const text = document.createElement('div');
  text.className = 'slot-text';
  text.textContent = 'Add photo';
  slot.appendChild(icon);
  slot.appendChild(text);
  slot.appendChild(makeFileInput(index, slot));
}

async function initPhotoGrid() {
  const grid = document.getElementById('photoGrid');
  if (!grid || grid.children.length > 0) return;

  const saved = await loadPhotos();

  for (let i = 0; i < 6; i++) {
    const wrapper = document.createElement('div');

    const slot = document.createElement('div');
    slot.className = 'photo-slot';

    if (saved[i]) {
      buildSlot(slot, i, saved[i]);
    } else {
      buildEmpty(slot, i);
    }

    const cap = document.createElement('p');
    cap.className = 'photo-caption';
    cap.contentEditable = 'true';
    cap.textContent = photoCaptions[i];

    wrapper.appendChild(slot);
    wrapper.appendChild(cap);
    grid.appendChild(wrapper);
  }
}

/* ── Timeline ── */

// ✏️ EDIT: Customize milestones — add, remove, or change year/text
const milestones = [
  { year: '1974', text: 'Born — a legend enters the world 🌟' },
  { year: '1996', text: 'Started his career with determination 💼' },
  { year: '2001', text: 'Got married — the best day for the family 💍' },
  { year: '2005', text: 'Became a father — his greatest role 👨‍👧' },
  { year: '2005', text: 'Built our home with love and hard work 🏠' },
  { year: '2008', text: 'Became Papa— Became POPSY 👨‍👧' },
  { year: 'Life Long!', text: 'Still our strongest pillar — always and forever 🌳' },
];

function initTimeline() {
  const container = document.getElementById('timeline');
  if (!container || container.children.length > 0) return;

  milestones.forEach(m => {
    const item = document.createElement('div');
    item.className = 'tl-item';

    const content = document.createElement('div');
    content.className = 'tl-content';
    content.innerHTML = `<div class="tl-year">${m.year}</div><div class="tl-text">${m.text}</div>`;

    const dot = document.createElement('div');
    dot.className = 'tl-dot';

    const spacer = document.createElement('div');
    spacer.className = 'tl-spacer';

    item.appendChild(content);
    item.appendChild(dot);
    item.appendChild(spacer);
    container.appendChild(item);
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });

  container.querySelectorAll('.tl-item').forEach(el => observer.observe(el));
}

/* ── Fade-ins (letter page) ── */
function initFadeIns() {
  setTimeout(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
  }, 80);
}

/* ── Confetti ── */
function launchConfetti() {
  const colors = [
    '#e65100', '#ff8f00', '#ffcc02',
    '#bf360c', '#fff8f0', '#f06292',
    '#aed581', '#ffffff', '#ffd180'
  ];

  for (let i = 0; i < 100; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left       = Math.random() * 100 + 'vw';
    piece.style.top        = '-10px';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.width      = (7 + Math.random() * 9) + 'px';
    piece.style.height     = (7 + Math.random() * 9) + 'px';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    piece.style.setProperty('--dx', (Math.random() * 260 - 130) + 'px');
    piece.style.animationDelay    = (Math.random() * 1.2) + 's';
    piece.style.animationDuration = (2.5 + Math.random() * 2) + 's';
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 5000);
  }
}

window.launchConfetti = launchConfetti;

/* ── Init on load ── */
document.addEventListener('DOMContentLoaded', () => {
  initHearts();
  initPhotoGrid();
});