// The title and the two endings. The title sets the well and the trade in one frame, with three of the
// game's own cards laid out beneath it; the endings carry the final water count huge, a strip of every
// round's two pulls so the result has a visible cause, and one line of the well's own talk.
import { FONT, PALETTE, RIVAL, RULES, SUITS, VIEW } from './config.js';
import { cardFace, dropRow, label, panel, roundRect, stamp, write } from './brushes.js';

/** The well's dark water and its lamplight, shared by the title and the endings so the game reads as one place. */
function backdrop(ctx) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, PALETTE.well);
  g.addColorStop(0.62, '#0E3230');
  g.addColorStop(1, '#0A2624');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);

  ctx.save();
  ctx.globalAlpha = 0.15;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 27; i += 1) {
    const y = 30 + i * 30;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 32) {
      const wob = Math.sin(x * 0.006 + i * 0.7) * 10;
      if (x === 0) ctx.moveTo(x, y + wob);
      else ctx.lineTo(x, y + wob);
    }
    ctx.stroke();
  }
  ctx.restore();

  const glow = ctx.createRadialGradient(VIEW.w * 0.5, 330, 40, VIEW.w * 0.5, 380, 660);
  glow.addColorStop(0, 'rgba(224,168,46,0.28)');
  glow.addColorStop(1, 'rgba(224,168,46,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

/** The title: name, premise, the four trades as chips, three of the deck's cards and the key that starts it. */
export function paintTitle(ctx, seed) {
  backdrop(ctx);

  write(ctx, 'DRY WELL', VIEW.w * 0.5, 148, 104, PALETTE.sand, {
    weight: '700', font: FONT.display, align: 'center', spacing: 12,
  });
  write(ctx, 'a card duel for the last water', VIEW.w * 0.5, 196, 26, PALETTE.brass, {
    weight: '600', font: FONT.display, align: 'center', spacing: 3,
  });

  panel(ctx, 220, 222, 840, 112, 14, 'rgba(251,243,225,0.96)', 'rgba(224,168,46,0.5)');
  write(ctx, 'Two caravans, ten drops of water each, twelve rounds at a dry well.', VIEW.w * 0.5, 258, 23, PALETTE.ink, {
    weight: '700', font: FONT.display, align: 'center',
  });
  write(ctx, `${RIVAL.name} shows one card and keeps one in the wings. Beat its pull to spill its water,`, VIEW.w * 0.5, 292, 16, PALETTE.inkSoft, {
    weight: '600', align: 'center',
  });
  write(ctx, 'hold a round to redraw, and be the one still drinking when the well runs dry.', VIEW.w * 0.5, 316, 16, PALETTE.inkSoft, {
    weight: '600', align: 'center',
  });

  const chipW = 190;
  const totalW = chipW * SUITS.length + 16 * (SUITS.length - 1);
  for (let i = 0; i < SUITS.length; i += 1) {
    const suit = SUITS[i];
    const x = (VIEW.w - totalW) / 2 + i * (chipW + 16);
    roundRect(ctx, x, 350, chipW, 62, 10);
    ctx.fillStyle = suit.color;
    ctx.fill();
    write(ctx, suit.glyph, x + 22, 386, 26, PALETTE.white, { weight: '700', align: 'center', baseline: 'middle' });
    write(ctx, suit.name, x + 42, 380, 17, PALETTE.white, { weight: '800', spacing: 1.4 });
    write(ctx, suit.power, x + 42, 398, 12.5, 'rgba(20,34,36,0.82)', { weight: '700' });
  }

  const sample = [
    { suit: 'iron', value: 8 },
    { suit: 'moth', value: 7 },
    { suit: 'salt', value: 5 },
  ];
  const cardW = 108;
  const cardH = 150;
  const rowW = cardW * sample.length + 22 * (sample.length - 1);
  for (let i = 0; i < sample.length; i += 1) {
    cardFace(ctx, sample[i], (VIEW.w - rowW) / 2 + i * (cardW + 22), 428, cardW, cardH, { power: false });
  }
  write(ctx, 'PAIR two of a trade  ·  LADDER values that touch  ·  the lit trade pays +2 a card', VIEW.w * 0.5, 600, 14, 'rgba(234,219,184,0.78)', {
    weight: '600', align: 'center', spacing: 0.6,
  });

  roundRect(ctx, VIEW.w * 0.5 - 176, 618, 352, 54, 12);
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();
  write(ctx, 'PRESS ENTER TO OPEN THE WELL', VIEW.w * 0.5, 653, 17, PALETTE.well, {
    weight: '800', align: 'center', spacing: 1.2,
  });

  write(ctx, 'click a card · Enter to lay · Space to hold · R to restart', VIEW.w * 0.5, 700, 13, 'rgba(234,219,184,0.72)', {
    weight: '600', align: 'center', spacing: 1,
  });
  write(ctx, `well ${seed}`, VIEW.w * 0.5, 728, 11.5, 'rgba(234,219,184,0.45)', {
    weight: '600', align: 'center', font: FONT.mono,
  });
}

/** One ending, shared by the win and the loss so the two read as the same ritual, differently lit. */
export function paintEnd(ctx, duel, won) {
  backdrop(ctx);
  const accent = won ? PALETTE.water : PALETTE.rust;
  const title = won ? 'THE WELL IS YOURS' : 'THE WELL RUNS DRY';
  const line = won
    ? 'Vesper ropes off its skins and leaves you the water.'
    : 'Vesper drinks first, and your caravan moves on dry.';

  write(ctx, title, VIEW.w * 0.5, 132, 58, accent, {
    weight: '700', font: FONT.display, align: 'center', spacing: 5,
  });
  write(ctx, line, VIEW.w * 0.5, 166, 18, 'rgba(234,219,184,0.88)', { weight: '600', align: 'center' });

  panel(ctx, 240, 192, 800, 128, 14, 'rgba(251,243,225,0.96)', 'rgba(224,168,46,0.45)');
  write(ctx, 'YOU', 276, 222, 14, PALETTE.inkSoft, { weight: '800', spacing: 2 });
  write(ctx, `${duel.you.drops}`, 276, 280, 58, PALETTE.waterDeep, { weight: '800', font: FONT.display, baseline: 'middle' });
  dropRow(ctx, 276, 304, duel.you.drops, RULES.drops, 5);
  write(ctx, 'WATER LEFT', 344, 280, 12, PALETTE.inkSoft, { weight: '700', baseline: 'middle' });

  write(ctx, RIVAL.name, 662, 222, 14, PALETTE.inkSoft, { weight: '800', spacing: 2 });
  write(ctx, `${duel.vane.drops}`, 662, 280, 58, PALETTE.rust, { weight: '800', font: FONT.display, baseline: 'middle' });
  dropRow(ctx, 662, 304, duel.vane.drops, RULES.drops, 5);
  write(ctx, 'WATER LEFT', 730, 280, 12, PALETTE.inkSoft, { weight: '700', baseline: 'middle' });

  stamp(ctx, `DECIDED IN ROUND ${duel.round} OF ${RULES.maxRounds}`, 566, 350, 14, PALETTE.well, PALETTE.white);

  // The whole duel as a strip: every round's two pulls and who took it, so the ending has a visible cause.
  const strip = duel.history;
  if (strip.length > 0) {
    panel(ctx, 120, 378, 1040, 166, 12, 'rgba(18,60,58,0.9)', 'rgba(224,168,46,0.35)');
    label(ctx, 'ROUND BY ROUND', 144, 404, 12, 'rgba(234,219,184,0.72)');
    const colW = Math.min(104, Math.floor(920 / strip.length));
    const startX = 144;
    for (let i = 0; i < strip.length; i += 1) {
      const r = strip[i];
      const x = startX + i * colW;
      const mineWins = r.you > r.vane;
      const level = r.you === r.vane;
      write(ctx, `${i + 1}`, x, 430, 13, 'rgba(234,219,184,0.6)', { weight: '800', font: FONT.mono });
      write(ctx, `${r.you}`, x, 466, 30, mineWins ? PALETTE.water : level ? 'rgba(234,219,184,0.8)' : 'rgba(234,219,184,0.55)', {
        weight: '800', font: FONT.display,
      });
      write(ctx, `${r.vane}`, x, 498, 22, mineWins ? 'rgba(234,219,184,0.5)' : level ? 'rgba(234,219,184,0.8)' : PALETTE.rust, {
        weight: '700', font: FONT.display,
      });
      ctx.fillStyle = mineWins ? PALETTE.water : level ? 'rgba(234,219,184,0.4)' : PALETTE.rust;
      ctx.fillRect(x, 508, colW - 22, 5);
    }
    write(ctx, 'YOU', 144, 532, 11, PALETTE.water, { weight: '800', spacing: 1.6 });
    write(ctx, `${RIVAL.name}`, 190, 532, 11, PALETTE.rust, { weight: '800', spacing: 1.6 });
    write(ctx, `${strip.filter((r) => r.you > r.vane).length} rounds to you`, 1100, 532, 11, 'rgba(234,219,184,0.6)', {
      weight: '700', align: 'right', spacing: 0.6,
    });
  }

  roundRect(ctx, VIEW.w * 0.5 - 160, 566, 320, 50, 10);
  ctx.fillStyle = PALETTE.brass;
  ctx.fill();
  write(ctx, 'PRESS R TO PLAY AGAIN', VIEW.w * 0.5, 599, 17, PALETTE.well, { weight: '800', align: 'center', spacing: 1.2 });

  write(ctx, 'the well remembers every pull', VIEW.w * 0.5, 660, 12.5, 'rgba(234,219,184,0.42)', {
    weight: '600', align: 'center', spacing: 0.8,
  });
}
