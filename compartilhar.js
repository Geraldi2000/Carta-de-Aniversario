/* =========================================================
   Compartilhar no Instagram
   Gera uma imagem no tamanho do Story (1080 x 1920) com o
   título, o nome, a primeira foto e um trecho da mensagem.
   O link clicável é colocado no Story com a figurinha "Link".
   ========================================================= */

const GOLD = '#e2bf7a';
const GOLD_DEEP = '#b8873c';
const CREAM = '#fbf6ec';
const INK = '#3a2a2c';
const FESTA = ['#e2bf7a', '#f6d98f', '#e8788c', '#ffffff', '#a58cff', '#7fd6c2', '#f2a65a'];

function siteUrl() {
  return location.origin + location.pathname.replace(/index\.html$/, '');
}

function fontsReady() {
  return Promise.all([
    document.fonts.load('150px "Great Vibes"'),
    document.fonts.load('700 100px "Dancing Script"'),
    document.fonts.load('italic 46px "Cormorant Garamond"'),
    document.fonts.load('600 40px "Cormorant Garamond"')
  ]).catch(() => {});
}

function loadImg(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// número "aleatório" que se repete igual a cada vez (a imagem não muda a cada clique)
function seeded(seed) {
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
}

/* ---------- Peças de desenho ---------- */
function drawBackground(ctx, w, h, rnd) {
  const g = ctx.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, Math.max(w, h) * 0.85);
  g.addColorStop(0, '#2d2150');
  g.addColorStop(0.55, '#17122d');
  g.addColorStop(1, '#08070f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // luzes desfocadas
  for (let i = 0; i < 7; i++) {
    const x = rnd() * w, y = rnd() * h, r = 80 + rnd() * 200;
    const c = ['226,191,122', '232,120,140', '160,140,255'][i % 3];
    const b = ctx.createRadialGradient(x, y, 0, x, y, r);
    b.addColorStop(0, `rgba(${c},0.12)`);
    b.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = b;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // estrelas
  for (let i = 0; i < (w * h) / 6000; i++) {
    ctx.fillStyle = `rgba(255,245,225,${0.25 + rnd() * 0.7})`;
    ctx.beginPath();
    ctx.arc(rnd() * w, rnd() * h, rnd() * 2 + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawConfetti(ctx, w, h, n, rnd, avoid) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h;
    const zonas = [].concat(avoid || []);
    if (zonas.some((z) => x > z.x && x < z.x + z.w && y > z.y && y < z.y + z.h)) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rnd() * Math.PI);
    ctx.fillStyle = FESTA[Math.floor(rnd() * FESTA.length)];
    ctx.globalAlpha = 0.85;
    const s = (w / 1080) * (8 + rnd() * 10);
    if (rnd() < 0.3) {
      ctx.beginPath();
      ctx.arc(0, 0, s / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-s / 2, -s * 0.7, s, s * 1.4);
    }
    ctx.restore();
  }
}

function drawBalloon(ctx, x, y, s, color) {
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.62);
  ctx.bezierCurveTo(x - s * 0.15, y + s * 1.1, x + s * 0.15, y + s * 1.4, x, y + s * 1.9);
  ctx.stroke();
  const g = ctx.createRadialGradient(x - s * 0.15, y - s * 0.2, s * 0.05, x, y, s * 0.6);
  g.addColorStop(0, 'rgba(255,255,255,.7)');
  g.addColorStop(0.25, color);
  g.addColorStop(1, color);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.5, s * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEnvelope(ctx, cx, cy, w) {
  const h = w * 0.63, x = cx - w / 2, y = cy - h / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = w * 0.08;
  ctx.shadowOffsetY = w * 0.04;
  ctx.fillStyle = '#efdfbf';
  roundRect(ctx, x, y, w, h, w * 0.02);
  ctx.fill();
  ctx.restore();

  // bolso
  const tri = (pts, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fill();
  };
  tri([[x, y], [cx, y + h * 0.54], [x, y + h]], '#ead6ad');
  tri([[x + w, y], [cx, y + h * 0.54], [x + w, y + h]], '#ead6ad');
  tri([[x, y + h], [cx, y + h * 0.46], [x + w, y + h]], '#f6ead1');
  // aba
  tri([[x, y], [x + w, y], [cx, y + h * 0.56]], '#f3e4c6');
  ctx.strokeStyle = 'rgba(120,90,50,.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(cx, y + h * 0.56); ctx.lineTo(x + w, y);
  ctx.stroke();

  // selo dourado com bolo
  const r = w * 0.085, sy = y + h * 0.56;
  const sg = ctx.createRadialGradient(cx - r * 0.3, sy - r * 0.35, r * 0.1, cx, sy, r);
  sg.addColorStop(0, '#fbe7b0');
  sg.addColorStop(0.45, GOLD);
  sg.addColorStop(1, '#a9792f');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(cx, sy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6a4718';
  ctx.lineWidth = r * 0.09;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const u = r / 13;
  roundRect(ctx, cx - 8 * u, sy - 1 * u, 16 * u, 9 * u, 2 * u);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, sy - 1 * u); ctx.lineTo(cx, sy - 5 * u);
  ctx.stroke();
  ctx.fillStyle = '#6a4718';
  ctx.beginPath();
  ctx.ellipse(cx, sy - 7 * u, 1.3 * u, 2 * u, 0, 0, Math.PI * 2);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitFont(ctx, text, family, max, maxWidth) {
  let size = max;
  do {
    ctx.font = family.replace('{s}', size);
    size -= 4;
  } while (ctx.measureText(text).width > maxWidth && size > 20);
}

function wrap(ctx, text, maxWidth, maxLines) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = test;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  const usedAll = lines.join(' ').length >= text.length - 1;
  if (!usedAll) lines[lines.length - 1] = lines[lines.length - 1].replace(/[\s,.;:!?]*\S*$/, '') + '…';
  return lines;
}

function firstSentence(text) {
  if (!text) return '';
  const m = text.match(/^.*?[.!?](\s|$)/);
  return (m ? m[0] : text).trim();
}

/* ---------- Imagem do Story (1080 x 1920) ---------- */
async function gerarStory(indice = 0) {
  await fontsReady();
  const W = 1080, H = 1920;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const rnd = seeded(7);

  drawBackground(ctx, W, H, rnd);
  drawBalloon(ctx, 120, 300, 110, '#e8788c');
  drawBalloon(ctx, 970, 250, 95, '#8f7cf0');
  drawBalloon(ctx, 1010, 1330, 80, '#6cc7b4');
  drawBalloon(ctx, 80, 1450, 70, GOLD);

  const escolhida = CONFIG.fotos[indice] || null; // null = sem foto (mostra o envelope)
  const foto = escolhida ? await loadImg(escolhida.src) : null;
  const area = { x: 170, y: 600, w: 740, h: 840 };
  drawConfetti(ctx, W, H, 70, rnd, [area, { x: 40, y: 150, w: 1000, h: 420 }, { x: 60, y: 1480, w: 960, h: 300 }]);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // linha pequena do topo
  if (CONFIG.topo) {
    ctx.fillStyle = GOLD;
    ctx.font = '600 34px "Cormorant Garamond", serif';
    ctx.letterSpacing = '10px';
    ctx.fillText(CONFIG.topo.toUpperCase(), W / 2, 230);
    ctx.letterSpacing = '0px';
  }

  // título
  ctx.fillStyle = CREAM;
  ctx.shadowColor = 'rgba(226,191,122,.45)';
  ctx.shadowBlur = 30;
  fitFont(ctx, CONFIG.titulo, '{s}px "Great Vibes", cursive', 150, 940);
  ctx.fillText(CONFIG.titulo, W / 2, 400);
  ctx.shadowBlur = 0;

  // nome
  if (CONFIG.nome) {
    const g = ctx.createLinearGradient(W / 2 - 300, 0, W / 2 + 300, 0);
    g.addColorStop(0, GOLD_DEEP);
    g.addColorStop(0.5, '#f3d590');
    g.addColorStop(1, GOLD_DEEP);
    ctx.fillStyle = g;
    fitFont(ctx, CONFIG.nome, '700 {s}px "Dancing Script", cursive', 110, 900);
    ctx.fillText(CONFIG.nome, W / 2, 530);
  }

  // foto em polaroid (ou o envelope, se não tiver foto)
  const cy = area.y + area.h / 2;
  if (foto) {
    ctx.save();
    ctx.translate(W / 2, cy);
    ctx.rotate(-0.045);
    ctx.shadowColor = 'rgba(0,0,0,.55)';
    ctx.shadowBlur = 50;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#fff';
    const pw = 640, ph = 760;
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.shadowColor = 'transparent';
    const s = 590;
    const k = Math.max(s / foto.width, s / foto.height);
    const sw = s / k, sh = s / k;
    ctx.drawImage(foto, (foto.width - sw) / 2, (foto.height - sh) / 2, sw, sh, -s / 2, -ph / 2 + 25, s, s);
    const legenda = escolhida.legenda;
    if (legenda) {
      ctx.fillStyle = INK;
      fitFont(ctx, legenda, '500 {s}px "Dancing Script", cursive', 52, 560);
      ctx.fillText(legenda, 0, ph / 2 - 55);
    }
    // fita adesiva
    ctx.rotate(-0.04);
    ctx.fillStyle = 'rgba(226,191,122,.6)';
    ctx.fillRect(-120, -ph / 2 - 22, 240, 50);
    ctx.restore();
  } else {
    drawEnvelope(ctx, W / 2, cy, 760);
  }

  // trecho da mensagem
  const trecho = firstSentence(CONFIG.mensagem[0]);
  let y = 1560;
  if (trecho) {
    ctx.fillStyle = 'rgba(245,236,223,.92)';
    ctx.font = 'italic 48px "Cormorant Garamond", serif';
    const lines = wrap(ctx, '“' + trecho + '”', 880, 3);
    lines.forEach((l, i) => ctx.fillText(l, W / 2, y + i * 62));
    y += lines.length * 62 + 40;
  }

  // chamada para o link
  ctx.font = '600 38px "Cormorant Garamond", serif';
  const txt = '✉  Abra a carta completa no link';
  const tw = ctx.measureText(txt).width + 80;
  const by = Math.max(y, 1700);
  ctx.strokeStyle = 'rgba(226,191,122,.7)';
  ctx.lineWidth = 2;
  roundRect(ctx, W / 2 - tw / 2, by - 52, tw, 76, 38);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.fillText(txt, W / 2, by);

  return c;
}

/* ---------- Imagem de capa do link (1200 x 630) ----------
   Aparece quando o link é enviado no Direct, WhatsApp etc.
   Não mostra nome nem foto, para não revelar a surpresa. */
async function gerarCapa() {
  await fontsReady();
  const W = 1200, H = 630;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const rnd = seeded(3);

  drawBackground(ctx, W, H, rnd);
  drawConfetti(ctx, W, H, 45, rnd, [{ x: 40, y: 120, w: 520, h: 400 }, { x: 590, y: 180, w: 590, h: 380 }]);
  drawBalloon(ctx, 1110, 120, 70, '#e8788c');
  drawBalloon(ctx, 640, 90, 50, '#8f7cf0');
  drawEnvelope(ctx, 310, 330, 470);

  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '600 26px "Cormorant Garamond", serif';
  ctx.letterSpacing = '8px';
  ctx.fillText('VOCÊ RECEBEU UMA CARTA', 620, 230);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = CREAM;
  ctx.shadowColor = 'rgba(226,191,122,.45)';
  ctx.shadowBlur = 24;
  ctx.font = '110px "Great Vibes", cursive';
  ctx.fillText('Feliz', 620, 350);
  ctx.fillText('Aniversário', 620, 455);
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(245,236,223,.8)';
  ctx.font = 'italic 34px "Cormorant Garamond", serif';
  ctx.fillText('Toque para abrir a surpresa', 625, 530);
  return c;
}

/* ---------- Janela de compartilhar ---------- */
const shareBox = $('share');
let storyFile = null;
let storyUrl = '';

let fotoEscolhida = 0;
let geracao = 0;

// miniaturas para escolher a foto do Story
function montarEscolha() {
  const box = $('sharePick');
  const lista = $('sharePickList');
  lista.innerHTML = '';
  box.hidden = !CONFIG.fotos.length;
  if (fotoEscolhida >= CONFIG.fotos.length) fotoEscolhida = 0;

  const opcoes = CONFIG.fotos.map((f, i) => ({ i, src: f.src, nome: f.legenda || 'Foto ' + (i + 1) }));
  opcoes.push({ i: -1, src: null, nome: 'Sem foto (só o envelope)' });

  opcoes.forEach((o) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pick' + (o.i === fotoEscolhida ? ' active' : '');
    b.title = o.nome;
    b.setAttribute('aria-label', o.nome);
    b.setAttribute('aria-pressed', o.i === fotoEscolhida);
    if (o.src) {
      const img = document.createElement('img');
      img.src = o.src;
      img.alt = '';
      b.appendChild(img);
    } else {
      b.classList.add('pick-none');
      b.textContent = '✉';
    }
    b.addEventListener('click', () => {
      if (fotoEscolhida === o.i) return;
      fotoEscolhida = o.i;
      montarEscolha();
      atualizarStory();
    });
    lista.appendChild(b);
  });
}

async function atualizarStory() {
  const minha = ++geracao;
  $('shareLoading').hidden = false;
  $('shareImg').classList.add('loading');
  $('shareNative').disabled = true;
  $('shareDownload').disabled = true;

  const canvas = await gerarStory(fotoEscolhida);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
  if (minha !== geracao) return; // trocou de foto enquanto gerava

  storyFile = new File([blob], 'feliz-aniversario-story.jpg', { type: 'image/jpeg' });
  if (storyUrl) URL.revokeObjectURL(storyUrl);
  storyUrl = URL.createObjectURL(blob);
  $('shareImg').src = storyUrl;
  $('shareImg').classList.remove('loading');
  $('shareLoading').hidden = true;
  $('shareNative').hidden = !(navigator.canShare && navigator.canShare({ files: [storyFile] }));
  $('shareNative').disabled = false;
  $('shareDownload').disabled = false;
}

function abrirCompartilhar() {
  shareBox.classList.add('open');
  shareBox.setAttribute('aria-hidden', 'false');
  $('shareImg').removeAttribute('src');
  $('shareNative').hidden = true;
  montarEscolha();
  atualizarStory();
}

function fecharCompartilhar() {
  shareBox.classList.remove('open');
  shareBox.setAttribute('aria-hidden', 'true');
}

async function copiarLink(btn) {
  const url = siteUrl();
  try {
    await navigator.clipboard.writeText(url);
    btn.textContent = 'Link copiado ✓';
  } catch (e) {
    prompt('Copie o link do site:', url);
  }
  setTimeout(() => { btn.textContent = 'Copiar link'; }, 2500);
}

$('shareOpen').addEventListener('click', abrirCompartilhar);
$('shareClose').addEventListener('click', fecharCompartilhar);
shareBox.addEventListener('click', (e) => { if (e.target === shareBox) fecharCompartilhar(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharCompartilhar(); });

$('shareCopy').addEventListener('click', (e) => copiarLink(e.currentTarget));

$('shareDownload').addEventListener('click', () => {
  if (!storyUrl) return;
  const a = document.createElement('a');
  a.href = storyUrl;
  a.download = storyFile.name;
  a.click();
});

$('shareNative').addEventListener('click', async () => {
  if (!storyFile) return;
  // copia o link antes, para colar na figurinha "Link" do Story
  try {
    await navigator.clipboard.writeText(siteUrl());
    $('shareCopy').textContent = 'Link copiado ✓';
  } catch (e) { /* segue sem copiar */ }
  try {
    await navigator.share({ files: [storyFile] });
  } catch (e) { /* cancelado */ }
});
