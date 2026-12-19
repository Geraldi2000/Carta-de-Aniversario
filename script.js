/* =========================================================
   O conteúdo da carta fica no arquivo dados.js.
   Para editar, abra o editar.html no navegador.
   ========================================================= */
const PREVIA = new URLSearchParams(location.search).has('previa');

function loadData() {
  if (PREVIA) {
    try {
      const p = JSON.parse(localStorage.getItem('aniversario-previa'));
      if (p) return p;
    } catch (e) { /* usa o dados.js */ }
  }
  return window.DADOS || {};
}

const CONFIG = Object.assign({
  chamada: 'Tem uma surpresa de aniversário pra você…',
  nome: '',
  topo: '',
  titulo: 'Feliz Aniversário',
  mensagem: [],
  assinatura: '',
  fotos: [],
  musica: ''
}, loadData());

/* =========================================================
   Daqui pra baixo não precisa mexer
   ========================================================= */
const $ = (id) => document.getElementById(id);
const intro = $('intro');
const envelope = $('envelope');
const seal = $('seal');
const hint = $('hint');
const letterView = $('letter');
const music = $('music');
const musicBtn = $('musicBtn');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

let opened = false;

/* ---------- Monta o conteúdo ---------- */
function build() {
  $('chamada').textContent = CONFIG.chamada;
  $('toName').textContent = CONFIG.nome;
  $('toLine').hidden = !CONFIG.nome;
  $('kicker').textContent = CONFIG.topo;
  $('name').textContent = CONFIG.nome;
  $('signature').textContent = CONFIG.assinatura;

  // título letra por letra
  const title = $('title');
  title.innerHTML = '';
  [...CONFIG.titulo].forEach((c, i) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.textContent = c === ' ' ? ' ' : c;
    s.style.animationDelay = (0.9 + i * 0.06) + 's';
    title.appendChild(s);
  });

  // fotos
  const photos = $('photos');
  photos.innerHTML = '';
  photos.hidden = !CONFIG.fotos.length;
  photos.dataset.count = CONFIG.fotos.length;
  CONFIG.fotos.forEach((f, i) => {
    const fig = document.createElement('figure');
    fig.className = 'polaroid';
    fig.style.setProperty('--r', (i % 2 ? 1 : -1) * (2 + Math.random() * 4) + 'deg');

    const img = new Image();
    img.alt = f.legenda || '';
    img.loading = 'lazy';
    img.src = f.src;
    img.onerror = () => {
      const ph = document.createElement('div');
      ph.className = 'ph';
      ph.innerHTML = '<span><b>📷</b>Foto não encontrada</span>';
      img.replaceWith(ph);
      fig.dataset.missing = '1';
    };

    const cap = document.createElement('figcaption');
    cap.textContent = f.legenda || '';

    fig.append(img, cap);
    fig.addEventListener('click', () => openLightbox(fig, f));
    fig.addEventListener('animationend', () => fig.classList.add('settled'));
    photos.appendChild(fig);
  });

  // mensagem
  const msg = $('message');
  msg.innerHTML = '';
  CONFIG.mensagem.forEach((t) => {
    const p = document.createElement('p');
    p.className = 'reveal';
    p.textContent = t;
    msg.appendChild(p);
  });

  if (CONFIG.musica) music.src = CONFIG.musica;
}

/* ---------- Envelope acompanha o mouse/dedo ---------- */
function tilt(e) {
  if (opened) return;
  const x = e.clientX / innerWidth - 0.5;
  const y = e.clientY / innerHeight - 0.5;
  envelope.style.setProperty('--ry', (x * 28).toFixed(2) + 'deg');
  envelope.style.setProperty('--rx', (-y * 22).toFixed(2) + 'deg');
}
addEventListener('pointermove', tilt);

if (window.DeviceOrientationEvent) {
  addEventListener('deviceorientation', (e) => {
    if (opened || e.gamma == null) return;
    envelope.style.setProperty('--ry', Math.max(-25, Math.min(25, e.gamma)) + 'deg');
    envelope.style.setProperty('--rx', Math.max(-20, Math.min(20, (e.beta - 45) * -0.5)) + 'deg');
  });
}

/* ---------- Abrir a carta ---------- */
function openLetter() {
  if (opened) return;
  opened = true;
  envelope.style.setProperty('--rx', '0deg');
  envelope.style.setProperty('--ry', '0deg');

  seal.classList.add('broken');
  intro.classList.add('opening');
  hint.classList.add('hide');

  const r = seal.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, 40, true);

  setTimeout(() => envelope.classList.add('open'), 350);
  setTimeout(() => {
    const e = envelope.getBoundingClientRect();
    burst(e.left + e.width / 2, e.top, 140);
  }, 1300);
  setTimeout(() => intro.classList.add('zoom'), 2700);
  setTimeout(showLetter, 3350);

  if (CONFIG.musica) {
    music.play().then(() => {
      musicBtn.hidden = false;
      musicBtn.classList.add('playing');
    }).catch(() => { musicBtn.hidden = false; });
  }
}

seal.addEventListener('click', (e) => { e.stopPropagation(); openLetter(); });
envelope.addEventListener('click', openLetter);

function showLetter() {
  intro.classList.add('gone');
  letterView.classList.add('show');
  letterView.setAttribute('aria-hidden', 'false');
  scrollTo(0, 0);
  history.pushState({ carta: true }, '');

  rain(160);

  document.querySelectorAll('.polaroid').forEach((p, i) => {
    p.style.setProperty('--d', (2.3 + i * 0.18) + 's');
    p.classList.add('in');
  });

  // revela os parágrafos conforme rola a página
  setTimeout(() => {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.15 });
    document.querySelectorAll('.reveal').forEach((el, i) => {
      el.style.transitionDelay = (i * 0.15) + 's';
      io.observe(el);
    });
  }, 2600);
}

/* ---------- Voltar ao envelope ---------- */
function closeLetter() {
  closeLightbox();
  letterView.classList.remove('show');
  letterView.setAttribute('aria-hidden', 'true');
  intro.classList.remove('gone', 'zoom', 'opening');
  envelope.classList.remove('open');
  seal.classList.remove('broken');
  hint.classList.remove('hide');
  build();
  scrollTo(0, 0);
  opened = false;
}

function goBack() {
  if (history.state && history.state.carta) history.back(); // dispara o popstate
  else closeLetter();
}

$('replay').addEventListener('click', goBack);
$('backBtn').addEventListener('click', goBack);
// botão "voltar" do navegador / do celular
addEventListener('popstate', () => {
  if (letterView.classList.contains('show')) closeLetter();
});

/* ---------- Lightbox ---------- */
const lightbox = $('lightbox');
function openLightbox(fig, f) {
  if (fig.dataset.missing) return;
  $('lightboxImg').src = f.src;
  $('lightboxCap').textContent = f.legenda || '';
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
}
function closeLightbox() {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
}
lightbox.addEventListener('click', closeLightbox);
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLightbox();
  if ((e.key === 'Enter' || e.key === ' ') && !opened && document.activeElement === document.body) {
    e.preventDefault();
    openLetter();
  }
});

/* ---------- Música ---------- */
musicBtn.addEventListener('click', () => {
  if (music.paused) { music.play(); musicBtn.classList.add('playing'); }
  else { music.pause(); musicBtn.classList.remove('playing'); }
});

/* =========================================================
   Céu estrelado + luzes desfocadas
   ========================================================= */
const sky = $('stars');
const sctx = sky.getContext('2d');
let stars = [];
let bokeh = [];
let W = 0, H = 0, DPR = 1;

function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth;
  H = innerHeight;
  [sky, confettiCanvas].forEach((c) => {
    c.width = W * DPR;
    c.height = H * DPR;
  });
  sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  cctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  const n = Math.round((W * H) / 5500);
  stars = Array.from({ length: n }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: Math.random() * 1.3 + 0.2,
    p: Math.random() * Math.PI * 2,
    s: 0.6 + Math.random() * 1.8
  }));
  const colors = ['226,191,122', '232,120,140', '160,140,255', '255,210,170'];
  bokeh = Array.from({ length: 16 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    r: 30 + Math.random() * 90,
    vy: 0.08 + Math.random() * 0.25,
    vx: (Math.random() - 0.5) * 0.15,
    c: colors[Math.floor(Math.random() * colors.length)],
    a: 0.04 + Math.random() * 0.08
  }));
}

function drawSky(t) {
  sctx.clearRect(0, 0, W, H);
  for (const b of bokeh) {
    if (!reduceMotion) {
      b.y -= b.vy;
      b.x += b.vx;
      if (b.y < -b.r) { b.y = H + b.r; b.x = Math.random() * W; }
    }
    const g = sctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, `rgba(${b.c},${b.a})`);
    g.addColorStop(1, `rgba(${b.c},0)`);
    sctx.fillStyle = g;
    sctx.beginPath();
    sctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    sctx.fill();
  }
  for (const s of stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(s.p + (t / 1000) * s.s));
    sctx.fillStyle = `rgba(255,245,225,${a})`;
    sctx.beginPath();
    sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    sctx.fill();
  }
  requestAnimationFrame(drawSky);
}

/* =========================================================
   Confete
   ========================================================= */
const confettiCanvas = $('confetti');
const cctx = confettiCanvas.getContext('2d');
const COLORS = ['#e2bf7a', '#f6d98f', '#d2424f', '#f28fa0', '#ffffff', '#a58cff', '#7fd6c2'];
let parts = [];
let running = false;

function makePart(x, y, vx, vy, small) {
  return {
    x, y, vx, vy,
    w: small ? 4 + Math.random() * 3 : 6 + Math.random() * 6,
    h: small ? 4 + Math.random() * 3 : 9 + Math.random() * 8,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    tilt: Math.random() * Math.PI,
    c: COLORS[Math.floor(Math.random() * COLORS.length)],
    round: Math.random() < 0.3
  };
}

function burst(x, y, n, small = false) {
  if (reduceMotion) n = Math.round(n / 4);
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3;
    const sp = (small ? 4 : 7) + Math.random() * (small ? 5 : 11);
    parts.push(makePart(x, y, Math.cos(ang) * sp, Math.sin(ang) * sp, small));
  }
  startConfetti();
}

function rain(n) {
  if (reduceMotion) n = Math.round(n / 4);
  for (let i = 0; i < n; i++) {
    const p = makePart(Math.random() * W, -20 - Math.random() * H * 0.8,
      (Math.random() - 0.5) * 2, 1 + Math.random() * 2);
    parts.push(p);
  }
  startConfetti();
}

function startConfetti() {
  if (running) return;
  running = true;
  requestAnimationFrame(stepConfetti);
}

function stepConfetti() {
  cctx.clearRect(0, 0, W, H);
  for (const p of parts) {
    p.vy += 0.22;
    p.vx *= 0.985;
    p.vy = Math.min(p.vy, 5.5);
    p.x += p.vx + Math.sin(p.tilt) * 0.6;
    p.y += p.vy;
    p.rot += p.vr;
    p.tilt += 0.05;

    cctx.save();
    cctx.translate(p.x, p.y);
    cctx.rotate(p.rot);
    cctx.scale(1, Math.cos(p.tilt));
    cctx.fillStyle = p.c;
    if (p.round) {
      cctx.beginPath();
      cctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
      cctx.fill();
    } else {
      cctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    }
    cctx.restore();
  }
  parts = parts.filter((p) => p.y < H + 30);
  if (parts.length) requestAnimationFrame(stepConfetti);
  else { running = false; cctx.clearRect(0, 0, W, H); }
}

/* =========================================================
   Balões subindo ao fundo
   ========================================================= */
function makeBalloons() {
  const box = $('balloons');
  const cores = ['#e2bf7a', '#e8788c', '#8f7cf0', '#6cc7b4', '#f2a65a', '#e2bf7a'];
  const n = innerWidth < 600 ? 6 : 10;
  for (let i = 0; i < n; i++) {
    const b = document.createElement('span');
    b.className = 'balloon';
    b.style.setProperty('--c', cores[i % cores.length]);
    b.style.setProperty('--s', (34 + Math.random() * 30) + 'px');
    b.style.setProperty('--t', (16 + Math.random() * 14) + 's');
    b.style.setProperty('--d', (-Math.random() * 30) + 's');
    b.style.setProperty('--x', ((Math.random() - 0.5) * 160) + 'px');
    b.style.left = (Math.random() * 96) + '%';
    box.appendChild(b);
  }
}

/* ---------- Início ---------- */
addEventListener('resize', resize);
resize();
build();
if (!reduceMotion) makeBalloons();
if (PREVIA) $('previaTag').hidden = false;
requestAnimationFrame(drawSky);
