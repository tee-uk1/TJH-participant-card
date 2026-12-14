/* =========================================================
 * DESIGN CONFIG (developers). Wording, links, hashtags, quote rules
 * and the post text live in config.js (SETTINGS) so anyone can edit them.
 * ========================================================= */
const CONFIG = {
  ...SETTINGS,
  // Page font is Lato. The card text uses Montserrat, to match the artwork.
  headingFont: 'Lato',
  bodyFont: 'Lato',
  cardFont: 'Montserrat',
  // Card themes: the designer's blank artwork (2000×2000, drawn at 1080×1080).
  // Everything else on the card is drawn on top. The first theme is the default.
  themes: [
    { id: 'lapis',   name: 'Lapis',   image: 'assets/cards/lapis.jpg',   swatch: ['#C8C8F0', '#39379A'] },
    { id: 'lime',    name: 'Lime',    image: 'assets/cards/lime.jpg',    swatch: ['#B9D8C7', '#59A857'] },
    { id: 'saffron', name: 'Saffron', image: 'assets/cards/saffron.jpg', swatch: ['#F6BC89', '#F38734'] },
    { id: 'sunglow', name: 'Sunglow', image: 'assets/cards/sunglow.jpg', swatch: ['#F7E8B7', '#FEBC06'] },
  ],
  // Shared by every theme (the blanks all use the same layout)
  card: {
    size: 1080,             // layout coordinates (all positions below are on a 1080×1080 card)
    outputSize: 2000,       // the saved image is drawn at this size, matching the 2000×2000 artwork
    // Same on every color (design rule): only the background artwork changes
    text: '#333399',        // Lapis: name, role, cohort
    quoteText: '#FFFFFF',   // everything inside the quote circle is always white
    // Where things sit on the 1080×1080 card, measured from the blank artwork
    photo: { cx: 142, cy: 540, r: 192 },     // inside the brush-stroke ring
    quote: { cx: 826, cy: 603, r: 286 },     // the big colored circle
    // Name and role sit exactly where the designer put them
    nameBlock: { x: 34, firstBaseline: 821, maxTextBaseline: 873, maxWidth: 560 },
    cohort: { x: 551, baseline: 989, size: 100 },
  },
};

/* ========================================================= */

const $ = (id) => document.getElementById(id);
const canvas = $('card');
const ctx = canvas.getContext('2d');

const state = {
  themeId: CONFIG.themes[0].id,
  photo: null,   // HTMLImageElement
  zoom: 1,
  offset: { x: 0, y: 0 }, // photo pan, as a fraction of the photo circle's diameter
  avatar: null,            // where the photo circle was last drawn {cx, cy, r}
  moving: false,           // "Move photo" mode: dragging on, page scroll over the card paused
  cards: {},     // theme id -> blank artwork HTMLImageElement
};

/* ---------- helpers ---------- */

// Weights >= 600 use headingFont; lighter text uses bodyFont.
const font = (weight, size, family) => {
  const f = family || (weight >= 600 ? CONFIG.headingFont : CONFIG.bodyFont);
  return `${weight} ${size}px "${f}", system-ui, sans-serif`;
};

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Split text into lines that fit maxWidth; clamp to maxLines with an ellipsis. */
function wrap(text, maxWidth, maxLines) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);

  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
    kept[maxLines - 1] = last.trimEnd() + '…';
    return kept;
  }
  return lines;
}

/** Choose the largest font size (down to min) at which text fits within maxLines. */
function fitText(text, weight, size, minSize, maxWidth, maxLines, family) {
  let s = size;
  for (; s > minSize; s -= 2) {
    ctx.font = font(weight, s, family);
    const words = text.split(/\s+/).filter(Boolean);
    const longestWord = Math.max(0, ...words.map((w) => ctx.measureText(w).width));
    if (longestWord <= maxWidth && wrap(text, maxWidth, 99).length <= maxLines) break;
  }
  ctx.font = font(weight, s, family);
  return { size: s, lines: wrap(text, maxWidth, maxLines) };
}

/** "edward gordon" → "Edward Gordon". Names with any capitals are left exactly as typed. */
function fixLowercaseName(name) {
  if (!name || name !== name.toLowerCase() || !/\p{Ll}/u.test(name)) return name;
  return name.replace(/(^|[\s\-'’])(\p{Ll})/gu, (m, sep, ch) => sep + ch.toUpperCase());
}

/** The card adds its own “ ” marks, so drop any the person typed around their quote. */
function stripQuoteMarks(q) {
  // Only when the whole quote is wrapped in marks, so "my teams'" and
  // 'I said "hi"' are left alone
  if (!/^["“”«‘'’]/.test(q)) return q;
  return q.replace(/^["“”«‘'’]+\s*/, '').replace(/\s*["“”»’'‘]+$/, '').trim();
}

function getData() {
  const v = (id) => $(id).value.trim();
  return {
    fullName: fixLowercaseName(v('fullName')) || 'Your Name',
    role: v('role'),
    company: v('company'),
    cohort: v('cohort'),          // e.g. "Q4 2026"
    quote: stripQuoteMarks(v('quote')),
  };
}

/* ---------- drawing ---------- */

function roleLine(d) {
  if (d.role && d.company) return `${d.role} · ${d.company}`;
  return d.role || d.company || '';
}

const cfont = (weight, size) => font(weight, size, CONFIG.cardFont);

/** The photo (or placeholder / logo) clipped to the artwork's photo circle. */
/** "Edward Gordon" → "EG", "Cher" → "C". */
function initialsOf(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const first = words[0][0];
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (first + last).toUpperCase();
}

function drawPhoto(cx, cy, r, initials) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  state.avatar = { cx, cy, r };
  if (state.photo) {
    // Cover-fit the photo into the circle, then apply zoom around the center
    const img = state.photo;
    const d = r * 2;
    const base = Math.max(d / img.width, d / img.height) * state.zoom;
    const w = img.width * base;
    const h = img.height * base;
    // Pan: clamp so the photo always covers the circle, and store the clamped value
    const maxX = (w - d) / 2 / d, maxY = (h - d) / 2 / d;
    state.offset.x = Math.max(-maxX, Math.min(maxX, state.offset.x));
    state.offset.y = Math.max(-maxY, Math.min(maxY, state.offset.y));
    ctx.drawImage(img, cx - w / 2 + state.offset.x * d, cy - h / 2 + state.offset.y * d, w, h);
  } else {
    // The circle runs off the card's left edge, so center on its visible part
    const vx = (Math.max(0, cx - r) + cx + r) / 2;
    ctx.fillStyle = CONFIG.card.text;
    ctx.textAlign = 'center';
    if (initials) {
      // No photo: the person's initials, in the card's Lapis
      ctx.font = cfont(900, r * 0.72);
      ctx.textBaseline = 'middle';
      ctx.fillText(initials, vx, cy + r * 0.04);
      ctx.textBaseline = 'alphabetic';
    } else {
      // No name yet: show where the photo will go
      ctx.font = cfont(800, r * 0.2);
      ctx.textBaseline = 'middle';
      ctx.fillText('YOUR PHOTO', vx, cy - r * 0.13);
      ctx.fillText('HERE', vx, cy + r * 0.15);
      ctx.textBaseline = 'alphabetic';
    }
  }
  ctx.restore();
}

/** Greedy wrap where each line can have its own maximum width. */
function wrapVariable(words, widthOf) {
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(test).width <= widthOf(lines.length)) line = test;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  return lines;
}

/** Fit text inside a circle that may run off the card's right edge, centered on it. */
function fitInCircle(text, weight, maxSize, minSize, cx, cy, r, rightLimit) {
  const words = text.split(/\s+/).filter(Boolean);
  const widthAt = (y, k) => {
    const half = Math.sqrt(Math.max(0, r * r - (y - cy) ** 2)) * k;
    return Math.min(half * 2, (rightLimit - cx) * 2);
  };
  for (let size = maxSize; size >= minSize; size -= 2) {
    ctx.font = cfont(weight, size);
    const lh = size * 1.22;
    let n = 1, lines = [];
    for (let pass = 0; pass < 4; pass++) {
      const top = cy - ((n - 1) * lh) / 2;
      lines = wrapVariable(words, (i) => widthAt(top + i * lh, 0.93));
      if (lines.length === n) break;
      n = lines.length;
    }
    const top = cy - ((lines.length - 1) * lh) / 2;
    const fitsVertically = ((lines.length - 1) * lh) / 2 + size * 0.6 < r * 0.8;
    const fitsWidth = lines.every((l, i) => ctx.measureText(l).width <= widthAt(top + i * lh, 0.96) + 1);
    if (fitsVertically && fitsWidth) return { size, lh, lines, top };
  }
  ctx.font = cfont(weight, minSize);
  const lh = minSize * 1.22;
  const lines = wrap(text, (rightLimit - cx) * 2, 7);
  return { size: minSize, lh, lines, top: cy - ((lines.length - 1) * lh) / 2 };
}

function drawCard(d, t) {
  const C = CONFIG.card;
  const S = C.size;

  // 1. The designer's blank artwork: logo band, headline, arrows, brush ring,
  //    empty photo circle, quote circle and web address are all in it
  const art = state.cards[t.id];
  if (art) ctx.drawImage(art, 0, 0, S, S);
  else { ctx.fillStyle = t.swatch[0]; ctx.fillRect(0, 0, S, S); }

  // 2. Photo
  drawPhoto(C.photo.cx, C.photo.cy, C.photo.r, initialsOf(fixLowercaseName($('fullName').value.trim())));

  // 3. Quote circle: the participant's own quote (required to download)
  const q = C.quote;
  const right = S - 30;
  ctx.textAlign = 'center';
  ctx.fillStyle = C.quoteText;
  if (d.quote) {
    const f = fitInCircle(`“${d.quote}”`, 800, 42, 24, q.cx, q.cy, q.r, right);
    ctx.font = cfont(800, f.size);
    f.lines.forEach((l, i) => ctx.fillText(l, q.cx, f.top + i * f.lh + f.size * 0.36));
  } else {
    // Preview only (the card can't be downloaded without a quote)
    ctx.font = cfont(800, 40);
    ctx.fillText('YOUR QUOTE', q.cx, q.cy - 8);
    ctx.fillText('HERE', q.cx, q.cy + 42);
  }

  // 4. Name and "Role, Organization", bottom-left
  const B = C.nameBlock;
  const lines = [];
  let nf = fitText(d.fullName, 800, 44, 32, B.maxWidth, 1, CONFIG.cardFont);
  if (ctx.measureText(d.fullName).width > B.maxWidth) nf = fitText(d.fullName, 800, 40, 26, B.maxWidth, 2, CONFIG.cardFont);
  nf.lines.forEach((l) => lines.push({ text: l, size: nf.size, weight: 800 }));
  const role = [d.role, d.company].filter(Boolean).join(', ');
  if (role) {
    const rf = fitText(role, 800, 44, 24, B.maxWidth, 1, CONFIG.cardFont);
    lines.push({ text: rf.lines[0], size: rf.size, weight: 800 });
  }

  // Lay the lines out from the design's name position, then only move the
  // block up if a two-line name pushes it past the space available
  const lineH = (l) => l.size * 1.18;
  const baselines = [];
  lines.forEach((l, i) => baselines.push(i === 0 ? B.firstBaseline : baselines[i - 1] + lineH(l)));
  let overflow = 0;
  lines.forEach((l, i) => { overflow = Math.max(overflow, baselines[i] - B.maxTextBaseline); });
  ctx.textAlign = 'left';
  lines.forEach((l, i) => {
    const base = baselines[i] - overflow;
    ctx.font = cfont(l.weight, l.size);
    ctx.fillStyle = C.text;
    ctx.fillText(l.text, B.x, base);
  });

  // 5. Cohort, e.g. "Q1 • 2027"
  if (d.cohort) {
    ctx.textAlign = 'center';
    ctx.fillStyle = C.text;
    ctx.font = cfont(900, C.cohort.size);
    ctx.fillText(d.cohort.replace(' ', ' • '), C.cohort.x, C.cohort.baseline);
  }
}

/* ---------- render ---------- */

function render() {
  const d = getData();
  const t = CONFIG.themes.find((x) => x.id === state.themeId);
  const S = CONFIG.card.size, OUT = CONFIG.card.outputSize;
  if (canvas.width !== OUT || canvas.height !== OUT) {
    canvas.width = OUT;
    canvas.height = OUT;
  }
  // Lay out in 1080 coordinates, drawn at full 2000×2000 resolution
  ctx.setTransform(OUT / S, 0, 0, OUT / S, 0, 0);
  ctx.clearRect(0, 0, S, S);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  drawCard(d, t);

  updatePost(d);
  $('alt-text').value = buildAltText(d);
  $('photo-nudge').hidden = !!state.photo;
  $('drag-hint').hidden = !state.photo;
  $('move-photo').hidden = !state.photo;
  positionMoveButton();
  // Quote: counter and how close it is to the minimum length
  const qLen = d.quote.length, qMin = CONFIG.quoteMinLength;
  $('quote-counter').textContent = `${$('quote').value.length}/${CONFIG.quoteMaxLength}`;
  const qHint = $('quote-hint');
  qHint.textContent = qLen >= qMin
    ? 'Great, that’s on your card.'
    : `Write at least ${qMin} characters to finish your card (${qMin - qLen} to go).`;
  qHint.classList.toggle('done', qLen >= qMin);

  // The card can only be downloaded/copied/shared with a name and a quote
  const hasName = !!$('fullName').value.trim();
  const hasQuote = qLen >= qMin;
  const ready = hasName && hasQuote;
  $('ready-hint').textContent = ready ? ''
    : !hasName && !hasQuote ? 'Add your name and your quote to download your card.'
    : !hasName ? 'Add your name to download your card.'
    : 'Finish your quote to download your card.';
  $('download').disabled = !ready;
  $('copy-image').disabled = !ready;
  $('share-image').disabled = !ready;
}

/** Pin the on-card Move photo button near the top of the photo, clear of the headline and name. */
function positionMoveButton() {
  const btn = $('move-photo');
  if (btn.hidden || !state.avatar) return;
  const wrapRect = $('canvas-wrap').getBoundingClientRect();
  const cRect = canvas.getBoundingClientRect();
  const k = cRect.width / CONFIG.card.size;
  const { cx, cy, r } = state.avatar;
  const x = cRect.left - wrapRect.left + cx * k - btn.offsetWidth / 2;
  const y = cRect.top - wrapRect.top + (cy - r * 0.7) * k - btn.offsetHeight / 2;
  btn.style.right = 'auto';
  btn.style.left = `${Math.max(cRect.left - wrapRect.left + 6, x)}px`;
  btn.style.top = `${y}px`;
}
window.addEventListener('resize', positionMoveButton);

/* ---------- LinkedIn post skeleton ----------
 * Deliberately a skeleton, not a finished post: the [bracketed] parts are
 * prompts for people to answer in their own words, and the opening line
 * varies, so posts from the same cohort don't read like copies. */

const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

let openerIndex = Math.floor(Math.random() * Math.max(1, CONFIG.postOpeners.length - 1));

function buildPost(d) {
  const vars = {
    cohort: d.cohort ? `the ${d.cohort} cohort` : 'the latest cohort',
    quote: d.quote,
    courseUrl: CONFIG.courseUrl,
  };
  return [
    fill(CONFIG.postOpeners[openerIndex], vars),
    d.quote ? fill(CONFIG.postQuote, vars) : CONFIG.postQuoteMissing,
    ...CONFIG.postParagraphs.map((p) => fill(p, vars)),
    CONFIG.postHashtags.join(' '),
  ].join('\n\n');
}

function updateBracketStatus() {
  const n = ($('post-text').value.match(/\[[^\]]*\]/g) || []).length;
  const el = $('bracket-status');
  el.textContent = n
    ? `${n} part${n === 1 ? '' : 's'} in [brackets] left to personalize`
    : 'All personalized. Ready to post!';
  el.classList.toggle('done', n === 0);
}

function updatePost(d) {
  const post = $('post-text');
  if (post.dataset.edited !== 'true') post.value = buildPost(d);
  updateBracketStatus();
}

/* ---------- wiring ---------- */

function buildSwatches() {
  const wrapEl = $('swatches');
  CONFIG.themes.forEach((t) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(t.id === state.themeId));
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = `linear-gradient(135deg, ${t.swatch[0]} 55%, ${t.swatch[1]} 55%)`;
    b.append(dot, t.name);
    b.addEventListener('click', () => {
      state.themeId = t.id;
      wrapEl.querySelectorAll('.swatch').forEach((s) => s.setAttribute('aria-checked', 'false'));
      b.setAttribute('aria-checked', 'true');
      render();
    });
    wrapEl.appendChild(b);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

$('card-form').addEventListener('change', render);
$('card-form').addEventListener('input', render);

$('post-text').addEventListener('input', (e) => {
  e.target.dataset.edited = 'true';
  updateBracketStatus();
});

$('new-opener').addEventListener('click', () => {
  const post = $('post-text');
  if (post.dataset.edited === 'true' &&
      !confirm('This will replace the text you have written so far. Continue?')) return;
  openerIndex = (openerIndex + 1) % CONFIG.postOpeners.length;
  post.dataset.edited = 'false';
  updatePost(getData());
});

/** Fill the cohort dropdown. */
function buildFormOptions() {
  const today = cohortToday();
  const current = quarterLabel(defaultCohort(today));
  const cohortSel = $('cohort');
  cohortOptions(today).forEach((q) => {
    const label = quarterLabel(q);
    cohortSel.add(new Option(label, label, false, label === current));
  });


}

$('photo').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  try {
    state.photo = await loadImage(url);
    state.zoom = 1;
    state.offset = { x: 0, y: 0 };
    $('zoom').value = 1;
    $('photo-controls').hidden = false;
    setMoving(false);
    // Show and pulse the on-card Move photo button for a few seconds so people notice it
    const fab = $('move-photo');
    fab.classList.remove('pulse');
    requestAnimationFrame(() => requestAnimationFrame(() => { fab.classList.add('pulse'); showCardButton(3000); }));
  } catch {
    alert('Sorry, that image could not be read. Please try a JPG or PNG.');
  }
  render();
});

$('zoom').addEventListener('input', (e) => { state.zoom = parseFloat(e.target.value); render(); });

$('remove-photo').addEventListener('click', () => {
  state.photo = null;
  state.offset = { x: 0, y: 0 };
  $('photo').value = '';
  $('photo-controls').hidden = true;
  setMoving(false);
  render();
});

/** The PNG people take away (exactly what the preview shows). */
function exportBlob() {
  render();
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

const slugify = (str) => str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

$('download').addEventListener('click', () => {
  const name = $('fullName').value.trim() || 'participant';
  const slug = slugify(name);
  exportBlob().then((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `agile-mba-${slug}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
});

function showCopyStatus(msg) {
  const el = $('copy-status');
  el.textContent = msg;
  clearTimeout(showCopyStatus.timer);
  showCopyStatus.timer = setTimeout(() => (el.textContent = ''), 4000);
}

// Copy the card straight to the clipboard so it can be pasted into a LinkedIn post.
$('copy-image').addEventListener('click', async () => {
  if (!navigator.clipboard || !window.ClipboardItem) {
    showCopyStatus("Your browser can't copy images. Please use Download PNG instead.");
    return;
  }
  try {
    // Passing a promise keeps Safari happy (the clipboard write must start during the click)
    const blob = exportBlob();
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    showCopyStatus('Card copied! Paste it into your LinkedIn post with Ctrl+V (or ⌘V on Mac).');
  } catch {
    showCopyStatus("Couldn't copy the image. Please use Download PNG instead.");
  }
});

/* ---------- share sheet (phones): send the card straight to the LinkedIn app ---------- */
function cardFile() {
  return exportBlob().then((blob) => {
    const slug = slugify($('fullName').value.trim() || 'participant');
    return new File([blob], `agile-mba-${slug}.png`, { type: 'image/png' });
  });
}

(function setupShare() {
  // Only offer it where the browser can share image files (mostly phones and tablets)
  try {
    const test = new File([new Blob()], 'x.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [test] })) $('share-image').hidden = false;
  } catch { /* not supported */ }
})();

$('share-image').addEventListener('click', async () => {
  try {
    await navigator.share({ files: [await cardFile()] });
  } catch (err) {
    if (err && err.name !== 'AbortError') showCopyStatus("Couldn't open sharing. Please use Download PNG instead.");
  }
});

/* ---------- drag the photo to reposition it (mouse and touch) ---------- */
let drag = null;
const toCanvas = (e) => {
  const rect = canvas.getBoundingClientRect();
  const S = CONFIG.card.size; // layout coordinates, same as state.avatar
  return { x: (e.clientX - rect.left) * (S / rect.width), y: (e.clientY - rect.top) * (S / rect.height) };
};
/** Switch "Move photo" mode on or off. Off keeps normal page scrolling on phones. */
function setMoving(on) {
  const wasMoving = state.moving;
  state.moving = on && !!state.photo;
  ['move-photo', 'move-photo-form'].forEach((id) => {
    const btn = $(id);
    btn.querySelector('.lbl').textContent = state.moving ? 'Done' : 'Move photo';
    btn.setAttribute('aria-pressed', String(state.moving));
  });
  $('move-hint').hidden = !state.moving;
  canvas.classList.toggle('moving', state.moving);
  $('canvas-wrap').classList.toggle('moving', state.moving);
  if (state.moving) {
    showCardButton();            // on-card "Done" stays visible until it's clicked
  } else {
    endDrag();
    hideCardButton();            // photo locked in place; the button fades away
    // after pressing Done, don't pop straight back up under the cursor
    if (wasMoving) cardBtnWaitForLeave = true;
  }
}
$('move-photo').addEventListener('click', () => setMoving(!state.moving));

/* ---------- on-card Move photo button: appears over the photo only when needed ----------
 * Hover the photo → "Move photo" appears → click → "Done" stays while dragging
 * → click "Done" → the photo is locked and the button fades → move off the
 * photo and back on to start again. Touch: tap the photo to show the button.
 * The form's button is always visible and mirrors the same state. */
let cardBtnTimer = null;
let cardBtnWaitForLeave = false;   // set after "Done" until the pointer leaves the photo
function showCardButton(ms) {
  const btn = $('move-photo');
  if (btn.hidden) return;
  btn.classList.add('show');
  clearTimeout(cardBtnTimer);
  if (ms) cardBtnTimer = setTimeout(hideCardButton, ms);
}
function hideCardButton() {
  clearTimeout(cardBtnTimer);
  $('move-photo').classList.remove('show');
}
function overPhoto(e) {
  if (!state.photo || !state.avatar) return false;
  const p = toCanvas(e);
  return Math.hypot(p.x - state.avatar.cx, p.y - state.avatar.cy) <= state.avatar.r * 1.1;
}
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || state.moving) return;
  if (overPhoto(e)) {
    if (!cardBtnWaitForLeave) showCardButton();
  } else {
    cardBtnWaitForLeave = false;
    clearTimeout(cardBtnTimer); cardBtnTimer = setTimeout(hideCardButton, 250);
  }
});
canvas.addEventListener('pointerleave', (e) => {
  if (e.pointerType !== 'mouse' || state.moving) return;
  // moving onto the button itself counts as still being on the photo
  if (e.relatedTarget && e.relatedTarget.id === 'move-photo') return;
  cardBtnWaitForLeave = false;
  clearTimeout(cardBtnTimer); cardBtnTimer = setTimeout(hideCardButton, 250);
});
// keep it visible while the mouse is on the button itself
$('move-photo').addEventListener('pointerenter', () => { if (!state.moving && !cardBtnWaitForLeave) showCardButton(); });
$('move-photo').addEventListener('pointerleave', (e) => {
  if (state.moving || (e.relatedTarget === canvas)) return;
  cardBtnWaitForLeave = false;
  clearTimeout(cardBtnTimer); cardBtnTimer = setTimeout(hideCardButton, 250);
});
// touch: tap the photo to reveal the button for a few seconds
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' && !state.moving && overPhoto(e)) showCardButton(3000);
});

// The form's button also brings the card into view (on phones it's further down the page)
$('move-photo-form').addEventListener('click', () => {
  setMoving(!state.moving);
  if (state.moving) $('canvas-wrap').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

canvas.addEventListener('pointerdown', (e) => {
  if (!state.moving || !state.photo || !state.avatar) return;
  const p = toCanvas(e);
  const { cx, cy, r } = state.avatar;
  if (Math.hypot(p.x - cx, p.y - cy) > r * 1.4) return; // only grab near the photo
  drag = { x: p.x, y: p.y };
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('dragging');
  e.preventDefault();
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const p = toCanvas(e);
  const d = state.avatar.r * 2;
  state.offset.x += (p.x - drag.x) / d;
  state.offset.y += (p.y - drag.y) / d;
  drag = p;
  render();
});
function endDrag() { drag = null; canvas.classList.remove('dragging'); }
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

/* ---------- alt text ---------- */
function buildAltText(d) {
  const name = fixLowercaseName($('fullName').value.trim()) || 'A participant';
  const role = roleLine(d);
  let text = `Card announcing that ${name}${role ? `, ${role},` : ''} is taking part in ${CONFIG.org}' ${CONFIG.program}`;
  text += d.cohort ? ` (${d.cohort} cohort).` : '.';
  if (d.quote) text += ` Quote: “${d.quote}”`;
  return text;
}

$('copy-alt').addEventListener('click', async () => {
  const btn = $('copy-alt');
  try {
    await navigator.clipboard.writeText($('alt-text').value);
    btn.textContent = 'Copied!';
  } catch {
    $('alt-text').select();
    btn.textContent = 'Press Ctrl+C to copy';
  }
  setTimeout(() => (btn.textContent = 'Copy text'), 2000);
});

$('copy-post').addEventListener('click', async () => {
  const btn = $('copy-post');
  try {
    await navigator.clipboard.writeText($('post-text').value);
    btn.textContent = 'Copied!';
    if (/\[[^\]]*\]/.test($('post-text').value)) btn.textContent = 'Copied. Fill in the [brackets] before posting!';
  } catch {
    $('post-text').select();
    btn.textContent = 'Press Ctrl+C to copy';
  }
  setTimeout(() => (btn.textContent = 'Copy text'), 2000);
});

(async function init() {
  buildSwatches();
  buildFormOptions();
  $('linkedin-page').href = CONFIG.linkedinPage;
  await Promise.all([
    // the blank card artwork for each theme
    ...CONFIG.themes.map(async (t) => {
      try { state.cards[t.id] = await loadImage(t.image); } catch { /* falls back to a plain color */ }
    }),
  ]);
  render();
  // Re-render once web fonts are ready so the canvas uses the brand fonts
  try {
    await Promise.all([
      document.fonts.load(font(600, 40, CONFIG.cardFont)),
      document.fonts.load(font(800, 40, CONFIG.cardFont)),
      document.fonts.load(font(900, 40, CONFIG.cardFont)),
    ]);
    await document.fonts.ready;
  } catch { /* system font fallback is fine */ }
  render();
})();
