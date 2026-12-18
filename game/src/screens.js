// The title and ending screens, sharing the same felt backdrop.
import { FONT, PALETTE, RIVAL, RULES, SUITS, SUIT_BY_KEY, VIEW } from './config.js';
import { cardFace, drop, dropRow, label, panel, stamp, write } from './brushes.js';

// The felt, grain and vignette shared by every screen.
export function backdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, PALETTE.feltTop);
  g.addColorStop(0.55, PALETTE.feltMid);
  g.addColorStop(1, PALETTE.feltLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.globalAlpha = 0.04;
  ctx.strokeStyle = PALETTE.brass;
  for (let i = 0; i < 160; i += 1) {
    const x = (i * 977) % VIEW.w;
    const y = (i * 613) % VIEW.h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 26 + (i % 7) * 10, y + ((i % 5) - 2) * 2);
    ctx.stroke();
  }
  ctx.restore();
  const v = ctx.createRadialGradient(VIEW.w / 2, VIEW.h * 0.45, 160, VIEW.w / 2, VIEW.h * 0.45, 780);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

// The title screen: name, premise, suit chips, three sample cards and the seed.
export function paintTitle(ctx, seed) {
  backdrop(ctx);
  write(ctx, 'DRY WELL', VIEW.w / 2, 172, {
    font: FONT.display, size: 116, colour: PALETTE.light, align: 'center', weight: '700', spacing: 12,
    shadow: { colour: 'rgba(0,0,0,0.6)', blur: 24, y: 6 },
  });
  write(ctx, 'Two caravans, ten drops of water, twelve rounds, and a rival who never blinks.', VIEW.w / 2, 214, {
    size: 15, colour: 'rgba(234,219,184,0.62)', align: 'center', spacing: 0.6,
  });

  const pw = 760;
  const px = (VIEW.w - pw) / 2;
  panel(ctx, px, 250, pw, 118, PALETTE.paper, PALETTE.paperEdge, 12, 1.5);
  const lines = [
    'The well is dry and the road is long. Vesper lays two cards each round, one shown, one in the wings.',
    'Answer with up to two cards. Pairs, ladders, the lit suit and SALT and MOTH decide the pull.',
    'Lose the pull and your caravan loses water. Empty the rival, or hold more drops at round twelve.',
  ];
  lines.forEach((line, i) => {
    write(ctx, line, px + 30, 288 + i * 28, { size: 14, colour: PALETTE.ink });
  });

  const chipW = 168;
  const gap = 14;
  const startX = (VIEW.w - (chipW * 4 + gap * 3)) / 2;
  SUITS.forEach((s, i) => {
    const cx = startX + i * (chipW + gap);
    panel(ctx, cx, 392, chipW, 46, 'rgba(18,60,58,0.8)', s.colour, 23, 1.6);
    write(ctx, s.glyph, cx + 22, 415, { size: 20, colour: s.colour, baseline: 'middle' });
    write(ctx, s.name, cx + 48, 415, { size: 14, colour: PALETTE.light, baseline: 'middle', weight: '700', spacing: 1.4 });
    write(ctx, s.power, cx + chipW - 16, 415, { size: 11, colour: PALETTE.dim, align: 'right', baseline: 'middle' });
  });

  const sample = [
    { suit: 'iron', value: 8 },
    { suit: 'moth', value: 6 },
    { suit: 'salt', value: 4 },
  ];
  const cw = 132;
  const ch = 180;
  const sg = 22;
  const sx = (VIEW.w - (cw * 3 + sg * 2)) / 2;
  sample.forEach((card, i) => {
    cardFace(ctx, card, sx + i * (cw + sg), 470, cw, ch, { power: true });
  });

  write(ctx, 'PAIR pays +3, IRON +5 · LADDER pays +2 · the lit suit pays +2 a card', VIEW.w / 2, 690, {
    size: 13, colour: 'rgba(234,219,184,0.62)', align: 'center',
  });

  const bw = 420;
  panel(ctx, (VIEW.w - bw) / 2, 706, bw, 54, PALETTE.gold, '#F0C766', 8, 1.5);
  write(ctx, 'PRESS ENTER TO OPEN THE WELL', VIEW.w / 2, 739, { size: 17, colour: '#20261F', align: 'center', weight: '700', spacing: 1.6 });

  write(ctx, 'ENTER to begin · click a card to pick it · SPACE to hold the round · R to restart', VIEW.w / 2, 782, {
    size: 11, colour: 'rgba(234,219,184,0.42)', align: 'center',
  });
  write(ctx, `seed ${seed}`, VIEW.w - 24, 782, { size: 11, colour: 'rgba(234,219,184,0.32)', align: 'right', font: FONT.mono });
}

// The ending screen, one function for both outcomes.
export function paintEnd(ctx, duel, won) {
  backdrop(ctx);
  const gold = PALETTE.gold;
  write(ctx, won ? 'THE WELL IS YOURS' : 'THE WELL RUNS DRY', VIEW.w / 2, 150, {
    font: FONT.display, size: 76, colour: won ? gold : PALETTE.blood, align: 'center', weight: '700', spacing: 6,
    shadow: { colour: 'rgba(0,0,0,0.65)', blur: 26, y: 6 },
  });
  write(ctx, won
    ? 'Vesper caps the well and rolls its cart away. Your barrels are the only ones still wet.'
    : `${RIVAL.name} takes the well. Your last drop goes into the sand and the road stays long.`,
  VIEW.w / 2, 192, { size: 15, colour: 'rgba(234,219,184,0.66)', align: 'center' });

  const pw = 720;
  const px = (VIEW.w - pw) / 2;
  panel(ctx, px, 224, pw, 146, PALETTE.paper, PALETTE.paperEdge, 12, 1.5);
  const cols = [
    { t: 'YOUR WATER', v: duel.you.drops, c: PALETTE.ink, x: px + 40, align: 'left' },
    { t: 'VESPER', v: duel.vane.drops, c: PALETTE.ink, x: px + pw - 40, align: 'right' },
  ];
  for (const c of cols) {
    label(ctx, c.t, c.x, 256, PALETTE.secondary, 11, c.align);
    write(ctx, String(c.v), c.x, 318, { font: FONT.display, size: 62, colour: c.c, align: c.align, weight: '700' });
    const rx = c.align === 'left' ? c.x + 10 : c.x - 10 - 9 * 19;
    dropRow(ctx, rx, 344, c.v, RULES.drops, 7, 19, PALETTE.waterDeep);
  }
  write(ctx, 'drops of water', px + pw / 2, 300, { size: 11, colour: PALETTE.secondary, align: 'center' });
  stamp(ctx, `ROUND ${duel.result ? duel.result.round : duel.round} DECIDED IT`, px + pw / 2, 352, PALETTE.blood, -0.03, 13);

  const aw = 1160;
  const ax = (VIEW.w - aw) / 2;
  panel(ctx, ax, 388, aw, 250, PALETTE.dark, PALETTE.darkEdge, 12, 1.5);
  label(ctx, 'ROUND BY ROUND', ax + 22, 414, PALETTE.dim, 11);
  const hist = duel.history;
  const colW = Math.min(84, (aw - 44) / Math.max(1, RULES.maxRounds));
  hist.forEach((h, i) => {
    const cx = ax + 22 + i * colW;
    write(ctx, String(h.round), cx + colW / 2 - 6, 442, { size: 12, colour: PALETTE.dim, align: 'center' });
    // A held round laid nothing, so it prints the word rather than two dashes a reader takes for missing data.
    if (h.held) {
      write(ctx, 'held', cx + colW / 2 - 6, 492, { size: 12, colour: PALETTE.dim, align: 'center', weight: '700' });
    } else {
      write(ctx, String(h.youTotal), cx + colW / 2 - 6, 476, { font: FONT.display, size: 24, colour: h.winner === 'you' ? PALETTE.gold : PALETTE.light, align: 'center', weight: '700' });
      write(ctx, String(h.vaneTotal), cx + colW / 2 - 6, 508, { font: FONT.display, size: 24, colour: h.winner === 'vane' ? PALETTE.water : PALETTE.dim, align: 'center' });
    }
    const barC = h.winner === 'you' ? PALETTE.gold : h.winner === 'vane' ? PALETTE.water : PALETTE.dim;
    ctx.fillStyle = barC;
    const bh = h.held ? 4 : 26;
    ctx.fillRect(cx + 6, 566 - bh, colW - 18, bh);
  });
  if (!hist.length) write(ctx, 'No round was settled.', ax + 22, 500, { size: 13, colour: PALETTE.dim });
  write(ctx, 'gold bar: you took the round · blue bar: Vesper took it', ax + 22, 614, { size: 11, colour: 'rgba(234,219,184,0.45)' });
  write(ctx, duel.result ? duel.result.reason : '', ax + aw - 22, 614, { size: 11, colour: 'rgba(234,219,184,0.45)', align: 'right' });

  const bw = 400;
  panel(ctx, (VIEW.w - bw) / 2, 668, bw, 54, PALETTE.gold, '#F0C766', 8, 1.5);
  write(ctx, 'PRESS R TO PLAY AGAIN', VIEW.w / 2, 701, { size: 17, colour: '#20261F', align: 'center', weight: '700', spacing: 1.6 });
  write(ctx, `seed ${duel.seed}`, VIEW.w / 2, 756, { size: 11, colour: 'rgba(234,219,184,0.35)', align: 'center', font: FONT.mono });
  void drop;
  void SUIT_BY_KEY;
}
