(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const slides = $$('.slide'), ids = slides.map((s) => s.dataset.id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = new Set();
  let cur = -1, outTimer = 0, sayTimer = 0;

  /* âm thanh nhỏ, chỉ phát sau khi người xem bấm */
  const sndBtn = $('#snd');
  let sound = localStorage.getItem('nga-snd') !== 'off', ac;
  sndBtn.setAttribute('aria-pressed', sound);
  function tone(freqs, gap = 0.07, type = 'sine') {
    if (!sound || !navigator.userActivation?.hasBeenActive) return;
    ac = ac || new AudioContext();
    freqs.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.07, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.22);
    });
  }
  sndBtn.addEventListener('click', () => {
    sound = !sound; sndBtn.setAttribute('aria-pressed', sound);
    localStorage.setItem('nga-snd', sound ? 'on' : 'off'); tone([660, 880]);
  });

  /* lật trang */
  const dots = $('#dots');
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', 'Trang ' + (i + 1));
    b.addEventListener('click', () => go(i));
    dots.appendChild(b);
    $$('.pop, .note, li', s).forEach((el, k) => el.style.setProperty('--d', Math.min(k, 9)));
  });
  function go(i, fromHash) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    if (i === cur || i < 0) return;
    const prev = slides[cur], s = slides[i];
    clearTimeout(outTimer);
    slides.forEach((x) => x.classList.remove('is-on', 'is-out', 'back'));
    if (prev) {
      prev.classList.add('is-out');
      if (i < cur) { prev.classList.add('back'); s.classList.add('back'); }
      outTimer = setTimeout(() => { prev.classList.remove('is-out', 'back'); s.classList.remove('back'); }, calm ? 0 : 750);
      tone([392, 587], 0.06, 'triangle');
    }
    s.classList.add('is-on'); s.scrollTop = 0;
    cur = i;
    if (!fromHash) history.replaceState(null, '', '#' + s.dataset.id);
    $$('.top [data-nav]').forEach((t) => (t.dataset.nav === s.dataset.nav ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current')));
    [...dots.children].forEach((d, k) => (k === i ? d.setAttribute('aria-current', 'step') : d.removeAttribute('aria-current')));
    $('#page').textContent = `${i + 1} / ${slides.length}`;
    $('#prev').disabled = i === 0; $('#next').disabled = i === slides.length - 1;
    $('#pet').src = `assets/img/${s.dataset.pet}.webp`;
    say(s.dataset.say, 500);
    const bai = /^bai-(\d)/.exec(s.dataset.id);
    if (bai) markSeen(+bai[1]);
    if (s.dataset.id === 'tong-ket') setTimeout(confetti, 500);
  }
  function markSeen(n) {
    const first = !seen.has(n);
    seen.add(n);
    $$('.note')[n - 1].classList.add('seen');
    $('#count').textContent = `Đã xem ${seen.size} / 6`;
    if (first && seen.size === 6) setTimeout(() => { confetti(); say('よくできました! Đủ sáu bông hoa đỏ.'); tone([523, 659, 784, 1047], 0.1, 'triangle'); }, 900);
  }
  function say(text, delay = 0) {
    const b = $('#bubble');
    clearTimeout(sayTimer);
    b.classList.remove('show');
    sayTimer = setTimeout(() => {
      b.textContent = text; b.classList.add('show');
      sayTimer = setTimeout(() => b.classList.remove('show'), 3800);
    }, delay);
  }
  const fromHash = () => Math.max(0, ids.indexOf(location.hash.slice(1)));
  addEventListener('hashchange', () => go(fromHash(), true));
  $('#prev').addEventListener('click', () => go(cur - 1));
  $('#next').addEventListener('click', () => go(cur + 1));
  $$('.note').forEach((p) => p.addEventListener('click', () => go(ids.indexOf('bai-' + p.dataset.n))));
  addEventListener('keydown', (e) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d || $('#pv').open) return;
    $('#lb').open ? show(at + d) : go(cur + d);
  });
  let sx = null, sy = 0;
  const book = $('#book');
  book.addEventListener('touchstart', (e) => {
    sx = e.target.closest('.drag, .tbl, .tree') ? null : e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true });
  book.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  /* sticker kéo thả */
  $$('.drag').forEach((el) => {
    let x = 0, y = 0, ox = 0, oy = 0;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('held');
      ox = e.clientX - x; oy = e.clientY - y; tone([740], 0, 'triangle');
    });
    el.addEventListener('pointermove', (e) => {
      if (!el.classList.contains('held')) return;
      x = e.clientX - ox; y = e.clientY - oy; el.style.transform = `translate(${x}px, ${y}px)`;
    });
    ['pointerup', 'pointercancel'].forEach((n) => el.addEventListener(n, () => { if (el.classList.contains('held')) tone([520], 0, 'triangle'); el.classList.remove('held'); }));
  });

  /* ảnh lớn và đọc báo cáo */
  const lb = $('#lb'), pv = $('#pv'), box = $('#pvPages');
  let set = [], at = 0, zoom = 1;
  function show(i) {
    at = (i + set.length) % set.length;
    const z = set[at];
    $('#lbImg').src = z.dataset.zoom; $('#lbImg').alt = z.dataset.cap;
    $('#lbCap').textContent = `${z.dataset.cap} (${at + 1}/${set.length})`;
  }
  $('#lbPrev').addEventListener('click', () => show(at - 1));
  $('#lbNext').addEventListener('click', () => show(at + 1));
  const setZoom = (z) => { zoom = Math.min(2, Math.max(0.6, z)); box.style.setProperty('--z', zoom); };
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'), z = e.target.closest('[data-zoom]'), r = e.target.closest('[data-read]');
    if (g) go(ids.indexOf(g.dataset.go));
    if (z) { set = $$('[data-zoom]', z.closest('.slide')); show(set.indexOf(z)); lb.showModal(); tone([600, 900]); }
    if (r) {
      const n = r.dataset.read;
      $('#pvTitle').textContent = `Báo cáo Bài ${n}`;
      $('#pvDl').href = `assets/pdf/bai-${n}.pdf`;
      $('#pvDl').setAttribute('download', `NguyenThuNga_26041998_Bai${n}.pdf`);
      box.innerHTML = window.PAGES[n].map(([w, h], i) => `<img src="assets/pages/b${n}-${i + 1}.webp" width="${w}" height="${h}" alt="Trang ${i + 1}" loading="lazy">`).join('');
      setZoom(1); pv.showModal(); box.scrollTop = 0; tone([600, 900]);
    }
    const d = e.target.closest('[data-close]') ? e.target.closest('dialog') : e.target.matches('dialog') ? e.target : null;
    if (d) d.close();
  });
  $('#pvIn').addEventListener('click', () => setZoom(zoom + 0.2));
  $('#pvOut').addEventListener('click', () => setZoom(zoom - 0.2));

  /* bạn hải cẩu và bướm */
  const flyer = $('#flyer');
  function fly() {
    flyer.classList.remove('go'); void flyer.offsetWidth; flyer.classList.add('go');
    tone([523, 659, 784, 1047], 0.09, 'triangle');
  }
  flyer.addEventListener('animationend', () => flyer.classList.remove('go'));
  const lines = ['きゅう~ Nhột quá!', 'がんばって! Cố lên nha.', 'Cho mình xin miếng mochi.', 'かわいい! Bạn dễ thương ghê.', 'Kéo thử mấy cái sticker đi.'];
  let pokes = 0;
  $('#buddyBtn').addEventListener('click', () => {
    const b = $('#buddy');
    b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop');
    say(lines[pokes % lines.length]); tone([880, 1175], 0.08, 'triangle');
    if (++pokes % 3 === 0) fly();
  });

  /* omikuji */
  const omi = $('.omi'), slip = $('#slip');
  const luck = [['大吉', 'Đại cát: deadline nào cũng xong sớm.'], ['中吉', 'Trung cát: ôn đúng phần sẽ thi.'], ['小吉', 'Tiểu cát: nhớ thêm được mười chữ Kanji.'], ['吉', 'Cát: làm nhóm gặp toàn bạn chăm.'], ['大吉', 'Đại cát: JLPT qua trong tầm tay.']];
  let drawing = false;
  $('#omi').addEventListener('click', () => {
    if (drawing) return;
    drawing = true;
    omi.classList.remove('drawn', 'shake'); void omi.offsetWidth; omi.classList.add('shake');
    slip.textContent = 'Đang lắc…'; tone([300, 340, 300, 340, 300], 0.11, 'square');
    setTimeout(() => {
      const [k, t] = luck[(Math.random() * luck.length) | 0];
      omi.classList.add('drawn');
      slip.innerHTML = `<b lang="ja">${k}</b>${t}`;
      slip.classList.remove('new'); void slip.offsetWidth; slip.classList.add('new');
      confetti(); tone([784, 988, 1319], 0.1, 'triangle'); drawing = false;
    }, calm ? 0 : 750);
  });

  /* thẻ nghiêng theo chuột */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm) {
    $$('.tilt, .note').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(700px) rotateX(${-y * 9}deg) rotateY(${x * 11}deg)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  }

  /* hạt: cánh hoa anh đào rơi, vệt lấp lánh, nổ tim, pháo giấy */
  const cv = $('#fx'), cx = cv.getContext('2d');
  const COLORS = ['#ff9dbd', '#ffc4d6', '#ffd45e', '#8fd0f7'];
  let W = 0, H = 0, parts = [], raf = 0, last = 0;
  function size() {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    W = innerWidth; H = innerHeight;
    cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
  }
  addEventListener('resize', size); size();
  function add(p) {
    if (calm || parts.length > 240) return;
    parts.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 1, fade: 0.8, r: 6, a: 0, va: 0, k: 'star', c: COLORS[(Math.random() * 4) | 0] }, p));
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function shape(p) {
    const r = p.r;
    cx.beginPath();
    if (p.k === 'heart') {
      cx.moveTo(0, r * 0.8);
      cx.bezierCurveTo(-r * 1.5, -r * 0.2, -r * 0.7, -r * 1.3, 0, -r * 0.45);
      cx.bezierCurveTo(r * 0.7, -r * 1.3, r * 1.5, -r * 0.2, 0, r * 0.8);
    } else if (p.k === 'star') {
      for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.38 : r, t = (i * Math.PI) / 4; cx.lineTo(Math.cos(t) * q, Math.sin(t) * q); }
    } else if (p.k === 'petal') {
      cx.moveTo(0, r);
      cx.bezierCurveTo(-r * 1.1, r * 0.3, -r * 0.8, -r, -r * 0.2, -r * 0.9);
      cx.lineTo(0, -r * 0.55); cx.lineTo(r * 0.2, -r * 0.9);
      cx.bezierCurveTo(r * 0.8, -r, r * 1.1, r * 0.3, 0, r);
    } else {
      cx.rect(-r * 0.6, -r * 0.35, r * 1.2, r * 0.7);
    }
    cx.closePath();
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    cx.clearRect(0, 0, W, H);
    parts = parts.filter((p) => (p.life -= dt * p.fade) > 0 && p.y < H + 30);
    for (const p of parts) {
      p.vy += p.g * dt; p.x += p.vx * dt + (p.k === 'petal' ? Math.sin(p.a) * 0.4 : 0); p.y += p.vy * dt; p.a += p.va * dt;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a);
      if (p.k === 'petal') cx.scale(1, 0.45 + Math.abs(Math.cos(p.a * 1.7)) * 0.55);
      cx.globalAlpha = Math.min(1, p.life * 1.6);
      shape(p); cx.fillStyle = p.c; cx.fill();
      cx.restore();
    }
    raf = parts.length ? requestAnimationFrame(tick) : 0;
  }
  let trail = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.timeStamp - trail < 45) return;
    trail = e.timeStamp;
    add({ x: e.clientX + 8, y: e.clientY + 10, vx: Math.random() * 40 - 20, vy: 20 + Math.random() * 30, r: 3 + Math.random() * 4, fade: 1.6, va: 3 });
  }, { passive: true });
  addEventListener('pointerdown', (e) => {
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2, v = 90 + Math.random() * 90;
      add({ x: e.clientX, y: e.clientY, vx: Math.cos(t) * v, vy: Math.sin(t) * v, g: 220, r: 5 + Math.random() * 4, k: i % 2 ? 'heart' : 'petal', va: 4, fade: 1.1 });
    }
  });
  function confetti() {
    for (let i = 0; i < 90; i++) add({ x: Math.random() * W, y: -Math.random() * 40, vx: Math.random() * 80 - 40, vy: 80 + Math.random() * 160, g: 90, r: 5 + Math.random() * 5, k: ['bit', 'heart', 'petal'][i % 3], va: Math.random() * 8 - 4, fade: 0.28 });
  }
  if (!calm) setInterval(() => {
    if (!document.hidden) add({ x: Math.random() * W, y: -12, vx: Math.random() * 30 - 5, vy: 35 + Math.random() * 35, r: 6 + Math.random() * 6, k: 'petal', c: Math.random() < 0.5 ? '#ff9dbd' : '#ffc4d6', va: 1 + Math.random() * 2, fade: 0.09 });
  }, 650);

  go(fromHash(), true);
})();
