// The table: the top bar with both ledgers, the Assessor's hand and case, the proof band that
// carries the lead, your case and hand, the intent panel and the ink key. Everything is drawn into
// the fixed 1280x800 stage from the duel's own state, so a still frame is the game as it plays.

import { FONT, INK, LAYOUT, PALETTE, RULES } from './config.js';
import { drawCard, drawDeck, drawSlot } from './card.js';
import { arrow, bar, glyph, label, panel, roundRect, rule, spaced, vignette, wrap } from './draw.js';
import { canPull, canStage, PHASE } from './duel.js';
import { COMBOS, scoreCase } from './rules.js';
import { readIntent } from './ai.js';

/** Draws the whole table for `state`, with `hover` the hand index under the mouse and `clock` the seconds since boot. */
export function drawTable(ctx, state, hover, clock) {
  const W = LAYOUT.hand.x * 2 + LAYOUT.hand.w;
  const H = 800;
  const shake = state.shake > 0 ? Math.sin(clock * 46) * state.shake * 7 : 0;
  ctx.save();
  ctx.translate(shake, 0);

  drawFelt(ctx, W, H);
  drawTopBar(ctx, state, clock);
  drawRivalSide(ctx, state, clock);
  drawProofBand(ctx, state, clock);
  drawYourSide(ctx, state, clock);
  drawHand(ctx, state, hover, clock);
  drawLog(ctx, state);
  drawIntent(ctx, state, clock);
  drawKey(ctx, state);
  drawFloats(ctx, state);
  if (state.phase === PHASE.PULL) drawPullBeat(ctx, state, clock);
  ctx.restore();
}

/** The table's ground: a deep felt with a warm pool of light behind the proof band. */
function drawFelt(ctx, W, H) {
  ctx.fillStyle = PALETTE.felt;
  ctx.fillRect(0, 0, W, H);
  const pool = ctx.createRadialGradient(W / 2, H * 0.46, 40, W / 2, H * 0.46, W * 0.62);
  pool.addColorStop(0, '#1d2836');
  pool.addColorStop(0.55, '#151d28');
  pool.addColorStop(1, '#0c1017');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, W, H);
  // A faint ruled grid, as a ledger's page, kept far under the cards.
  ctx.strokeStyle = 'rgba(120,150,180,0.045)';
  ctx.lineWidth = 1;
  for (let y = 76; y < H; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
    ctx.stroke();
  }
  for (let x = 40; x < W; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
    ctx.stroke();
  }
  vignette(ctx, W, H);
}

/** The top bar: the wordmark, the round, and both ledgers as a number and a bar. */
function drawTopBar(ctx, state, clock) {
  const { x, y, w, h } = LAYOUT.topBar;
  ctx.fillStyle = 'rgba(9,12,18,0.92)';
  ctx.fillRect(x, y, w, h);
  rule(ctx, 0, h - 1, w, 'rgba(232,196,122,0.28)');

  spaced(ctx, 'COUNTERPROOF', 26, 30, 19, PALETTE.ink, 'left', FONT.display, '700', 4);
  label(ctx, 'a duel of ledgers', 26, 47, 11, PALETTE.dim, 'left', FONT.ui);

  label(ctx, `ROUND ${state.round}`, 300, 26, 15, PALETTE.gold, 'left', FONT.mono, '700');
  label(ctx, state.phase === PHASE.YOURS ? 'YOUR MOVE' : state.phase === PHASE.RIVAL ? 'THE ASSESSOR MOVES' : state.phase === PHASE.PULL ? 'THE PROOF IS READ' : 'THE LEDGER CLOSES', 300, 45, 11, PALETTE.muted, 'left', FONT.mono);

  ledger(ctx, 560, 8, 320, 'YOU', state.you.life, PALETTE.you, state.moves > 0 && state.phase === PHASE.YOURS ? `${state.moves} moves` : '');
  ledger(ctx, 900, 8, 340, 'THE ASSESSOR', state.rival.life, PALETTE.rival, '');
}

/** One ledger: a name, a big life number and a bar under it. */
function ledger(ctx, x, y, w, name, life, colour, note) {
  label(ctx, name, x, y + 18, 11, PALETTE.muted, 'left', FONT.ui, '700');
  label(ctx, String(life), x + w, y + 30, 30, colour, 'right', FONT.display, '700');
  bar(ctx, x, y + 36, w, 8, life / RULES.life, colour);
  if (note !== '') label(ctx, note, x, y + 24, 11, PALETTE.gold, 'right', FONT.mono);
}

/** The Assessor's side: its hand face down, its deck, its case scored, and its intent. */
function drawRivalSide(ctx, state, clock) {
  const box = LAYOUT.rival;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(255,255,255,0.035)', 'rgba(224,160,160,0.18)');
  spaced(ctx, 'THE ASSESSOR', box.x + 14, box.y + 22, 11, PALETTE.rival, 'left', FONT.ui, '700', 2);
  label(ctx, `${state.rival.hand.length} in hand`, box.x + 14, box.y + 42, 12, PALETTE.muted, 'left', FONT.mono);

  const cw = 42;
  const ch = 58;
  const fan = Math.min(state.rival.hand.length, 6);
  for (let i = 0; i < fan; i += 1) {
    const cx = box.x + 14 + i * 26;
    const lift = Math.sin(clock * 1.4 + i * 0.7) * 1.5;
    drawCard(ctx, state.rival.hand[i], cx, box.y + 58 - lift, cw, ch, { face: false });
  }
  drawDeck(ctx, box.x + box.w - 66, box.y + 62, cw, ch, state.rival.deck.length, INK.ochre);
  if (state.rival.hand.length > 6) label(ctx, `+${state.rival.hand.length - 6}`, box.x + 170, box.y + 108, 12, PALETTE.muted, 'left', FONT.mono);

  const box2 = LAYOUT.rivalCase;
  const mine = scoreCase(state.rival.case);
  const yours = scoreCase(state.you.case);
  panel(ctx, box2.x, box2.y, box2.w, box2.h, 'rgba(224,160,160,0.05)', 'rgba(224,160,160,0.20)');
  spaced(ctx, "THE ASSESSOR'S CASE", box2.x + 16, box2.y + 22, 11, PALETTE.rival, 'left', FONT.ui, '700', 2);
  label(ctx, `WARD ${mine.ward}`, box2.x + box2.w - 16, box2.y + 22, 11, mine.ward > 0 ? '#7fd7a8' : PALETTE.dim, 'right', FONT.mono, '700');
  drawCase(ctx, state.rival.case, box2.x + 16, box2.y + 34, false, clock, state);
  caseTotal(ctx, box2.x + box2.w - 22, box2.y + box2.h - 20, mine, yours.total, 'right');
}

/** Your case, mirrored under the proof band. */
function drawYourSide(ctx, state, clock) {
  const box = LAYOUT.you;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(255,255,255,0.035)', 'rgba(127,215,196,0.18)');
  spaced(ctx, 'YOUR LEDGER', box.x + 14, box.y + 22, 11, PALETTE.you, 'left', FONT.ui, '700', 2);
  label(ctx, `${state.you.hand.length} in hand`, box.x + 14, box.y + 42, 12, PALETTE.muted, 'left', FONT.mono);
  drawDeck(ctx, box.x + 14, box.y + 62, 42, 58, state.you.deck.length, INK.cinnabar);

  const box2 = LAYOUT.yourCase;
  const mine = scoreCase(state.you.case);
  const theirs = scoreCase(state.rival.case);
  panel(ctx, box2.x, box2.y, box2.w, box2.h, 'rgba(127,215,196,0.05)', 'rgba(127,215,196,0.20)');
  spaced(ctx, 'YOUR CASE', box2.x + 16, box2.y + 22, 11, PALETTE.you, 'left', FONT.ui, '700', 2);
  label(ctx, `WARD ${mine.ward}`, box2.x + box2.w - 16, box2.y + 22, 11, mine.ward > 0 ? '#7fd7a8' : PALETTE.dim, 'right', FONT.mono, '700');
  drawCase(ctx, state.you.case, box2.x + 16, box2.y + 34, true, clock, state);
  caseTotal(ctx, box2.x + box2.w - 22, box2.y + box2.h - 20, mine, theirs.total, 'right');
}

/** The four slots of a case, filled left to right, the next one ringed when it is yours to fill.
 *  While a pull is being read, the case still shows the cards it was read against. */
function drawCase(ctx, cards, x, y, mine, clock, state) {
  const { w, h, gap } = LAYOUT.slot;
  const beat = state.beat !== null && state.beat.kind === 'pull' ? state.beat : null;
  const shown = beat !== null ? (mine ? beat.myCards : beat.theirCards) : cards;
  for (let i = 0; i < RULES.caseMax; i += 1) {
    const cx = x + i * (w + gap);
    if (i < shown.length) {
      drawCard(ctx, shown[i], cx, y, w, h, { scale: 1 });
    } else {
      const active = mine && i === shown.length && canStage(state);
      drawSlot(ctx, cx, y, w, h, active);
      if (active) {
        label(ctx, 'STAGE', cx + w / 2, y + h / 2 + 4, 10, 'rgba(232,196,122,0.75)', 'center', FONT.mono, '700');
      }
    }
  }
}

/** A case's total, with its combinations named under it. */
function caseTotal(ctx, x, y, score, other, align) {
  label(ctx, String(score.total), x, y - 12, 40, PALETTE.paper, align, FONT.display, '700');
  const combos = score.combos.map((combo) => combo.name).join(' · ');
  if (combos !== '') label(ctx, combos, x, y + 6, 11, PALETTE.gold, align, FONT.mono, '700');
}

/** The proof band: the lead, the damage a pull would deal, and the pull button. */
function drawProofBand(ctx, state, clock) {
  const box = LAYOUT.proof;
  const mine = scoreCase(state.you.case);
  const theirs = scoreCase(state.rival.case);
  const lead = mine.total - theirs.total;
  const damage = Math.min(Math.max(lead, 0), RULES.damageCap) - theirs.ward;
  const hurt = Math.min(Math.max(-lead, 0), RULES.damageCap) - mine.ward;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(232,196,122,0.06)', 'rgba(232,196,122,0.28)', 12, 1.2);

  spaced(ctx, 'THE PROOF', box.x + 24, box.y + 26, 11, PALETTE.gold, 'left', FONT.ui, '700', 3);
  label(ctx, 'A pull deals the lead between the cases. Whoever leads, damages the other.', box.x + 24, box.y + 48, 12, PALETTE.muted, 'left', FONT.ui);

  const mid = box.x + box.w * 0.42;
  label(ctx, lead >= 0 ? `LEAD +${lead}` : `LEAD ${lead}`, mid, box.y + 74, 42, lead > 0 ? PALETTE.you : lead < 0 ? PALETTE.rival : PALETTE.muted, 'center', FONT.display, '700');
  arrow(ctx, mid + 130, box.y + 60, 46, lead > 0 ? PALETTE.you : PALETTE.rival);
  const shown = Math.max(0, lead > 0 ? damage : hurt);
  label(ctx, `${shown}`, mid + 210, box.y + 74, 46, shown > 0 ? PALETTE.hurt : PALETTE.muted, 'left', FONT.display, '700');
  label(ctx, lead > 0 ? 'TO THE ASSESSOR' : lead < 0 ? 'TO YOU' : 'NO DAMAGE', mid + 130, box.y + 92, 10, PALETTE.muted, 'left', FONT.mono, '700');

  // The pull button, live only on the player's move.
  const bx = box.x + box.w - 250;
  const by = box.y + 24;
  const bw = 226;
  const bh = 56;
  const live = canPull(state);
  roundRect(ctx, bx, by, bw, bh, 9);
  ctx.fillStyle = live ? 'rgba(232,196,122,0.92)' : 'rgba(120,130,150,0.14)';
  ctx.fill();
  if (live) {
    ctx.strokeStyle = 'rgba(255,240,200,0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  label(ctx, 'PULL THE PROOF', bx + bw / 2, by + 30, 15, live ? '#221a08' : PALETTE.dim, 'center', FONT.ui, '700');
  label(ctx, '[SPACE]', bx + bw / 2, by + 46, 10, live ? 'rgba(34,26,8,0.7)' : PALETTE.dim, 'center', FONT.mono, '700');
}

/** The player's hand: big cards, lifted on hover or pick, with the key that stages them. */
function drawHand(ctx, state, hover, clock) {
  const box = LAYOUT.hand;
  const { w, h } = LAYOUT.handCard;
  const count = state.you.hand.length;
  const gap = count > 5 ? 12 : 18;
  const total = count * w + Math.max(0, count - 1) * gap;
  const startX = box.x + (box.w - total) / 2;
  spaced(ctx, 'YOUR HAND', box.x + 4, box.y + 16, 11, PALETTE.muted, 'left', FONT.ui, '700', 2);
  label(ctx, 'click a card to stage it · SPACE pulls the proof · P passes', box.x + box.w, box.y + 16, 11, PALETTE.dim, 'right', FONT.mono);

  for (let i = 0; i < count; i += 1) {
    const card = state.you.hand[i];
    const x = startX + i * (w + gap);
    const isHover = hover === i;
    const picked = state.pick === i;
    const lift = (isHover || picked ? 16 : 0) + Math.sin(clock * 1.6 + i) * 1.2;
    const playable = canStage(state);
    drawCard(ctx, card, x, box.y + 26 - lift, w, h, {
      lift,
      scale: picked ? 1.03 : 1,
      glow: isHover && playable,
      dim: !playable && !isHover,
    });
  }
  if (count === 0) label(ctx, 'your hand is empty: pull the proof', box.x + box.w / 2, box.y + 100, 14, PALETTE.dim, 'center', FONT.ui);
}

/** The last four lines of the duel's log. */
function drawLog(ctx, state) {
  const box = LAYOUT.log;
  ctx.fillStyle = 'rgba(9,12,18,0.9)';
  ctx.fillRect(0, box.y, 1280, box.h);
  rule(ctx, 0, box.y, 1280, 'rgba(232,196,122,0.2)');
  const last = state.log[state.log.length - 1] ?? '';
  label(ctx, last, 24, box.y + 26, 12, PALETTE.text, 'left', FONT.mono);
  const before = state.log[state.log.length - 2] ?? '';
  if (before !== '') label(ctx, before, 700, box.y + 26, 11, PALETTE.dim, 'left', FONT.mono);
}

/** The intent panel: what the Assessor means to do, and how to spoil it. */
function drawIntent(ctx, state, clock) {
  const box = LAYOUT.intent;
  const intent = readIntent(state);
  const mine = scoreCase(state.you.case);
  const theirs = scoreCase(state.rival.case);
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(224,160,160,0.06)', 'rgba(224,160,160,0.3)', 12, 1.2);
  spaced(ctx, 'THE ASSESSOR INTENDS', box.x + 16, box.y + 24, 11, PALETTE.rival, 'left', FONT.ui, '700', 2);

  if (intent.kind === 'pull') {
    label(ctx, 'TO PULL', box.x + 16, box.y + 58, 24, PALETTE.rival, 'left', FONT.display, '700');
    label(ctx, `at a lead of ${intent.need}`, box.x + 16, box.y + 78, 13, PALETTE.text, 'left', FONT.ui);
    const spoil = theirs.total - mine.total + 1;
    wrap(ctx, `Overtake its case by ${Math.max(1, spoil)} and its pull deals nothing: it needs a lead of ${intent.need}.`, box.x + 16, box.y + 104, box.w - 32, 12, PALETTE.muted, FONT.ui, '400', 17);
  } else {
    const card = intent.card;
    label(ctx, 'TO STAGE', box.x + 16, box.y + 58, 24, PALETTE.rival, 'left', FONT.display, '700');
    const ink = INK[card.ink];
    glyph(ctx, ink.glyph, box.x + 32, box.y + 86, 11, ink.colour);
    label(ctx, `${card.value} of ${ink.name}`, box.x + 50, box.y + 91, 14, PALETTE.text, 'left', FONT.ui, '700');
    wrap(ctx, `It is ${intent.lead >= 0 ? '+' : ''}${intent.lead} now and wants ${intent.need}. Its ${ink.role.toLowerCase()} role: ${ink.note}.`, box.x + 16, box.y + 118, box.w - 32, 12, PALETTE.muted, FONT.ui, '400', 17);
  }

  // Its case, its ward and its hand, restated small: the read in one place.
  label(ctx, `ITS CASE ${theirs.total}  ·  WARD ${theirs.ward}  ·  HAND ${state.rival.hand.length}`, box.x + 16, box.y + box.h - 14, 11, PALETTE.dim, 'left', FONT.mono, '700');
}

/** The ink key: each ink's shape, name and role, printed so the depth is visible in a still. */
function drawKey(ctx, state) {
  const box = LAYOUT.key;
  panel(ctx, box.x, box.y, box.w, box.h, 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.10)', 12);
  spaced(ctx, 'THE FOUR INKS', box.x + 16, box.y + 22, 11, PALETTE.gold, 'left', FONT.ui, '700', 2);
  const rows = [
    ['cinnabar', 'VEIN', '+1 a Cinnabar'],
    ['viridian', 'BULWARK', 'ward 2 a card'],
    ['ultramarine', 'GLOSS', 'draw a card'],
    ['ochre', 'SEAL', '+2 the highest'],
  ];  rows.forEach((row, index) => {
    const y = box.y + 48 + index * 30;
    const ink = INK[row[0]];
    glyph(ctx, ink.glyph, box.x + 28, y - 5, 10, ink.colour);
    label(ctx, row[1], box.x + 48, y, 12, ink.pale, 'left', FONT.ui, '700');
    label(ctx, row[2], box.x + 48, y + 13, 11, PALETTE.muted, 'left', FONT.ui);
  });
  label(ctx, `PAIR +${COMBOS[0].bonus} · RUN +${COMBOS[1].bonus} · BOND +${COMBOS[2].bonus}`, box.x + 16, box.y + box.h - 12, 11, PALETTE.gold, 'left', FONT.mono, '700');
}

/** Damage numbers and HELD marks, drifting up and fading. */
function drawFloats(ctx, state) {
  for (const float of state.floats) {
    const box = float.who === 'you' ? LAYOUT.you : LAYOUT.rival;
    const t = float.clock / 1.8;
    const rise = t * 34;
    const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
    const colour = float.kind === 'held' ? PALETTE.muted : PALETTE.hurt;
    label(ctx, float.text, box.x + box.w - 40, box.y + 60 - rise, float.kind === 'held' ? 22 : 40, colour, 'right', FONT.display, '700');
    ctx.restore();
  }
}

/** The moment of a pull: a wash of colour over the table, a banner over the proof band with the
 *  lead, the ward and the number it deals, and a heavy damage number beside the ledger it hits. The
 *  table itself stays visible, so the still reads as the game at the instant the proof is read. */
function drawPullBeat(ctx, state, clock) {
  const beat = state.beat;
  if (beat === null) return;
  const t = Math.min(1, beat.clock / 0.24);
  ctx.save();
  ctx.globalAlpha = 0.2 * t;
  ctx.fillStyle = beat.damage > 0 ? (beat.by === 'you' ? '#7fd7c4' : '#e8542f') : beat.against > 0 ? '#e8542f' : '#8d97a8';
  ctx.fillRect(0, 58, 1280, 690);
  ctx.restore();

  const box = LAYOUT.proof;
  const cx = box.x + box.w / 2;
  const rise = t * 5;
  ctx.save();
  ctx.globalAlpha = t;

  panel(ctx, box.x + 6, box.y + 4 - rise, box.w - 12, box.h - 8, 'rgba(8,11,17,0.9)', 'rgba(232,196,122,0.6)', 12, 1.6);
  spaced(ctx, beat.by === 'rival' ? 'THE ASSESSOR READS THE PROOF' : 'YOU READ THE PROOF', box.x + 26, box.y + 28 - rise, 12, PALETTE.gold, 'left', FONT.ui, '700', 4);

  label(ctx, String(beat.mine.total), box.x + 26, box.y + 82 - rise, 44, PALETTE.paper, 'left', FONT.display, '700');
  label(ctx, beat.by === 'you' ? 'YOUR CASE' : 'ITS CASE', box.x + 26, box.y + 98 - rise, 10, PALETTE.you, 'left', FONT.mono, '700');
  label(ctx, String(beat.theirs.total), box.x + 300, box.y + 82 - rise, 44, PALETTE.paper, 'left', FONT.display, '700');
  label(ctx, beat.by === 'you' ? 'ITS CASE' : 'YOUR CASE', box.x + 300, box.y + 98 - rise, 10, PALETTE.rival, 'left', FONT.mono, '700');

  label(ctx, `LEAD ${beat.lead >= 0 ? '+' : ''}${beat.lead}`, cx - 40, box.y + 46 - rise, 15, PALETTE.muted, 'center', FONT.mono, '700');
  label(ctx, `WARD ${beat.theirs.ward}`, cx - 40, box.y + 66 - rise, 12, PALETTE.dim, 'center', FONT.mono, '700');
  arrow(ctx, cx + 6, box.y + 54 - rise, 40, PALETTE.gold);

  const big = beat.damage > 0 ? beat.damage : beat.against > 0 ? beat.against : 0;
  const who = beat.damage > 0
    ? (beat.by === 'you' ? 'TO THE ASSESSOR' : 'TO YOU')
    : beat.against > 0
      ? (beat.by === 'you' ? 'TO YOU' : 'TO THE ASSESSOR')
      : 'HELD: NO DAMAGE';
  label(ctx, big > 0 ? String(big) : '0', cx + 60, box.y + 84 - rise, 54, big > 0 ? PALETTE.hurt : PALETTE.muted, 'left', FONT.display, '700');
  label(ctx, who, cx + 128, box.y + 82 - rise, 11, PALETTE.muted, 'left', FONT.mono, '700');
  ctx.restore();

  // The damage lands beside the ledger it hits, big enough to read at thumbnail size.
  if (big > 0) {
    const target = (beat.damage > 0 ? 'rival' : 'you');
    const side = target === 'you' ? LAYOUT.you : LAYOUT.rival;
    ctx.save();
    ctx.globalAlpha = t;
    label(ctx, `-${big}`, side.x + side.w - 20, side.y + 70 - rise, 56, PALETTE.hurt, 'right', FONT.display, '700');
    ctx.restore();
  }
}
