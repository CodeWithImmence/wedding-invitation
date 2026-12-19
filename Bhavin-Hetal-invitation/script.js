// BHAVIN & HETAL — interaction and motion controller
// All animations enhance the existing invitation design; no theme or content is replaced.

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Ambient rose petals. Their colour and the page palette remain unchanged.
const petalLayer = document.getElementById('petals');
if (petalLayer) {
  const petalCount = window.innerWidth < 600 ? 18 : 34;
  for (let i = 0; i < petalCount; i++) {
    const petal = document.createElement('span');
    petal.className = 'petal';
    petal.style.left = `${Math.random() * 100}%`;
    petal.style.animationDuration = `${13 + Math.random() * 17}s`;
    petal.style.animationDelay = `${-Math.random() * 28}s`;
    petal.style.opacity = `${0.35 + Math.random() * 0.5}`;
    petal.style.transform = `scale(${0.45 + Math.random() * 0.85}) rotate(${Math.random() * 240}deg)`;
    petalLayer.appendChild(petal);
  }
}

// Reveal elements only when they enter the viewport. A fallback keeps all content
// visible on older browsers that do not support IntersectionObserver.
const revealItems = [...document.querySelectorAll('.reveal')];
const motionSections = [...document.querySelectorAll('.section-motion')];
if ('IntersectionObserver' in window && !prefersReducedMotion) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });

  revealItems.forEach((element, index) => {
    // Individual cards arrive in a deliberate stagger rather than all at once.
    const stagger = element.classList.contains('event-card') ? (index % 5) * 145 : Math.min(index % 4, 3) * 100;
    element.style.setProperty('--reveal-delay', `${stagger}ms`);
    revealObserver.observe(element);
  });

  const sectionObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('section-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -8% 0px' });
  motionSections.forEach(section => sectionObserver.observe(section));
} else {
  revealItems.forEach(element => element.classList.add('visible'));
  motionSections.forEach(section => section.classList.add('section-visible'));
}

// Countdown to the wedding day (browser local time).
function updateCountdown() {
  const target = new Date(2026, 11, 31, 0, 0, 0).getTime();
  const distance = Math.max(0, target - Date.now());
  const day = 86400000, hour = 3600000, minute = 60000;
  const values = {
    days: Math.floor(distance / day),
    hours: String(Math.floor((distance % day) / hour)).padStart(2, '0'),
    minutes: String(Math.floor((distance % hour) / minute)).padStart(2, '0'),
    seconds: String(Math.floor((distance % minute) / 1000)).padStart(2, '0')
  };
  Object.entries(values).forEach(([id, value]) => {
    const node = document.getElementById(id);
    if (node && node.textContent !== String(value)) node.textContent = value;
  });
}
updateCountdown();
window.setInterval(updateCountdown, 1000);

// Music: a compact icon-only toggle. Browsers start audio after a guest gesture.
const audio = document.getElementById('weddingAudio');
const musicToggle = document.getElementById('musicToggle');
const musicIcon = musicToggle?.querySelector('.music-icon');
function setMusicState(isPlaying) {
  if (!musicToggle) return;
  musicToggle.setAttribute('aria-pressed', String(isPlaying));
  musicToggle.setAttribute('aria-label', isPlaying ? 'Pause wedding song' : 'Play wedding song');
  musicToggle.title = isPlaying ? 'Pause wedding song' : 'Play wedding song';
  if (musicIcon) musicIcon.textContent = isPlaying ? 'Ⅱ' : '♫';
  musicToggle.classList.toggle('is-playing', isPlaying);
}
async function startWeddingMusic() {
  if (!audio) return false;
  if (!audio.paused) return true;
  try {
    await audio.play();
    setMusicState(true);
    return true;
  } catch (error) {
    console.warn('Wedding song could not be started. Please tap the music icon again.', error);
    return false;
  }
}
if (audio && musicToggle) {
  musicToggle.addEventListener('click', async () => {
    if (audio.paused) await startWeddingMusic();
    else audio.pause();
  });
  audio.addEventListener('play', () => setMusicState(true));
  audio.addEventListener('pause', () => setMusicState(false));
  audio.addEventListener('ended', () => setMusicState(false));
  audio.addEventListener('error', () => console.error('The wedding song file could not be loaded.'));
}

// Tapping anywhere on the phone invitation (or its Open Invitation button)
// starts the song and takes guests into the full invitation.
const phoneScreen = document.getElementById('phoneScreen');
const phoneOpenInvitation = document.getElementById('phoneOpenInvitation');
let invitationOpening = false;
async function openInvitationFromPhone() {
  if (invitationOpening) return;
  invitationOpening = true;
  await startWeddingMusic();
  const invitation = document.getElementById('invitation');
  if (invitation) invitation.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  window.setTimeout(() => { invitationOpening = false; }, 900);
}
if (phoneScreen) {
  phoneScreen.addEventListener('click', openInvitationFromPhone);
  phoneScreen.addEventListener('keydown', event => {
    if (event.target === phoneScreen && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openInvitationFromPhone();
    }
  });
}
if (phoneOpenInvitation) phoneOpenInvitation.addEventListener('click', event => {
  event.stopPropagation();
  openInvitationFromPhone();
});

// Interactive scratch-to-reveal coupon. A single random offer is assigned per page visit.
(() => {
  const canvas = document.getElementById('scratchCanvas');
  const ticket = document.getElementById('scratchTicket');
  const discountNode = document.getElementById('ticketDiscount');
  const statusNode = document.getElementById('scratchStatus');
  if (!canvas || !ticket || !discountNode) return;

  const offers = [10, 15, 20, 25, 30];
  const discount = offers[Math.floor(Math.random() * offers.length)];
  discountNode.innerHTML = `${discount}<small>% OFF</small>`;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let drawing = false;
  let revealed = false;
  let lastPoint = null;
  let lastCheck = 0;

  function paintScratchLayer() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    canvas.width = width;
    canvas.height = height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gradient = ctx.createLinearGradient(0, 0, rect.width, rect.height);
    gradient.addColorStop(0, '#f3dfb4');
    gradient.addColorStop(.35, '#b88b50');
    gradient.addColorStop(.68, '#ead09a');
    gradient.addColorStop(1, '#9b7045');
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, rect.width, rect.height);
    // Fine metallic grain and a subtle ornamental centre mark.
    for (let i = 0; i < 220; i++) {
      const x = Math.random() * rect.width;
      const y = Math.random() * rect.height;
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * .16})`;
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(67,35,31,.9)';
    ctx.font = '24px Georgia';
    ctx.fillText('✧', rect.width / 2, rect.height / 2 - 8);
    ctx.font = '600 11px Montserrat, sans-serif';
    ctx.letterSpacing = '2px';
    ctx.fillText('SCRATCH TO REVEAL', rect.width / 2, rect.height / 2 + 22);
    ctx.font = '18px Georgia';
    ctx.fillText('✦  ❧  ✦', rect.width / 2, rect.height / 2 + 55);
    ctx.globalCompositeOperation = 'destination-out';
  }

  function pointFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
  function scratchTo(point) {
    if (!lastPoint) lastPoint = point;
    ctx.beginPath();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 34;
    ctx.moveTo(lastPoint.x, lastPoint.y);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    lastPoint = point;
  }
  function checkProgress(force = false) {
    if (revealed || (!force && performance.now() - lastCheck < 500)) return;
    lastCheck = performance.now();
    const w = canvas.width, h = canvas.height;
    try {
      const pixels = ctx.getImageData(0, 0, w, h).data;
      let transparent = 0, sampled = 0;
      const step = 4 * 24;
      for (let i = 3; i < pixels.length; i += step) {
        sampled++;
        if (pixels[i] < 80) transparent++;
      }
      const progress = sampled ? transparent / sampled : 0;
      if (statusNode) statusNode.textContent = `Your surprise is ${Math.min(99, Math.round(progress * 100))}% revealed…`;
      if (progress >= .43) revealOffer();
    } catch (error) {
      console.warn('Scratch progress check was unavailable:', error);
    }
  }
  function revealOffer() {
    if (revealed) return;
    revealed = true;
    canvas.classList.add('is-cleared');
    if (statusNode) statusNode.textContent = 'Congratulations! Your wedding gift is revealed.';
    ticket.classList.add('offer-revealed');
    if (navigator.vibrate) navigator.vibrate(35);
  }
  canvas.addEventListener('pointerdown', event => {
    if (revealed) return;
    drawing = true;
    lastPoint = pointFromEvent(event);
    canvas.setPointerCapture?.(event.pointerId);
    scratchTo(lastPoint);
    event.preventDefault();
  });
  canvas.addEventListener('pointermove', event => {
    if (!drawing || revealed) return;
    scratchTo(pointFromEvent(event));
    checkProgress();
    event.preventDefault();
  });
  const stopScratch = () => { drawing = false; lastPoint = null; checkProgress(true); };
  canvas.addEventListener('pointerup', stopScratch);
  canvas.addEventListener('pointercancel', stopScratch);
  canvas.addEventListener('lostpointercapture', stopScratch);
  paintScratchLayer();
  window.addEventListener('resize', () => { if (!revealed) paintScratchLayer(); });
})();


// The family-blessings sequence deliberately replays when guests scroll
// this section into view, so the reveal is noticeable on both desktop and mobile.
const blessingsSection = document.getElementById('family-blessings');
if (blessingsSection && 'IntersectionObserver' in window && !prefersReducedMotion) {
  const blessingsMotionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        // Restart CSS keyframes cleanly each time the section enters view.
        blessingsSection.classList.remove('blessings-in-view');
        void blessingsSection.offsetWidth;
        blessingsSection.classList.add('blessings-in-view');
      } else {
        blessingsSection.classList.remove('blessings-in-view');
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
  blessingsMotionObserver.observe(blessingsSection);
} else if (blessingsSection) {
  blessingsSection.classList.add('blessings-in-view');
}
