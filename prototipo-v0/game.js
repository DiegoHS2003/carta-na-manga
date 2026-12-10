// =====================================================================
//  CARTA NA MANGA — v0.2 (protótipo: você contra 7 bots)
//  Fluxo: home → montagem em turnos (11 rodadas × 8 técnicos)
//         → Fase das Lendas (cada um aposta numa posição) → grupos → semi → final
// =====================================================================
'use strict';

// ---------------- utilidades ----------------
const ri = n => Math.floor(Math.random() * n);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[ri(arr.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = ri(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const poisson = l => { const L = Math.exp(-l); let k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; };
// mesmo slug do script ferramentas/baixar_fotos.py
const slug = s => s.replace(/\(.*?\)/g, '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

// ---------------- constantes do jogo ----------------
const POS_NAME = {
  GOL: 'Goleiro', LD: 'Lateral-direito', LE: 'Lateral-esquerdo', ZAG: 'Zagueiro', VOL: 'Volante',
  MC: 'Meia central', MEI: 'Meia', PE: 'Ponta-esquerda', PD: 'Ponta-direita', ATA: 'Atacante',
};
// Cada formação = linhas do campinho, de cima (ataque) para baixo (goleiro), da esquerda pra direita.
// A montagem segue de baixo pra cima: goleiro, defesa, meio, ataque.
const FORMACOES = {
  '4-3-3':   [['PE', 'ATA', 'PD'], ['MC', 'MEI'], ['VOL'], ['LE', 'ZAG', 'ZAG', 'LD'], ['GOL']],
  '4-2-3-1': [['ATA'], ['PE', 'MEI', 'PD'], ['VOL', 'VOL'], ['LE', 'ZAG', 'ZAG', 'LD'], ['GOL']],
  '4-4-2':   [['ATA', 'ATA'], ['PE', 'MC', 'MC', 'PD'], ['LE', 'ZAG', 'ZAG', 'LD'], ['GOL']],
  '3-5-2':   [['ATA', 'ATA'], ['MEI'], ['LE', 'MC', 'VOL', 'LD'], ['ZAG', 'ZAG', 'ZAG'], ['GOL']],
};
// (toda formação precisa somar 11)
const formationSlots = f => FORMACOES[f].flatMap((row, r) => row.map((pos, c) => ({ pos, row: r, col: c }))).reverse();
const BOT_NAMES = ['Zé Prancheta', 'Tio Retranca', 'Mister Chuveirinho', 'Professor Lindomar', 'Juninho Táticas', 'Dona Cotinha', 'Seu Bigode'];
const PICK_TIME = 15; // segundos pra você escolher na sua vez
const TICK_MS = 380;  // velocidade da partida (ms por minuto de jogo) → ~35s por jogo

const POSTURES = {
  ataque:     { n: 'Ataque',     ic: '⚔️', d: 'Vence o Equilíbrio' },
  equilibrio: { n: 'Equilíbrio', ic: '⚖️', d: 'Vence a Retranca' },
  retranca:   { n: 'Retranca',   ic: '🧱', d: 'Vence o Ataque (contra-ataque)' },
};
const BEATS = { ataque: 'equilibrio', equilibrio: 'retranca', retranca: 'ataque' };

// ---------------- jogadores ----------------
const PHOTOS = (typeof FOTOS !== 'undefined') ? FOTOS : {};
const PLAYERS = [];
for (const [club, str] of Object.entries(ELENCOS)) {
  str.split(',').forEach(t => {
    const [ps, name, ovr] = t.split(':');
    const poss = ps.split('/');
    PLAYERS.push({ id: PLAYERS.length, name: name.trim(), pos: poss[0], poss, ovr: +ovr, club });
  });
}
LENDAS.forEach(([name, ps, ovr, club]) => { const poss = ps.split('/'); PLAYERS.push({ id: PLAYERS.length, name, pos: poss[0], poss, ovr, club, legend: true }); });
const plays = (p, pos) => p.poss.includes(pos);
let fillerSeq = 100000;
const filler = pos => ({ id: fillerSeq++, name: 'Garoto da Base', pos, poss: [pos], ovr: 64, club: 'BASE', filler: true });
const photoOf = p => {
  if (p.legend || p.filler) return null;
  const f = PHOTOS[p.club + '-' + slug(p.name)];
  return f ? 'fotos/' + f.arquivo : null;
};

// ---------------- estado ----------------
let S = null;
let homeForm = '4-3-3';
let homeName = '';
const mgr = id => S.managers[id];
const me = () => S.managers[0];

function newManager(id, name, human, formation) {
  return { id, name, human, formation, slots: formationSlots(formation).map(x => ({ ...x, p: null })) };
}

// ---------------- força do time ----------------
function tier(o) { return o >= 80 ? 'ouro' : o >= 73 ? 'prata' : 'bronze'; }
function legendTier(o) { return o >= 88 ? 'lenda' : o >= 82 ? 'idolo' : 'folclorico'; }
const LEGEND_LABEL = { lenda: 'LENDA', idolo: 'ÍDOLO', folclorico: 'FOLCLÓRICO' };
function eff(s) { return s && s.p ? s.p.ovr : 0; }

function chem(m) {
  const cnt = {};
  m.slots.forEach(s => { if (s.p && !s.p.legend && !s.p.filler) cnt[s.p.club] = (cnt[s.p.club] || 0) + 1; });
  const list = []; let b = 0;
  for (const [club, n] of Object.entries(cnt)) {
    const x = n >= 7 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0;
    if (x) { b += x; list.push({ club, n, b: x }); }
  }
  return { b: Math.min(b, 4), list };
}

const W_ATT = { ATA: 3, PE: 2.5, PD: 2.5, MEI: 2.2, MC: 1.4, VOL: .6, LD: .6, LE: .6, ZAG: .2, GOL: 0 };
const W_DEF = { GOL: 3, ZAG: 2.5, LD: 1.5, LE: 1.5, VOL: 1.6, MC: 1, MEI: .5, PE: .3, PD: .3, ATA: .2 };
function ratings(m) {
  let a = 0, wa = 0, d = 0, wd = 0, all = 0, n = 0;
  for (const s of m.slots) {
    if (!s.p) continue;
    const o = eff(s);
    a += o * W_ATT[s.pos]; wa += W_ATT[s.pos];
    d += o * W_DEF[s.pos]; wd += W_DEF[s.pos];
    all += o; n++;
  }
  const bonus = chem(m).b;
  return { att: (wa ? a / wa : 60) + bonus, def: (wd ? d / wd : 60) + bonus, ovr: (n ? all / n : 0) + bonus };
}
const fmt = x => Math.round(x);
const myLegends = m => m.slots.filter(s => s.p && s.p.legend).map(s => s.p);

// =====================================================================
//  RENDER helpers
// =====================================================================
const app = () => document.getElementById('app');
function shortName(name) {
  const clean = name.replace(/\s*\(.*?\)/, '');
  return clean.length <= 11 ? clean : clean.split(' ').slice(-1)[0];
}
const SIL = `<svg class="sil" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="34" r="19"/><path d="M10 100c0-25 18-40 40-40s40 15 40 40z"/></svg>`;

function cardHTML(p, o = {}) {
  const c = CLUBS[p.club];
  const lt = p.legend ? legendTier(p.ovr) : null;
  const t = p.legend ? 'lg-' + lt : tier(p.ovr);
  const label = p.legend ? LEGEND_LABEL[lt] : { ouro: 'OURO', prata: 'PRATA', bronze: 'BRONZE' }[t];
  const ph = photoOf(p);
  const yr = p.legend ? ((p.name.match(/'(\d+)/) || [])[1] || '') : '';
  const nm = p.legend ? p.name.replace(/\s*'\d+/, '') : p.name.replace(/\s*\(.*?\)/, '');
  return `<div class="pc ${t} ${o.onclick ? 'click' : ''}" ${o.onclick ? `onclick="${o.onclick}"` : ''} style="--c1:${c.c1};--c2:${c.c2}">
    <div class="pc-bg"></div>
    ${yr ? `<div class="pc-year">'${yr}</div>` : ''}
    <div class="pc-photo">${SIL}${ph ? `<img src="${ph}" alt="${esc(nm)}" loading="lazy" onerror="this.remove()">` : ''}</div>
    <div class="pc-info"><div class="pc-ovr">${p.ovr}</div><div class="pc-pos">${o.pos || p.pos}</div>${p.poss.length > 1 ? `<div class="pc-alt">${p.poss.filter(x => x !== (o.pos || p.pos)).join('<br>')}</div>` : ''}<div class="pc-badge">${p.club === 'BASE' ? '⚽' : p.club}</div></div>
    <div class="pc-tier">${label}</div>
    <div class="pc-plate"><div class="pc-name">${esc(nm)}</div><div class="pc-sub">${p.legend ? `Lenda · ${esc(c.n)}` : esc(c.n)}</div></div>
    <div class="pc-shine"></div>
  </div>`;
}

function miniHTML(m, i, o = {}) {
  const s = m.slots[i];
  const hl = o.hl === i ? 'hl' : '';
  const can = o.click && (!o.filter || o.filter(s));
  const click = can ? `onclick="${o.click}(${m.id},${i})"` : '';
  if (!s.p) return `<div class="mini empty ${hl}"><span>${s.pos}</span></div>`;
  const c = CLUBS[s.p.club], ph = photoOf(s.p);
  const t = s.p.legend ? 'lg-' + legendTier(s.p.ovr) : tier(s.p.ovr);
  const mark = o.mark ? o.mark(s, i) : '';
  return `<div class="mini ${t} ${hl} ${mark} ${can ? 'click' : ''} ${o.filter && !can ? 'off' : ''}" ${click} style="--c1:${c.c1};--c2:${c.c2}" title="${esc(s.p.name)} · ${esc(c.n)} · joga de ${s.p.poss.join(', ')}">
    <div class="mini-ph">${SIL}${ph ? `<img src="${ph}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>
    <div class="mini-o">${s.p.ovr}</div><div class="mini-pos">${s.pos}</div>
    <div class="mini-n">${esc(shortName(s.p.name.replace(/\s*'\d+/, '')))}</div></div>`;
}

const PITCH_LINES = `<svg class="pitch-lines" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
  <rect x="3" y="3" width="94" height="134" rx="1"/><line x1="3" y1="70" x2="97" y2="70"/>
  <ellipse cx="50" cy="70" rx="13" ry="9"/><rect x="25" y="3" width="50" height="18"/><rect x="38" y="3" width="24" height="7"/>
  <rect x="25" y="119" width="50" height="18"/><rect x="38" y="130" width="24" height="7"/></svg>`;

function pitchHTML(m, o = {}) {
  const rows = [];
  m.slots.forEach((s, i) => { (rows[s.row] = rows[s.row] || [])[s.col] = i; });
  return `<div class="pitch">${PITCH_LINES}${rows.map(r => `<div class="prow">${r.map(i => miniHTML(m, i, o)).join('')}</div>`).join('')}</div>`;
}

function teamStatsHTML(m) {
  const r = ratings(m), ch = chem(m);
  const chs = ch.list.map(x => `<span class="pill" style="--c1:${CLUBS[x.club].c1};--c2:${CLUBS[x.club].c2}"><i></i>${CLUBS[x.club].n} ×${x.n} <b>+${x.b}</b></span>`).join('');
  return `<div class="stats">
    <div class="stat"><span>Geral</span><b>${fmt(r.ovr)}</b></div>
    <div class="stat"><span>Ataque</span><b>${fmt(r.att)}</b></div>
    <div class="stat"><span>Defesa</span><b>${fmt(r.def)}</b></div>
  </div>
  <div class="chem"><span class="muted small">🍲 Panela</span>${chs || '<span class="muted small">3+ jogadores do mesmo clube dão bônus</span>'}</div>`;
}

const LOGO = `<svg class="logo" viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="7" width="18" height="26" rx="3" transform="rotate(-14 15 20)" fill="#2bea8a"/><rect x="15" y="6" width="18" height="26" rx="3" transform="rotate(10 24 19)" fill="#ffc83d"/><text x="24" y="24" text-anchor="middle" font-size="12" font-weight="900" fill="#1a1200" transform="rotate(10 24 19)">★</text></svg>`;
function topbar() {
  const steps = [['draft', 'Montagem'], ['lendas', 'Lendas'], ['camp', 'Campeonato']];
  const cur = !S ? -1 : S.screen === 'draft' ? 0 : S.screen === 'lendas' ? 1 : 2;
  const st = S ? `<div class="stepper">${steps.map(([k, n], i) => `<span class="${i < cur ? 'done' : i === cur ? 'now' : ''}">${i < cur ? '✓' : i + 1} ${n}</span>`).join('<i></i>')}</div>` : '<span class="tag">v0.2 · você contra 7 bots</span>';
  return `<header class="topbar"><div class="brand">${LOGO}<span>CARTA NA <b>MANGA</b></span></div>${st}</header>`;
}

function teamTabs() {
  return `<div class="tabs">${S.managers.map(x => `<button class="${x.id === S.viewId ? 'sel' : ''}" onclick="viewTeam(${x.id})">${esc(x.human ? 'Meu time' : x.name)}</button>`).join('')}</div>`;
}
function teamPanel(hlIdx) {
  const v = mgr(S.viewId);
  return `<aside class="panel">${teamTabs()}
    <div class="team-head"><h3>${esc(v.name)}</h3><span class="tag">${v.formation}</span></div>
    ${pitchHTML(v, { hl: hlIdx(v) })}${teamStatsHTML(v)}</aside>`;
}

function render() {
  const fn = { home: renderHome, draft: renderDraft, lendas: renderLegends, hub: renderHub, live: renderLive, campeao: renderChampion }[S ? S.screen : 'home'];
  app().innerHTML = fn();
  const feed = document.querySelector('.feed'); if (feed) feed.scrollTop = 0;
}
function toast(msg) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1800);
}
function toggleFast() { S.fast = !S.fast; render(); }
function viewTeam(id) { S.viewId = id; render(); }
const fastBtn = () => `<button class="btn ghost sm" onclick="toggleFast()">${S.fast ? '🐢 Normal' : '⏩ Acelerar bots'}</button>`;

// =====================================================================
//  HOME
// =====================================================================
function renderHome() {
  const byName = n => PLAYERS.find(p => p.name === n);
  const showcase = [byName('Hulk'), byName('Arrascaeta'), byName("Imperador '09")].filter(Boolean);
  const forms = Object.keys(FORMACOES).map(f => `<button class="chip ${f === homeForm ? 'sel' : ''}" onclick="homeForm='${f}';render()">${f}</button>`).join('');
  return `${topbar()}
  <section class="hero">
    <div class="hero-text">
      <div class="kicker">⚽ Brasileirão · com a galera</div>
      <h1>CARTA NA <b>MANGA</b></h1>
      <p>Monte seu time com craques do Brasileirão, aposte numa <b>Lenda</b> e dispute o título contra os amigos.</p>
      <label class="field"><span>Nome do seu time</span>
        <input class="name" id="nome" maxlength="22" placeholder="ex: Diego FC" value="${esc(homeName)}" oninput="homeName=this.value"></label>
      <div class="field"><span>Formação</span><div class="row">${forms}</div></div>
      <button class="btn big" onclick="startGame()">Começar a montagem ▶</button>
    </div>
    <div class="fan">${showcase.map(p => cardHTML(p)).join('')}</div>
  </section>
  <section class="steps">
    <div class="step"><b>1</b><h3>Monte</h3><p>Um técnico por vez, em ordem de cobra. Na sua vez aparecem 3 cartas e você tem ${PICK_TIME}s. Enquanto espera, veja o que os rivais estão montando.</p></div>
    <div class="step"><b>2</b><h3>Aposte numa lenda</h3><p>Escolha uma posição e vêm 3 lendas do Brasileirão. Pode vir um <span class="t-lenda">Imperador</span>… ou um <span class="t-folc">folclórico</span>.</p></div>
    <div class="step"><b>3</b><h3>Dispute</h3><p>Fase de grupos, semi e final. No intervalo, escolha Ataque, Equilíbrio ou Retranca. Empate no mata-mata vai pros pênaltis.</p></div>
  </section>
  <p class="center small muted">Elencos e overalls provisórios. Fotos: Wikimedia Commons (créditos em fotos/fotos.js).</p>`;
}

function startGame() {
  const name = homeName.trim() || 'Meu Time FC';
  S = {
    screen: 'draft', managers: [], round: 0, phase: null,
    pool: new Set(PLAYERS.filter(p => !p.legend).map(p => p.id)),
    usedLegends: new Set(), scorers: {}, fast: false, viewId: 0,
  };
  S.managers.push(newManager(0, name, true, homeForm));
  const fw = ['4-3-3', '4-3-3', '4-2-3-1', '4-2-3-1', '4-4-2', '3-5-2'];
  shuffle(BOT_NAMES).forEach((n, i) => S.managers.push(newManager(i + 1, n, false, pick(fw))));
  startDraft();
}

// =====================================================================
//  MONTAGEM EM TURNOS (ordem em cobra: 1→8, depois 8→1, ...)
// =====================================================================
function availFor(pos) { return PLAYERS.filter(p => !p.legend && S.pool.has(p.id) && plays(p, pos)); }
const current = () => mgr(S.order[S.turnIdx]);
const botDelay = () => S.fast ? 350 : 1400;
const orderFor = r => r % 2 === 0 ? [...S.baseOrder] : [...S.baseOrder].reverse();

function startDraft() {
  S.baseOrder = shuffle(S.managers.map(m => m.id));
  S.round = 0; S.draftLog = []; S.viewId = 0;
  startRound();
}
function startRound() { S.order = orderFor(S.round); S.turnIdx = 0; startTurn(); }

function startTurn() {
  clearInterval(S.timerId); clearTimeout(S.botId);
  const m = current(), pos = m.slots[S.round].pos;
  let offer = shuffle(availFor(pos)).slice(0, 3);
  offer.forEach(p => S.pool.delete(p.id)); // reserva as 3 cartas desta vez
  if (!offer.length) offer = [filler(pos)];
  S.offer = offer; S.picked = null; S.screen = 'draft';
  if (m.human) {
    S.viewId = 0; S.timeLeft = PICK_TIME;
    S.timerId = setInterval(() => {
      S.timeLeft--;
      const el = document.getElementById('timer'), bar = document.getElementById('tbar');
      if (el) { el.textContent = S.timeLeft; el.classList.toggle('low', S.timeLeft <= 3); }
      if (bar) bar.style.width = (S.timeLeft / PICK_TIME * 100) + '%';
      if (S.timeLeft <= 0) { const best = S.offer.reduce((a, b) => b.ovr > a.ovr ? b : a); humanPick(S.offer.indexOf(best)); }
    }, 1000);
  } else {
    let idx = 0, bs = -1;
    S.offer.forEach((c, k) => { const sc = c.ovr + rnd(0, 4); if (sc > bs) { bs = sc; idx = k; } });
    S.botId = setTimeout(() => {
      S.picked = idx; render();
      S.botId = setTimeout(() => makePick(idx), botDelay() * .6);
    }, botDelay());
  }
  render();
}

function humanPick(idx) {
  if (!current().human || S.picked !== null) return;
  clearInterval(S.timerId);
  S.picked = idx;
  makePick(idx);
}

function makePick(idx) {
  const m = current(), p = S.offer[idx];
  m.slots[S.round].p = p;
  const left = S.offer.filter(o => o !== p);
  left.forEach(o => { if (!o.filler) S.pool.add(o.id); }); // as outras voltam pro monte
  S.draftLog.unshift({ m, p, left });
  S.turnIdx++;
  if (S.turnIdx >= S.order.length) {
    S.round++;
    if (S.round >= 11) { clearInterval(S.timerId); startLegends(); return; }
    startRound();
  } else startTurn();
}

function picksUntilMine() {
  let n = 0, r = S.round, t = S.turnIdx;
  while (r < 11) {
    const ord = orderFor(r);
    for (; t < ord.length; t++) { if (ord[t] === 0) return n; n++; }
    r++; t = 0;
  }
  return null;
}

function orderStrip(order, idx) {
  return `<div class="ostrip">${order.map((id, k) => {
    const x = mgr(id), st = k < idx ? 'done' : k === idx ? 'now' : '';
    return `<span class="ochip ${st} ${x.human ? 'me' : ''}">${k < idx ? '✓' : k + 1}<em>${esc(x.human ? 'Você' : x.name)}</em></span>`;
  }).join('')}</div>`;
}

function renderDraft() {
  const m = current(), pos = m.slots[S.round].pos, mine = m.human;
  const sub = `Rodada ${S.round + 1}/11 · escolha ${S.turnIdx + 1}/${S.order.length}`;
  const head = mine
    ? `<div class="turn-head"><div><div class="kicker">${sub}</div><h2><span class="gold">Sua vez!</span> Escolha seu ${POS_NAME[pos].toLowerCase()}</h2></div>
        <div id="timer" class="timer ${S.timeLeft <= 3 ? 'low' : ''}">${S.timeLeft}</div></div>
       <div class="bar"><div id="tbar" style="width:${S.timeLeft / PICK_TIME * 100}%"></div></div>`
    : `<div class="turn-head"><div><div class="kicker">${sub}</div><h2>Vez de <span class="gold">${esc(m.name)}</span> · ${POS_NAME[pos]}</h2></div>${fastBtn()}</div>
       <div class="status">${S.picked === null ? '<span class="dots">Pensando</span>' : `✅ Escolheu <b>${esc(S.offer[S.picked].name)}</b>`}</div>`;
  const cards = S.offer.map((p, k) => {
    const cls = S.picked === null ? '' : k === S.picked ? 'chosen' : 'dim';
    return `<div class="cardwrap ${cls}" style="animation-delay:${k * .08}s">${cardHTML(p, { pos, onclick: mine ? `humanPick(${k})` : '' })}</div>`;
  }).join('');
  const until = picksUntilMine();
  const untilTxt = mine || until === null ? '' : `<div class="until">${until === 0 ? '🔔 <b>Você é o próximo!</b>' : `Sua vez em <b>${until}</b> escolha${until > 1 ? 's' : ''}`}</div>`;
  const log = S.draftLog.slice(0, 8).map(l => `<div><b>${esc(l.m.human ? 'Você' : l.m.name)}</b> pegou <b class="gold">${esc(l.p.name)}</b> ${l.p.ovr}${l.left.length ? `<span class="muted"> · deixou ${l.left.map(o => esc(o.name)).join(', ')}</span>` : ''}</div>`).join('') || '<div class="muted">A montagem vai começar…</div>';
  return `${topbar()}
  <div class="layout"><main>
    <section class="panel stage ${mine ? 'myturn' : ''}">${head}<div class="cards">${cards}</div>${untilTxt}</section>
    <section class="panel"><div class="panel-title">Ordem da rodada ${S.round + 1} ${S.round < 10 ? '<span class="muted small">· 🐍 inverte na próxima</span>' : ''}</div>${orderStrip(S.order, S.turnIdx)}</section>
    <section class="panel"><div class="panel-title">Últimas escolhas</div><div class="log">${log}</div></section>
  </main>${teamPanel(v => v.id === m.id ? S.round : -1)}</div>`;
}

// =====================================================================
//  FASE DAS LENDAS
//  Na sua vez: escolha uma posição → aparecem 3 lendas dessa posição
//  (podem ser LENDAS, ÍDOLOS ou FOLCLÓRICOS) → fica com uma, que entra
//  no lugar de um jogador seu daquela posição. É uma aposta!
// =====================================================================
const lgDelay = () => S.fast ? 450 : 1700;
const lgMgr = () => mgr(S.lgOrder[S.lgIdx]);
function weakest(m, pos) { const c = m.slots.filter(s => s.pos === pos); return c.length ? c.reduce((a, b) => eff(b) < eff(a) ? b : a) : null; }

function startLegends() {
  S.screen = 'lendas';
  S.lgOrder = [...S.managers].sort((a, b) => ratings(a).ovr - ratings(b).ovr).map(m => m.id); // mais fraco primeiro
  S.lgIdx = 0; S.lgLog = []; S.lg = null; S.lgDone = false; S.viewId = 0;
  render();
  S.lgTid = setTimeout(lgTurn, 900);
}

function lgTurn() {
  clearTimeout(S.lgTid);
  if (S.lgIdx >= S.lgOrder.length) { S.lgDone = true; render(); return; }
  const m = lgMgr();
  S.lg = { id: m.id, stage: 'pos', pos: null, opts: [], chosen: null, result: null };
  if (m.human) { S.viewId = 0; render(); return; }
  S.viewId = m.id;
  render();
  // bot: aposta na posição onde tem o jogador mais fraco
  S.lgTid = setTimeout(() => {
    const poss = [...new Set(m.slots.map(s => s.pos))];
    const best = poss.map(p => ({ p, w: weakest(m, p).p.ovr + rnd(0, 6) })).sort((a, b) => a.w - b.w)[0].p;
    lgSetPos(best);
    if (!S.lg.opts.length) return;
    S.lgTid = setTimeout(() => {
      let bi = 0; S.lg.opts.forEach((L, k) => { if (L.ovr > S.lg.opts[bi].ovr) bi = k; });
      S.lg.chosen = bi; render();
      S.lgTid = setTimeout(() => lgApply(m.slots.indexOf(weakest(m, S.lg.pos))), lgDelay());
    }, lgDelay() * 1.3);
  }, lgDelay());
}

function lgSetPos(pos) {
  const L = S.lg; if (L.stage !== 'pos') return;
  L.pos = pos; L.stage = 'cards';
  L.opts = shuffle(PLAYERS.filter(p => p.legend && plays(p, pos) && !S.usedLegends.has(p.id))).slice(0, 3);
  L.opts.forEach(p => S.usedLegends.add(p.id));
  if (!L.opts.length) { lgFinish(`${lgMgr().name} não encontrou lendas disponíveis para ${POS_NAME[pos]}.`); return; }
  render();
}
function lgPick(k) {
  const L = S.lg, m = lgMgr(); if (!m.human || L.stage !== 'cards') return;
  L.chosen = k;
  const mine = m.slots.map((s, i) => i).filter(i => m.slots[i].pos === L.pos);
  if (mine.length === 1) return lgApply(mine[0]);
  L.stage = 'out'; render();
}
function lgOut(_mid, i) { if (S.lg.stage === 'out') lgApply(i); }

function lgApply(i) {
  const L = S.lg, m = lgMgr(), leg = L.opts[L.chosen], slot = m.slots[i], old = slot.p;
  slot.p = leg;
  L.opts.forEach(o => { if (o !== leg) S.usedLegends.delete(o.id); }); // as outras voltam pro baralho
  const d = leg.ovr - old.ovr;
  const tag = d >= 8 ? '🔥 Apostou e acertou!' : d >= 0 ? '👍 Valeu a pena.' : '😬 Deu ruim…';
  lgFinish(`${tag} ${m.human ? 'Você' : m.name} colocou ${leg.name} (${leg.ovr}) no lugar de ${old.name} (${old.ovr}) · ${d >= 0 ? '+' : ''}${d}`, d);
}
function lgFinish(msg, d = 0) {
  S.lg.stage = 'done'; S.lg.result = msg; S.lg.delta = d;
  S.lgLog.unshift(msg); S.lgIdx++;
  render();
  S.lgTid = setTimeout(lgTurn, lgDelay() * 1.8);
}

function renderLegends() {
  const L = S.lg;
  let stage = `<div class="center"><h2>Embaralhando as lendas…</h2></div>`;
  if (L) {
    const m = mgr(L.id), mine = m.human, n = S.lgOrder.indexOf(m.id) + 1;
    const head = `<div class="turn-head"><div><div class="kicker">Vez ${n} de ${S.lgOrder.length} · do mais fraco ao mais forte</div>
      <h2>${mine ? '<span class="gold">Sua vez!</span>' : `Vez de <span class="gold">${esc(m.name)}</span>`}${L.pos ? ` · ${POS_NAME[L.pos]}` : ''}</h2></div>${mine ? '' : fastBtn()}</div>`;
    let body = '';
    if (L.stage === 'pos') {
      if (mine) {
        const poss = [...new Set(m.slots.map(s => s.pos))];
        body = `<p class="muted">Em qual posição você quer apostar? Vão aparecer 3 lendas dela e você fica com uma. Pode vir craque… ou folclórico.</p>
          <div class="posgrid">${poss.map(p => `<button class="posbtn" onclick="lgSetPos('${p}')"><b>${p} <small>${POS_NAME[p]}</small></b><span>${m.slots.filter(s => s.pos === p).map(s => `${esc(shortName(s.p.name))} ${s.p.ovr}`).join(' · ')}</span></button>`).join('')}</div>`;
      } else body = `<div class="status"><span class="dots">Escolhendo a posição</span></div>`;
    } else if (L.stage === 'cards' || L.stage === 'out' || L.stage === 'done') {
      const cards = L.opts.map((p, k) => {
        const cls = L.chosen === null ? '' : k === L.chosen ? 'chosen' : 'dim';
        return `<div class="cardwrap flip ${cls}" style="animation-delay:${k * .15}s">${cardHTML(p, { pos: L.pos, onclick: mine && L.stage === 'cards' ? `lgPick(${k})` : '' })}</div>`;
      }).join('');
      let extra = '';
      if (L.stage === 'cards') extra = mine ? `<p class="center muted">Escolha sua lenda. Ela entra no lugar de um jogador seu de ${POS_NAME[L.pos].toLowerCase()}.</p>` : `<div class="status center"><span class="dots">Decidindo</span></div>`;
      if (L.stage === 'out') extra = `<p class="center"><b>Quem sai</b> para entrar <b class="gold">${esc(L.opts[L.chosen].name)}</b>? Clique no seu time ao lado →</p>`;
      if (L.stage === 'done') extra = `<div class="result ${L.delta >= 0 ? 'good' : 'bad'}">${esc(L.result)}</div>`;
      body = `<div class="cards">${cards}</div>${extra}`;
    }
    stage = head + body;
  }
  const myN = S.lgOrder.indexOf(0) - S.lgIdx;
  const until = !S.lgDone && myN > 0 ? `<div class="until">Sua vez em <b>${myN}</b>. Fique de olho nas apostas dos rivais 👀</div>` : '';
  const done = S.lgDone ? `<section class="panel center"><h2>Elencos fechados!</h2><p class="muted">Agora é bola rolando.</p><button class="btn big" onclick="startTournament()">Começar o campeonato 🏆</button></section>` : '';
  const pickOut = L && L.stage === 'out' && mgr(L.id).human;
  const v = mgr(S.viewId);
  const side = `<aside class="panel">${teamTabs()}
    <div class="team-head"><h3>${esc(v.name)}</h3><span class="tag">${v.formation}</span></div>
    ${pitchHTML(v, pickOut && v.human ? { click: 'lgOut', filter: s => s.pos === L.pos } : {})}${teamStatsHTML(v)}</aside>`;
  return `${topbar()}
  <div class="phase-title"><div class="kicker">Fase das Lendas</div><h1>APOSTE NUMA <b>LENDA</b></h1>
    <div class="legend-key"><span class="t-lenda">LENDA 88+</span><span class="t-idolo">ÍDOLO 82–87</span><span class="t-folc">FOLCLÓRICO até 81</span></div></div>
  <div class="layout"><main>
    ${done}
    <section class="panel stage ${L && mgr(L.id).human && !S.lgDone ? 'myturn' : ''}">${stage}${until}</section>
    <section class="panel"><div class="panel-title">Ordem</div>${orderStrip(S.lgOrder, S.lgDone ? S.lgOrder.length : S.lgIdx)}</section>
    <section class="panel"><div class="panel-title">Apostas</div><div class="log">${S.lgLog.map(l => `<div>${esc(l)}</div>`).join('') || '<div class="muted">Aguardando…</div>'}</div></section>
  </main>${side}</div>`;
}

// =====================================================================
//  CAMPEONATO
// =====================================================================
function startTournament() {
  S.phase = 'grupos';
  const ids = shuffle(S.managers.map(m => m.id));
  S.groups = { A: ids.slice(0, 4), B: ids.slice(4, 8) };
  S.table = {}; ids.forEach(id => S.table[id] = { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 });
  const RR = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  S.schedule = RR.map((rd, k) => ({
    label: `Fase de grupos · Rodada ${k + 1}`, ko: false,
    matches: Object.entries(S.groups).flatMap(([g, gi]) => rd.map(([x, y]) => ({ h: gi[x], a: gi[y], g }))),
  }));
  S.stageIdx = 0; S.history = []; S.myFate = null;
  S.screen = 'hub'; render();
}

function standings(g) {
  return [...S.groups[g]].sort((x, y) => {
    const a = S.table[x], b = S.table[y];
    return b.pts - a.pts || (b.gp - b.gc) - (a.gp - a.gc) || b.gp - a.gp || ratings(mgr(y)).ovr - ratings(mgr(x)).ovr;
  });
}

function tableHTML(g) {
  const rows = standings(g).map((id, k) => {
    const t = S.table[id], m = mgr(id);
    return `<tr class="${m.human ? 'me' : ''} ${k < 2 ? 'q' : ''}"><td>${k + 1}</td><td class="t">${esc(m.name)}</td><td><b>${t.pts}</b></td><td>${t.j}</td><td>${t.v}</td><td>${t.e}</td><td>${t.d}</td><td>${t.gp - t.gc}</td></tr>`;
  }).join('');
  return `<div class="panel"><h3 style="font-size:24px">Grupo ${g}</h3><table><tr><th>#</th><th style="text-align:left">Time</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th></tr>${rows}</table></div>`;
}

function matchLineHTML(x, live) {
  const H = mgr(x.h), A = mgr(x.a);
  const mine = H.human || A.human;
  const sc = live || x.done ? `${x.gh} × ${x.ga}` : 'vs';
  const pens = x.pens ? `<div class="small muted center">pên. ${x.pens.h}×${x.pens.a}</div>` : '';
  return `<div class="match ${mine ? 'me' : ''}"><span class="tm r">${esc(H.name)}</span><span><div class="sc">${sc}</div>${pens}</span><span class="tm">${esc(A.name)}</span></div>`;
}

function renderHub() {
  const st = S.schedule[S.stageIdx];
  const inGame = st.matches.some(x => mgr(x.h).human || mgr(x.a).human);
  const last = S.history.length ? S.history[S.history.length - 1] : null;
  return `${topbar(`<span class="tag">${st.label}</span>`)}
  <div class="grid2">
    <div>
      <div class="panel"><h2 style="font-size:34px">${st.label}</h2><div class="spacer"></div>
        ${st.matches.map(x => matchLineHTML(x)).join('')}
        <div class="spacer"></div>
        <button class="btn big" onclick="playStage()">${inGame ? 'Ir pro jogo ⚽' : 'Assistir rodada ▶'}</button>
        ${!inGame ? '<div class="small muted" style="margin-top:8px">Você foi eliminado. Pode assistir até o fim.</div>' : ''}
      </div>
      <div class="spacer"></div>
      ${S.phase === 'grupos' ? `<div class="grid2" style="grid-template-columns:1fr 1fr">${tableHTML('A')}${tableHTML('B')}</div>` : ''}
      ${last ? `<div class="spacer"></div><div class="panel"><h3 style="font-size:22px">Últimos resultados · ${last.label}</h3><div class="spacer"></div>${last.matches.map(x => matchLineHTML(x)).join('')}</div>` : ''}
    </div>
    <div class="panel">${editPanelHTML()}
</div>
  </div>`;
}

// ---------------- ajustar escalação ----------------
// Clique num jogador e depois em outro: eles trocam de lugar se cada um
// joga na posição do outro (ex.: um PE/PD pode trocar com um PD/PE).
function toggleEdit() { S.edit = S.edit ? null : { sel: null }; render(); }
function editSlot(_mid, i) {
  const m = me(), E = S.edit;
  if (E.sel === null) { E.sel = i; render(); return; }
  if (E.sel === i) { E.sel = null; render(); return; }
  const a = m.slots[E.sel], b = m.slots[i];
  if (plays(a.p, b.pos) && plays(b.p, a.pos)) {
    [a.p, b.p] = [b.p, a.p];
    toast(`🔁 ${shortName(b.p.name)} ↔ ${shortName(a.p.name)}`);
  } else {
    const who = !plays(a.p, b.pos) ? `${a.p.name} não joga de ${b.pos}` : `${b.p.name} não joga de ${a.pos}`;
    toast(`❌ ${who}`);
  }
  E.sel = null; render();
}
function editPanelHTML() {
  const m = me(), E = S.edit;
  const opts = E ? {
    click: 'editSlot', hl: E.sel ?? -1,
    mark: (s, i) => E.sel !== null && i !== E.sel && plays(s.p, m.slots[E.sel].pos) && plays(m.slots[E.sel].p, s.pos) ? 'ok' : '',
  } : {};
  const tip = !E ? '' : E.sel === null
    ? '<div class="edit-tip">Clique num jogador para mover.</div>'
    : `<div class="edit-tip">Agora clique onde ele vai jogar. Em verde: trocas possíveis (${m.slots[E.sel].p.poss.join(' · ')}).</div>`;
  return `<div class="team-head"><div><h3>${esc(m.name)}</h3><div class="small muted">${m.formation} · 👑 ${myLegends(m).map(p => esc(p.name)).join(', ') || 'sem lenda'}</div></div>
    <button class="btn ${E ? '' : 'ghost'} sm" onclick="toggleEdit()">${E ? '✓ Pronto' : '✏️ Ajustar escalação'}</button></div>
    ${tip}${pitchHTML(m, opts)}${teamStatsHTML(m)}`;
}

// ---------------- simulação ----------------
function scorerOf(m) {
  const W = { ATA: 6, PE: 4, PD: 4, MEI: 3.5, MC: 2, VOL: 1, LD: 1, LE: 1, ZAG: 1, GOL: 0 };
  const opts = m.slots.map(s => ({ s, w: W[s.pos] * Math.max(1, eff(s) - 60) }));
  let r = Math.random() * opts.reduce((a, b) => a + b.w, 0);
  for (const o of opts) { r -= o.w; if (r <= 0) return o.s.p; }
  return opts[0].s.p;
}
const gk = m => m.slots.find(s => s.pos === 'GOL').p;
const HOW = ['de cabeça', 'num chutaço de fora da área', 'na cara do goleiro', 'de voleio', 'no rebote', 'de pênalti', 'depois de driblar dois', 'de cobertura', 'de falta'];

function simHalf(x, half) {
  const H = mgr(x.h), A = mgr(x.a), rh = ratings(H), ra = ratings(A);
  const M = { ataque: [1.22, 1.15], equilibrio: [1, 1], retranca: [0.72, 0.7] }; // [próprio, adversário]
  let lh = 0.66 * Math.exp((rh.att - ra.def) / 8), la = 0.66 * Math.exp((ra.att - rh.def) / 8);
  lh *= M[x.post.h][0] * M[x.post.a][1];
  la *= M[x.post.a][0] * M[x.post.h][1];
  if (BEATS[x.post.h] === x.post.a) lh *= 1.2;
  if (BEATS[x.post.a] === x.post.h) la *= 1.2;
  const start = half === 1 ? 1 : 46, end = half === 1 ? 45 : 90;
  const minute = () => start + ri(end - start + 1);
  const evs = [];
  const add = (side, n) => {
    const T = side === 'h' ? H : A;
    for (let k = 0; k < n; k++) {
      const p = scorerOf(T);
      evs.push({ min: minute(), side, goal: true, who: p.name, team: T.id, text: `⚽ GOOOL do ${T.name}! ${p.name} ${pick(HOW)}.` });
    }
  };
  add('h', poisson(lh)); add('a', poisson(la));
  const nFlavor = 3 + ri(3);
  for (let k = 0; k < nFlavor; k++) {
    const side = Math.random() < .5 ? 'h' : 'a', T = side === 'h' ? H : A, O = side === 'h' ? A : H, p = scorerOf(T);
    const t = pick([
      `😱 ${p.name} (${T.name}) perdeu um gol feito!`,
      `🧤 Defesaça de ${gk(O).name}! Salvou o ${O.name}.`,
      `💥 NA TRAVE! ${p.name} quase marcou pro ${T.name}.`,
      `🟨 Cartão amarelo para ${pick(O.slots).p.name} (${O.name}).`,
      `🎯 ${p.name} arrisca de longe… pra fora.`,
      `🔥 Pressão do ${T.name}, a torcida empurra!`,
    ]);
    evs.push({ min: minute(), side, text: t });
  }
  x.ev.push(...evs.sort((a, b) => a.min - b.min));
}

function botPosture(x, side, half) {
  const m = mgr(x[side]), o = mgr(x[side === 'h' ? 'a' : 'h']);
  const diff = ratings(m).ovr - ratings(o).ovr, r = Math.random();
  if (half === 2) {
    const my = side === 'h' ? x.gh : x.ga, op = side === 'h' ? x.ga : x.gh;
    if (my < op) return r < .75 ? 'ataque' : 'equilibrio';
    if (my > op) return r < .55 ? 'retranca' : 'equilibrio';
  }
  if (diff > 2) return r < .5 ? 'ataque' : r < .85 ? 'equilibrio' : 'retranca';
  if (diff < -2) return r < .45 ? 'retranca' : r < .8 ? 'equilibrio' : 'ataque';
  return pick(['ataque', 'equilibrio', 'retranca']);
}

// ---------------- partida ao vivo ----------------
function playStage() {
  S.edit = null;
  const st = S.schedule[S.stageIdx];
  st.matches.forEach(x => Object.assign(x, { gh: 0, ga: 0, ev: [], feed: [], post: { h: 'equilibrio', a: 'equilibrio' }, done: false, pens: null, winner: null }));
  const mine = st.matches.find(x => mgr(x.h).human || mgr(x.a).human) || null;
  S.live = { st, mine, featured: mine || st.matches[0], min: 0, state: 'pre', side: mine ? (mgr(mine.h).human ? 'h' : 'a') : null };
  S.screen = 'live';
  if (!mine) { startHalf(1); return; }
  render();
}
function setPosture(p) { S.live.mine.post[S.live.side] = p; render(); }

function startHalf(half) {
  const L = S.live;
  L.st.matches.forEach(x => {
    ['h', 'a'].forEach(side => { if (!(x === L.mine && side === L.side)) x.post[side] = botPosture(x, side, half); });
    simHalf(x, half);
  });
  if (half === 2) L.featured.feed.unshift({ text: '— Começa o 2º tempo —', ht: true });
  L.state = 'running';
  clearInterval(L.tid);
  L.tid = setInterval(tick, TICK_MS);
  render();
}

const feedItemHTML = (e, isNew) => `<div class="${e.goal ? 'goal' : e.ht ? 'ht' : ''} ${isNew ? 'new' : ''}">${e.ht ? '' : `<b>${e.min}'</b> `}${esc(e.text)}</div>`;

function tick() {
  const L = S.live; L.min++;
  const fresh = [];
  L.st.matches.forEach(x => {
    x.ev.filter(e => e.min === L.min).forEach(e => {
      if (e.goal) { if (e.side === 'h') x.gh++; else x.ga++; }
      if (x === L.featured) { x.feed.unshift(e); fresh.push(e); }
    });
  });
  if (L.min === 45) {
    clearInterval(L.tid); L.state = 'intervalo';
    L.featured.feed.unshift({ text: '— Intervalo —', ht: true });
    render();
    if (!L.mine) setTimeout(() => startHalf(2), 1500);
    return;
  }
  if (L.min >= 90) { clearInterval(L.tid); endMatches(); return; }
  // atualização parcial: só placar, minuto, outros jogos e lances novos (sem redesenhar a tela)
  const x = L.featured;
  const sc = document.getElementById('lv-score'), mn = document.getElementById('lv-min');
  if (!sc) { render(); return; }
  sc.textContent = `${x.gh} × ${x.ga}`;
  mn.textContent = `${L.min}'`;
  const ot = document.getElementById('lv-others');
  if (ot) ot.innerHTML = L.st.matches.filter(m => m !== x).map(m => matchLineHTML(m, true)).join('');
  const feed = document.getElementById('lv-feed');
  if (fresh.length) {
    const empty = feed.querySelector('.muted'); if (empty) empty.remove();
    fresh.forEach(e => feed.insertAdjacentHTML('afterbegin', feedItemHTML(e, true)));
    if (fresh.some(e => e.goal)) { sc.classList.remove('flash'); void sc.offsetWidth; sc.classList.add('flash'); }
  }
}

function endMatches() {
  const L = S.live;
  L.featured.feed.unshift({ text: '— Fim de jogo —', ht: true });
  // mata-mata empatado → pênaltis
  if (L.st.ko) {
    for (const x of L.st.matches) {
      if (x.gh !== x.ga) { x.winner = x.gh > x.ga ? x.h : x.a; continue; }
      if (x === L.mine) {
        S.pen = { x, k: { h: [], a: [] }, msg: 'Empate! Vamos para os pênaltis.', last: null, done: false };
        L.state = 'penaltis';
      } else autoPens(x);
    }
    if (L.state === 'penaltis') { render(); return; }
  }
  finishStage();
}

function finishStage() {
  const L = S.live; L.state = 'fim';
  L.st.matches.forEach(x => {
    x.done = true;
    x.ev.filter(e => e.goal).forEach(e => {
      const key = e.who + '|' + e.team;
      S.scorers[key] = S.scorers[key] || { name: e.who, team: e.team, g: 0 };
      S.scorers[key].g++;
    });
    if (!L.st.ko) {
      const th = S.table[x.h], ta = S.table[x.a];
      th.j++; ta.j++; th.gp += x.gh; th.gc += x.ga; ta.gp += x.ga; ta.gc += x.gh;
      if (x.gh > x.ga) { th.v++; ta.d++; th.pts += 3; }
      else if (x.gh < x.ga) { ta.v++; th.d++; ta.pts += 3; }
      else { th.e++; ta.e++; th.pts++; ta.pts++; }
    }
  });
  S.history.push(L.st);
  render();
}

// ---------------- pênaltis ----------------
const penTurn = k => k.h.length === k.a.length ? 'h' : 'a';
function penDecided(k) {
  const h = k.h.filter(Boolean).length, a = k.a.filter(Boolean).length, nh = k.h.length, na = k.a.length;
  if (nh <= 5 && na <= 5) {
    if (h + (5 - nh) < a) return 'a';
    if (a + (5 - na) < h) return 'h';
    if (nh === 5 && na === 5 && h !== a) return h > a ? 'h' : 'a';
    return null;
  }
  if (nh === na && h !== a) return h > a ? 'h' : 'a';
  return null;
}
function kickResult(kick, dive) { return kick !== dive ? Math.random() > .07 : Math.random() < .12; }
function autoPens(x) {
  const k = { h: [], a: [] }; let w;
  while (!(w = penDecided(k))) { const t = penTurn(k); k[t].push(kickResult(ri(3), ri(3))); }
  x.pens = { h: k.h.filter(Boolean).length, a: k.a.filter(Boolean).length };
  x.winner = x[w];
}
const DIRS = ['esquerda', 'meio', 'direita'];
function penChoose(dir) {
  const P = S.pen, side = S.live.side, t = penTurn(P.k);
  const kick = t === side ? dir : ri(3), dive = t === side ? ri(3) : dir;
  const goal = kickResult(kick, dive);
  P.k[t].push(goal);
  const kickerTeam = mgr(P.x[t]);
  const taker = scorerOf(kickerTeam).name;
  P.msg = t === side
    ? (goal ? `⚽ GOL! ${taker} bateu no canto ${DIRS[kick]} e o goleiro foi pro ${DIRS[dive]}.` : `❌ ${kick === dive ? 'DEFENDEU! O goleiro adivinhou o canto' : 'PRA FORA!'} (${DIRS[kick]}).`)
    : (goal ? `⚽ ${taker} converteu (${DIRS[kick]}). Você pulou pro ${DIRS[dive]}.` : `🧤 ${kick === dive ? 'VOCÊ DEFENDEU!' : 'ELE ISOLOU!'} Bateu no ${DIRS[kick]}.`);
  const w = penDecided(P.k);
  if (w) {
    P.done = true; P.x.winner = P.x[w];
    P.x.pens = { h: P.k.h.filter(Boolean).length, a: P.k.a.filter(Boolean).length };
    P.msg += w === side ? ' 🎉 VOCÊ VENCEU NOS PÊNALTIS!' : ' 😭 Eliminado nos pênaltis…';
  }
  render();
}
function penFinish() { S.pen = null; finishStage(); }

function pensHTML() {
  const P = S.pen, side = S.live.side, t = penTurn(P.k);
  const dots = arr => { const n = Math.max(5, arr.length); let s = ''; for (let i = 0; i < n; i++) s += `<i class="${arr[i] === undefined ? '' : arr[i] ? 'g' : 'x'}"></i>`; return s; };
  const H = mgr(P.x.h), A = mgr(P.x.a);
  const action = P.done
    ? `<button class="btn big" onclick="penFinish()">Continuar ▶</button>`
    : `<h3 style="font-size:26px">${t === side ? '🦶 Sua vez de bater: escolha o canto' : '🧤 Você é o goleiro: pra onde vai pular?'}</h3>
       <div class="goalframe">${DIRS.map((d, k) => `<button onclick="penChoose(${k})">${['⬅️', '⬆️', '➡️'][k]}</button>`).join('')}</div>`;
  return `<div class="panel center" style="border-color:var(--gold)"><h2 style="font-size:40px">DISPUTA DE PÊNALTIS</h2>
    <div class="row" style="justify-content:center;gap:30px;margin:10px 0">
      <div><b>${esc(H.name)}</b><div class="pens">${dots(P.k.h)}</div></div>
      <div><b>${esc(A.name)}</b><div class="pens">${dots(P.k.a)}</div></div></div>
    <div style="font-size:17px;min-height:26px;margin:8px 0">${esc(P.msg)}</div>${action}</div>`;
}

function renderLive() {
  const L = S.live, x = L.featured, H = mgr(x.h), A = mgr(x.a);
  const minLabel = L.state === 'pre' ? 'Pré-jogo' : L.state === 'intervalo' ? 'Intervalo' : L.state === 'fim' || L.state === 'penaltis' ? 'Encerrado' : `${L.min}'`;
  const pTag = side => L.state === 'pre' ? '' : `${POSTURES[x.post[side]].ic} ${POSTURES[x.post[side]].n}`;
  let control = '';
  if (L.mine && (L.state === 'pre' || L.state === 'intervalo')) {
    const cur = x.post[L.side];
    const oppSide = L.side === 'h' ? 'a' : 'h';
    const hint = L.state === 'intervalo' ? `<div class="small muted" style="margin-bottom:8px">No 1º tempo o rival jogou no <b>${POSTURES[x.post[oppSide]].n}</b>. Ele pode mudar…</div>` : '';
    control = `<div class="panel" style="border-color:var(--gold)"><h3 style="font-size:26px">${L.state === 'pre' ? 'Escolha a postura inicial' : 'Intervalo: ajuste a postura'}</h3>${hint}
      <div class="choose">${Object.entries(POSTURES).map(([k, p]) => `<button class="${cur === k ? 'sel' : ''}" onclick="setPosture('${k}')">${p.ic} ${p.n}<small>${p.d}</small></button>`).join('')}</div>
      <div class="spacer"></div><button class="btn big" onclick="startHalf(${L.state === 'pre' ? 1 : 2})">${L.state === 'pre' ? 'Começar o jogo ⚽' : 'Começar 2º tempo ▶'}</button></div><div class="spacer"></div>`;
  }
  if (L.state === 'penaltis') control = pensHTML() + '<div class="spacer"></div>';
  const fim = L.state === 'fim' ? `<div class="center" style="margin:14px 0"><button class="btn big" onclick="advance()">Continuar ▶</button></div>` : '';
  const others = L.st.matches.filter(m => m !== x);
  const koNote = L.st.ko && x.pens ? `<div class="muted">Pênaltis: ${x.pens.h} × ${x.pens.a}</div>` : '';
  return `${topbar(`<span class="tag">${L.st.label}</span>`)}
  <div class="grid2"><div>
    <div class="panel"><div class="scoreboard">
      <div><div class="team">${esc(H.name)}</div><div class="post">${pTag('h')}</div></div>
      <div><div class="big" id="lv-score">${x.gh} × ${x.ga}</div><div class="min" id="lv-min">${minLabel}</div>${koNote}</div>
      <div><div class="team">${esc(A.name)}</div><div class="post">${pTag('a')}</div></div></div></div>
    <div class="spacer"></div>${control}${fim}
    <div class="panel"><h3 style="font-size:22px">Lance a lance</h3><div class="spacer"></div>
      <div class="feed" id="lv-feed">${x.feed.map((e, k) => feedItemHTML(e, k === 0 && e.ht)).join('') || '<div class="muted">A bola vai rolar…</div>'}</div></div>
  </div><div>
    ${others.length ? `<div class="panel"><h3 style="font-size:22px">Outros jogos</h3><div class="spacer"></div><div id="lv-others">${others.map(m => matchLineHTML(m, true)).join('')}</div></div><div class="spacer"></div>` : ''}
    <div class="panel"><h3 style="font-size:22px">Força em campo</h3><div class="spacer"></div>
      ${[H, A].map(t => { const r = ratings(t); return `<div class="row" style="justify-content:space-between"><b>${esc(t.name)}</b><span class="small muted">Geral ${fmt(r.ovr)} · Atq ${fmt(r.att)} · Def ${fmt(r.def)}</span></div>`; }).join('<div class="spacer"></div>')}
    </div></div></div>`;
}

// ---------------- avançar fases ----------------
function advance() {
  const st = S.live.st;
  // destino do humano
  const mine = S.live.mine;
  if (st.ko && mine && mine.winner !== 0) S.myFate = st.label === 'Grande Final' ? 'Vice-campeão' : 'Eliminado na semifinal';
  S.stageIdx++;
  if (S.stageIdx === 3) {
    S.phase = 'mata';
    const A = standings('A'), B = standings('B');
    if (![A[0], A[1], B[0], B[1]].includes(0)) S.myFate = 'Eliminado na fase de grupos';
    S.schedule.push({ label: 'Semifinal', ko: true, matches: [{ h: A[0], a: B[1] }, { h: B[0], a: A[1] }] });
  } else if (S.stageIdx === 4) {
    const w = st.matches.map(x => x.winner);
    S.schedule.push({ label: 'Grande Final', ko: true, matches: [{ h: w[0], a: w[1] }] });
  } else if (S.stageIdx === 5) {
    const f = st.matches[0];
    S.champion = f.winner; S.vice = f.winner === f.h ? f.a : f.h;
    if (S.champion === 0) S.myFate = 'CAMPEÃO 🏆';
    S.screen = 'campeao'; render(); return;
  }
  S.screen = 'hub'; render();
}

// =====================================================================
//  CAMPEÃO
// =====================================================================
function topScorers() { return Object.values(S.scorers).sort((a, b) => b.g - a.g).slice(0, 5); }
function shareText() {
  const c = mgr(S.champion), top = topScorers()[0];
  return `🃏 CARTA NA MANGA\n🏆 Campeão: ${c.name}\n🥈 Vice: ${mgr(S.vice).name}\n` +
    (top ? `⚽ Artilheiro: ${top.name} (${mgr(top.team).name}) · ${top.g} gols\n` : '') +
    `🧢 Meu time: ${me().name} (${me().formation}): ${S.myFate}\n` +
    `👑 Minha lenda: ${myLegends(me()).map(p => p.name).join(', ') || 'nenhuma'}`;
}
function share() {
  const t = shareText();
  (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copiado! Cola no grupo 😎'), () => prompt('Copie o texto:', t));
}

function renderChampion() {
  const c = mgr(S.champion), human = c.human;
  const tops = topScorers().map((s, k) => `<div class="match"><span class="tm">${k + 1}. ${esc(s.name)} <span class="small muted">(${esc(mgr(s.team).name)})</span></span><span class="sc">${s.g}</span></div>`).join('');
  return `${topbar('<span class="tag">Fim de campeonato</span>')}
  <div class="champ"><div class="trophy">🏆</div><div class="muted">${human ? 'É CAMPEÃÃÃO! 🎉' : 'O campeão é'}</div><h1>${esc(c.name)}</h1>
    <div class="muted">Vice: ${esc(mgr(S.vice).name)} · Sua campanha: <b style="color:var(--gold)">${esc(S.myFate || '')}</b></div>
    <div class="spacer"></div><div class="row" style="justify-content:center">
      <button class="btn big" onclick="share()">📋 Copiar resultado pro grupo</button>
      <button class="btn ghost big" onclick="location.reload()">Jogar de novo</button></div></div>
  <div class="grid2"><div class="panel"><h3 style="font-size:24px">Time campeão · ${c.formation}</h3><div class="spacer"></div>${pitchHTML(c)}</div>
    <div class="panel"><h3 style="font-size:24px">Artilharia</h3><div class="spacer"></div>${tops}</div></div>`;
}

// ---------------- início ----------------
render();
