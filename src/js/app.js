import { weddingAudio } from './audio.js';
import { initPetals } from './petals.js';
import { initWeddingExtras } from './admin.js';

// ==========================================================================
// Wedding Configuration (Easy to edit)
// ==========================================================================
const WEDDING = {
  bride: 'Sreelakshmi',
  groom: 'Ramjith',
  // Muhurtham start: April 11, 2027 at 10:15 AM IST (+05:30)
  targetISO: '2027-04-11T10:15:00+05:30',
  icsStartUTC: '20270411T044500Z', // 10:15 AM IST
  icsEndUTC: '20270411T054500Z',   // 11:15 AM IST
  venueName: 'MP Auditorium',
  venueAddress:
    'MP Auditorium, Perimbadari, NH 966, Kodathipadi, Mannarkkad, Kerala 678762, India',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=MP+Auditorium,+Kodathipadi,+Mannarkkad,+Kerala+678762',
};

// ==========================================================================
// DOM Helpers
// ==========================================================================
const $ = (id) => document.getElementById(id);

const openingScreen = $('opening-screen');
const envelopeStage = $('envelope-stage');
const openBtn = $('open-invitation-btn');
const heroBranch = $('hero-branch');
const invitationMain = $('invitation-main');
const musicToggle = $('music-toggle');
const downloadIcsBtn = $('download-ics-btn');
const copyAddressBtn = $('copy-address-btn');
const shareBtn = $('share-btn');
const replayBtn = $('replay-btn');
const toastEl = $('toast');

const cdDays = $('cd-days');
const cdHours = $('cd-hours');
const cdMinutes = $('cd-minutes');
const cdSeconds = $('cd-seconds');
const cdGrid = $('countdown-grid');
const cdMessage = $('countdown-message');

let isOpening = false;
let toastTimer = null;
let petalsController = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, 2600);
}

function updateMusicUI(playing) {
  if (!musicToggle) return;
  musicToggle.classList.toggle('is-playing', playing);
  musicToggle.setAttribute('aria-pressed', String(playing));
  musicToggle.setAttribute(
    'aria-label',
    playing ? 'Mute background music' : 'Play background music'
  );
}

// ==========================================================================
// 1. Envelope Opening Experience
// ==========================================================================
function openInvitation() {
  if (isOpening) return;
  isOpening = true;

  // Start subtle ambient music strictly after user gesture
  const started = weddingAudio.start();
  updateMusicUI(started);

  // Trigger 3D envelope opening choreography
  envelopeStage.classList.add('is-opening');

  // Burst celebratory floating flower petals
  if (petalsController) petalsController.burstCelebration();

  // Reveal main invitation smoothly after flap opens & card slides up
  window.setTimeout(() => {
    document.body.classList.remove('locked');
    openingScreen.classList.add('is-dismissed');
    openingScreen.setAttribute('aria-hidden', 'true');

    invitationMain.classList.add('is-visible');
    invitationMain.setAttribute('aria-hidden', 'false');

    // Trigger above-the-fold hero reveals immediately
    requestAnimationFrame(() => {
      document.querySelectorAll('#hero .reveal').forEach((el) => {
        el.classList.add('is-revealed');
      });
    });

    window.scrollTo({ top: 0, behavior: 'instant' });
    isOpening = false;
  }, 1250);
}

function replayOpening() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
  window.setTimeout(() => {
    envelopeStage.classList.remove('is-opening');
    openingScreen.classList.remove('is-dismissed');
    openingScreen.setAttribute('aria-hidden', 'false');
    invitationMain.classList.remove('is-visible');
    invitationMain.setAttribute('aria-hidden', 'true');
    document.body.classList.add('locked');
  }, 350);
}

// ==========================================================================
// 2. Live Countdown Timer
// ==========================================================================
function setDigit(el, nextValue) {
  if (!el || el.textContent === nextValue) return;
  el.textContent = nextValue;
  el.classList.remove('tick');
  // Force reflow to restart animation smoothly
  void el.offsetWidth;
  el.classList.add('tick');
}

function startCountdown() {
  const targetMs = new Date(WEDDING.targetISO).getTime();

  const update = () => {
    const nowMs = Date.now();
    const diff = targetMs - nowMs;

    if (diff <= 0) {
      if (cdGrid) cdGrid.hidden = true;
      if (cdMessage) {
        const hoursPassed = Math.abs(diff) / (1000 * 60 * 60);
        cdMessage.hidden = false;
        cdMessage.textContent =
          hoursPassed < 24
            ? 'Today is the joyous day! We cannot wait to celebrate with you.'
            : 'Thank you for being a part of our forever story.';
      }
      return;
    }

    const totalSeconds = Math.floor(diff / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    setDigit(cdDays, String(days).padStart(days >= 100 ? 3 : 2, '0'));
    setDigit(cdHours, String(hours).padStart(2, '0'));
    setDigit(cdMinutes, String(minutes).padStart(2, '0'));
    setDigit(cdSeconds, String(seconds).padStart(2, '0'));
  };

  update();
  window.setInterval(update, 1000);
}

// ==========================================================================
// 3. Scroll Reveal Animations & Subtle Parallax
// ==========================================================================
function initScrollReveals() {
  const targets = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.14,
      rootMargin: '0px 0px -36px 0px',
    }
  );

  targets.forEach((el) => observer.observe(el));
}

function initParallax() {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  const layers = Array.from(document.querySelectorAll('.parallax-layer'));
  if (!layers.length) return;

  let ticking = false;

  const update = () => {
    const viewH = window.innerHeight;
    layers.forEach((layer) => {
      const speed = parseFloat(layer.dataset.speed || '0.08');
      const rect = layer.getBoundingClientRect();
      const offset = (rect.top - viewH * 0.5) * speed;
      layer.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
    });
    ticking = false;
  };

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    },
    { passive: true }
  );
}

// ==========================================================================
// 4. Calendar (.ics), Copy Address & Share Actions
// ==========================================================================
function downloadCalendarInvite() {
  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sreelakshmi & Ramjith//Wedding Invitation//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:sreelakshmi-ramjith-20270411@wedding`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART:${WEDDING.icsStartUTC}`,
    `DTEND:${WEDDING.icsEndUTC}`,
    `SUMMARY:Wedding of ${WEDDING.bride} & ${WEDDING.groom}`,
    `DESCRIPTION:Together with our families\\, we invite you to celebrate the beginning of our forever. Muhurtham: 10:15 AM - 11:15 AM. Directions: ${WEDDING.mapsUrl}`,
    `LOCATION:${WEDDING.venueAddress.replace(/,/g, '\\,')}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:Reminder: ${WEDDING.bride} & ${WEDDING.groom}'s Wedding Tomorrow!`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Sreelakshmi-Ramjith-Wedding.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast('Calendar invite saved!');
}

async function copyAddress() {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(WEDDING.venueAddress);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = WEDDING.venueAddress;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    showToast('Venue address copied!');
  } catch {
    showToast('Could not copy address');
  }
}

async function shareInvitation() {
  const shareData = {
    title: `${WEDDING.bride} & ${WEDDING.groom} — Wedding Invitation`,
    text: `You are warmly invited to celebrate the wedding of ${WEDDING.bride} & ${WEDDING.groom} on April 11, 2027 (Muhurtham: 10:15 AM – 11:15 AM) at MP Auditorium, Kodathipadi, Mannarkkad, Kerala.`,
    url: window.location.href,
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  try {
    await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
    showToast('Invitation link copied to share!');
  } catch {
    showToast('Copy the page link to share on WhatsApp');
  }
}

function triggerHeroBranchShower(event, count = 14) {
  if (!heroBranch) return;
  heroBranch.classList.remove('is-shaking');
  void heroBranch.offsetWidth;
  heroBranch.classList.add('is-shaking');
  window.setTimeout(() => heroBranch.classList.remove('is-shaking'), 720);

  if (petalsController) {
    const rect = heroBranch.getBoundingClientRect();
    const originX =
      event && typeof event.clientX === 'number' && event.clientX > 0
        ? event.clientX
        : rect.left + rect.width * 0.42;
    const originY = rect.top + rect.height * 0.48;
    petalsController.showerFromBranch(
      originX,
      originY,
      Math.max(rect.width * 0.72, 200),
      count
    );
  }
}

// ==========================================================================
// Initialize Everything
// ==========================================================================
function init() {
  petalsController = initPetals('petals-canvas');
  startCountdown();
  initScrollReveals();
  initParallax();
  initWeddingExtras({ showToast });

  if (heroBranch) {
    heroBranch.addEventListener('click', (e) => {
      triggerHeroBranchShower(e, 14);
    });
    heroBranch.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerHeroBranchShower(e, 14);
      }
    });

    // Gentle sparse rose petals drifting right off the hero branch
    window.setInterval(() => {
      if (document.hidden || !petalsController) return;
      if (openingScreen && !openingScreen.classList.contains('is-dismissed')) return;
      const rect = heroBranch.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      const dropX = rect.left + rect.width * (0.14 + Math.random() * 0.62);
      const dropY = rect.top + rect.height * (0.28 + Math.random() * 0.3);
      petalsController.showerFromBranch(dropX, dropY, 60, 1);
    }, 3800);
  }

  if (openBtn) {
    openBtn.addEventListener('click', openInvitation);
  }

  if (envelopeStage) {
    envelopeStage.addEventListener('click', openInvitation);
    envelopeStage.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openInvitation();
      }
    });
  }

  if (musicToggle) {
    musicToggle.addEventListener('click', () => {
      const playing = weddingAudio.toggle();
      updateMusicUI(playing);
      showToast(playing ? 'Background music on' : 'Background music muted');
    });
  }

  if (downloadIcsBtn) {
    downloadIcsBtn.addEventListener('click', downloadCalendarInvite);
  }

  if (copyAddressBtn) {
    copyAddressBtn.addEventListener('click', copyAddress);
  }

  if (shareBtn) {
    shareBtn.addEventListener('click', shareInvitation);
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', replayOpening);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
