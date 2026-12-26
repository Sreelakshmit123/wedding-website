/**
 * Wedding Admin Panel & RSVP + Special Moments Gallery Store
 * --------------------------------------------------------------------------
 * Allows the couple to:
 *  - Upload Wedding Eve, Dakshina & Special Moments photos (compressed automatically)
 *  - Delete or manage photos (updates the public #moments gallery immediately)
 *  - View, total, and copy guest RSVP responses
 *
 * Default PIN: "2027"  (change ADMIN_PIN below anytime!)
 * Primary WhatsApp number for optional RSVP forwarding: change RSVP_WHATSAPP_NUMBER below.
 */

const ADMIN_PIN = '2027';
const RSVP_WHATSAPP_NUMBER = '919876543210'; // Bride's family WhatsApp number (digits only)
const STORAGE_PHOTOS_KEY = 'sr_wedding_moments_photos_v1';
const STORAGE_RSVPS_KEY = 'sr_wedding_rsvps_v1';

// Read & write helpers
const readJSON = (key, fallback = []) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

// Lightweight client-side image compression so phone photos fit smoothly
function compressImage(file, maxWidth = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function escapeHTML(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function initWeddingExtras({ showToast }) {
  // Public Gallery DOM
  const galleryGrid = document.getElementById('gallery-grid');
  const defaultGalleryHTML = galleryGrid ? galleryGrid.innerHTML : '';

  // RSVP DOM
  const rsvpForm = document.getElementById('rsvp-form');
  const rsvpSuccess = document.getElementById('rsvp-success');
  const rsvpSuccessText = document.getElementById('rsvp-success-text');
  const rsvpWhatsappLink = document.getElementById('rsvp-whatsapp-link');
  const rsvpAgainBtn = document.getElementById('rsvp-again-btn');

  // Admin DOM
  const openAdminBtn = document.getElementById('open-admin-btn');
  const adminModal = document.getElementById('admin-modal');
  const adminBackdrop = document.getElementById('admin-backdrop');
  const adminCloseBtn = document.getElementById('admin-close-btn');
  const pinScreen = document.getElementById('admin-pin-screen');
  const pinForm = document.getElementById('admin-pin-form');
  const pinInput = document.getElementById('admin-pin-input');
  const pinError = document.getElementById('admin-pin-error');
  const dashboard = document.getElementById('admin-dashboard');
  const tabs = document.querySelectorAll('.admin-tab');
  const tabPhotos = document.getElementById('admin-tab-photos');
  const tabRsvps = document.getElementById('admin-tab-rsvps');

  const photoForm = document.getElementById('admin-photo-form');
  const photoInput = document.getElementById('admin-photo-input');
  const photoTagInput = document.getElementById('admin-photo-tag');
  const photoCaptionInput = document.getElementById('admin-photo-caption');
  const photoListEl = document.getElementById('admin-photo-list');
  const photoCountEl = document.getElementById('admin-photo-count');

  const rsvpListEl = document.getElementById('admin-rsvp-list');
  const rsvpCountEl = document.getElementById('admin-rsvp-count');
  const statResponsesEl = document.getElementById('stat-responses');
  const statGuestsEl = document.getElementById('stat-guests');
  const copyRsvpsBtn = document.getElementById('admin-copy-rsvps');

  let unlocked = false;

  // ========================================================================
  // 1. Render Public Special Moments Gallery
  // ========================================================================
  function renderPublicGallery() {
    if (!galleryGrid) return;
    const photos = readJSON(STORAGE_PHOTOS_KEY, []);

    if (!photos.length) {
      galleryGrid.innerHTML = defaultGalleryHTML;
      return;
    }

    galleryGrid.innerHTML = photos
      .map(
        (photo) => `
        <figure class="gallery-card">
          <div class="gallery-img-wrap">
            <img src="${photo.dataUrl}" alt="${escapeHTML(photo.caption || photo.tag)}" loading="lazy" />
            <span class="gallery-tag">${escapeHTML(photo.tag || 'Special Moment')}</span>
          </div>
          ${
            photo.caption
              ? `<figcaption class="gallery-caption"><p class="gallery-text">${escapeHTML(photo.caption)}</p></figcaption>`
              : ''
          }
        </figure>
      `
      )
      .join('');
  }

  // ========================================================================
  // 2. Render Admin Photo List
  // ========================================================================
  function renderAdminPhotos() {
    const photos = readJSON(STORAGE_PHOTOS_KEY, []);
    if (photoCountEl) photoCountEl.textContent = String(photos.length);
    if (!photoListEl) return;

    if (!photos.length) {
      photoListEl.innerHTML = `<p class="admin-empty">No uploaded photos yet. Choose photos above to add them to the invitation!</p>`;
      return;
    }

    photoListEl.innerHTML = photos
      .map(
        (p) => `
        <div class="admin-photo-item">
          <img src="${p.dataUrl}" alt="${escapeHTML(p.caption || p.tag)}" />
          <div class="admin-photo-meta">
            <span class="admin-photo-tag">${escapeHTML(p.tag)}</span>
            <span class="admin-photo-cap">${escapeHTML(p.caption || 'No caption')}</span>
          </div>
          <button type="button" class="admin-delete-btn" data-id="${p.id}" aria-label="Delete photo">Delete</button>
        </div>
      `
      )
      .join('');

    photoListEl.querySelectorAll('.admin-delete-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const updated = readJSON(STORAGE_PHOTOS_KEY, []).filter((x) => x.id !== id);
        writeJSON(STORAGE_PHOTOS_KEY, updated);
        renderAdminPhotos();
        renderPublicGallery();
        showToast('Photo removed');
      });
    });
  }

  // ========================================================================
  // 3. Render Admin RSVPs
  // ========================================================================
  function renderAdminRsvps() {
    const rsvps = readJSON(STORAGE_RSVPS_KEY, []);
    if (rsvpCountEl) rsvpCountEl.textContent = String(rsvps.length);
    if (statResponsesEl) statResponsesEl.textContent = String(rsvps.length);

    const attendingGuests = rsvps
      .filter((r) => !String(r.attending).toLowerCase().includes('blessings'))
      .reduce((sum, r) => sum + (parseInt(r.guests, 10) || 1), 0);
    if (statGuestsEl) statGuestsEl.textContent = String(attendingGuests);

    if (!rsvpListEl) return;
    if (!rsvps.length) {
      rsvpListEl.innerHTML = `<p class="admin-empty">No RSVP responses yet.</p>`;
      return;
    }

    rsvpListEl.innerHTML = rsvps
      .map(
        (r) => `
        <div class="admin-rsvp-item">
          <div class="admin-rsvp-top">
            <strong>${escapeHTML(r.name)}</strong>
            <span class="admin-rsvp-pill">${escapeHTML(r.guests)} ${Number(r.guests) === 1 ? 'Guest' : 'Guests'}</span>
          </div>
          <span class="admin-rsvp-status">${escapeHTML(r.attending)}</span>
          ${r.message ? `<p class="admin-rsvp-msg">&ldquo;${escapeHTML(r.message)}&rdquo;</p>` : ''}
        </div>
      `
      )
      .join('');
  }

  // ========================================================================
  // 4. RSVP Form Handling
  // ========================================================================
  if (rsvpForm) {
    rsvpForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = rsvpForm.name.value.trim();
      if (!name) {
        showToast('Please enter your name');
        rsvpForm.name.focus();
        return;
      }

      const entry = {
        id: String(Date.now()),
        name,
        guests: rsvpForm.guests.value,
        attending: rsvpForm.attending.value,
        message: rsvpForm.message.value.trim(),
        createdAt: new Date().toISOString(),
      };

      const list = readJSON(STORAGE_RSVPS_KEY, []);
      list.unshift(entry);
      writeJSON(STORAGE_RSVPS_KEY, list);

      if (rsvpSuccessText) {
        rsvpSuccessText.textContent = `Thank you, ${name}! Your RSVP (${entry.attending}, ${entry.guests} guest${entry.guests === '1' ? '' : 's'}) has been recorded.`;
      }

      if (rsvpWhatsappLink) {
        const waText = `RSVP for Sreelakshmi & Ramjith's Wedding%0AName: ${encodeURIComponent(name)}%0AGuests: ${encodeURIComponent(entry.guests)}%0AAttending: ${encodeURIComponent(entry.attending)}${entry.message ? `%0AMessage: ${encodeURIComponent(entry.message)}` : ''}`;
        rsvpWhatsappLink.href = `https://wa.me/${RSVP_WHATSAPP_NUMBER}?text=${waText}`;
      }

      rsvpForm.hidden = true;
      rsvpSuccess.hidden = false;
      renderAdminRsvps();
      showToast('RSVP received! Thank you.');
    });
  }

  if (rsvpAgainBtn) {
    rsvpAgainBtn.addEventListener('click', () => {
      rsvpForm.reset();
      rsvpForm.hidden = false;
      rsvpSuccess.hidden = true;
    });
  }

  // ========================================================================
  // 5. Admin Modal Open / Close / PIN / Tabs
  // ========================================================================
  const openModal = () => {
    if (!adminModal) return;
    adminModal.hidden = false;
    document.body.classList.add('modal-open');
    if (unlocked) {
      pinScreen.hidden = true;
      dashboard.hidden = false;
      renderAdminPhotos();
      renderAdminRsvps();
    } else {
      pinScreen.hidden = false;
      dashboard.hidden = true;
      pinError.hidden = true;
      if (pinInput) {
        pinInput.value = '';
        setTimeout(() => pinInput.focus(), 100);
      }
    }
  };

  const closeModal = () => {
    if (!adminModal) return;
    adminModal.hidden = true;
    document.body.classList.remove('modal-open');
  };

  if (openAdminBtn) openAdminBtn.addEventListener('click', openModal);
  if (adminCloseBtn) adminCloseBtn.addEventListener('click', closeModal);
  if (adminBackdrop) adminBackdrop.addEventListener('click', closeModal);

  if (pinForm) {
    pinForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (pinInput.value.trim() === ADMIN_PIN) {
        unlocked = true;
        pinError.hidden = true;
        pinScreen.hidden = true;
        dashboard.hidden = false;
        renderAdminPhotos();
        renderAdminRsvps();
      } else {
        pinError.hidden = false;
      }
    });
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      tabPhotos.hidden = target !== 'photos';
      tabRsvps.hidden = target !== 'rsvps';
    });
  });

  // Upload photos
  if (photoForm) {
    photoForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const files = Array.from(photoInput.files || []);
      if (!files.length) {
        showToast('Please select at least one photo');
        return;
      }

      const submitBtn = document.getElementById('admin-upload-submit');
      if (submitBtn) submitBtn.disabled = true;

      try {
        const tag = photoTagInput.value;
        const caption = photoCaptionInput.value.trim();
        const existing = readJSON(STORAGE_PHOTOS_KEY, []);

        for (const file of files) {
          const dataUrl = await compressImage(file);
          existing.unshift({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            dataUrl,
            tag,
            caption,
            createdAt: new Date().toISOString(),
          });
        }

        const saved = writeJSON(STORAGE_PHOTOS_KEY, existing);
        if (!saved) {
          showToast('Storage full! Remove an older photo first.');
        } else {
          photoInput.value = '';
          photoCaptionInput.value = '';
          renderAdminPhotos();
          renderPublicGallery();
          showToast(`${files.length} photo${files.length > 1 ? 's' : ''} added to gallery!`);
        }
      } catch {
        showToast('Could not process photo');
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  // Copy RSVPs as text
  if (copyRsvpsBtn) {
    copyRsvpsBtn.addEventListener('click', async () => {
      const rsvps = readJSON(STORAGE_RSVPS_KEY, []);
      if (!rsvps.length) {
        showToast('No RSVPs to copy yet');
        return;
      }
      const text = rsvps
        .map((r) => `${r.name} | ${r.guests} guest(s) | ${r.attending}${r.message ? ` | "${r.message}"` : ''}`)
        .join('\n');
      try {
        await navigator.clipboard.writeText(text);
        showToast('RSVPs copied to clipboard!');
      } catch {
        showToast('Could not copy RSVPs');
      }
    });
  }

  // Support direct #admin URL hash shortcut
  if (window.location.hash === '#admin') {
    setTimeout(openModal, 400);
  }

  // Initial render
  renderPublicGallery();
  renderAdminRsvps();
}
