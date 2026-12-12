import { GROUND, INK, W, ctx, hit, keyText, panel, sfx, text, wrap } from '../../engine/core.js';
import { animate, drawFighter, makeFighter } from '../../engine/fighter.js';
import { drawMiniEnd, drawMiniIntro } from '../../engine/mini.js';
import { finishFrame } from '../../engine/paint.js';
import { bg } from '../../engine/ui.js';
import { HaggleView } from '../../view3d/games/haggle.js';
import { canShow3D } from '../../view3d/theatre.js';
/* Chapter 5's market game: haggling over the caravan's silk at a stall in the bazaar of Gulansharo. Invented for the
   game: in the poem Avtandil lives in the city as the chief of a caravan of merchants (stanzas 1040-1053), and Usam
   calls him "a very hard bargainer". A scene plays it with `yield mini(makeHaggle(opts))`.

   How it plays: a needle sweeps along the price bar. The green band on the bar is what the buyer will pay, and its gold
   tip is the most he will pay. Press Space to call the price the needle points at.
     - Inside the band, he pays it. In the gold tip, you have driven a hard bargain.
     - Past the band, he takes offence: he loses patience, his best price drops, and the needle sweeps faster.
       When his patience runs out he walks away, and that sale is lost.
     - Below the band, he pays gladly, and you have sold too cheap.

   opts: { title, sub, bg, sellerLook, buyers: [buyer...] }, where a buyer is
     { name, look, low, top, speed, patience, drop, greet, offended: [line...], sold, cheap, leave }
       low, top    the least and the most he will pay, in gold
       speed       how fast the needle sweeps, in lengths of the bar per second
       patience    how many prices he will hear that are too high, before he walks away
       drop        how much his best price falls each time he is offended, in gold
       greet, sold, cheap, leave, offended   what he says when he comes, buys, buys cheap, walks away, is offended
   result: { sales: [{ name, price }], total }, price 0 for a buyer who walked away. */

const BAR_LEFT = 290; // the price bar, in screen pixels
const BAR_WIDTH = 700;
const BAR_Y = 650;
const MAX_PRICE = 100; // gold at the right end of the bar
const TIP_WIDTH = 6; // the gold tip of a buyer's band, in gold
const SELLER_X = 390;
const BUYER_X = 890;
const OFFSTAGE_X = W + 120; // where a buyer walks in from and out to
const WALK_TIME = 1.1; // seconds to walk to the stall or away from it
const REPLY_TIME = 1.5; // seconds a buyer's answer stays before the game goes on
const KEY_DELAY = 0.35; // seconds after the needle starts before a press counts, so a held key can't call by mistake

const priceAt = needle => Math.round(needle * MAX_PRICE);
const barX = price => BAR_LEFT + (price / MAX_PRICE) * BAR_WIDTH;

export function makeHaggle(opts) {
  const seller = makeFighter({
    name: 'Avtandil',
    look: opts.sellerLook,
    x: SELLER_X,
    facing: 1,
    state: 'stand',
    pose: 'stand',
  });
  const game = {
    done: false,
    result: null,
    phase: 'intro', // intro, arrive, call, reply, leave, end
    t: 0, // seconds in the current phase
    index: -1, // which of the buyers is at the stall
    buyer: null, // his figure
    deal: null, // this sale: { low, top, speed, patience } (top and speed change as he is offended)
    outcome: null, // how the last call went: 'offended', 'sold', 'cheap' or 'left'
    needle: 0, // where the needle points along the bar: 0 is nothing, 1 is MAX_PRICE
    direction: 1, // which way the needle is sweeping
    bubble: '', // what the buyer is saying
    sales: [],
    texts: [], // words that float up and fade: { x, y, str, color, t }
  };
  const floatText = (x, y, str, color) => game.texts.push({ x, y, str, color, t: 0 });
  const setPhase = phase => {
    game.phase = phase;
    game.t = 0;
  };

  function nextBuyer() {
    game.index++;
    const spec = opts.buyers[game.index];
    if (!spec) {
      const total = game.sales.reduce((sum, sale) => sum + sale.price, 0);
      game.result = { sales: game.sales, total };
      setPhase('end');
      return;
    }
    game.buyer = makeFighter({
      name: spec.name,
      look: spec.look,
      x: OFFSTAGE_X,
      facing: -1,
      state: 'stand',
      pose: 'stand',
    });
    game.deal = { low: spec.low, top: spec.top, speed: spec.speed, patience: spec.patience };
    game.bubble = spec.greet;
    game.needle = 0;
    game.direction = 1;
    setPhase('arrive');
  }

  // the player calls the price the needle points at
  function callPrice() {
    const spec = opts.buyers[game.index];
    const deal = game.deal;
    const price = priceAt(game.needle);
    const markX = barX(price);
    if (price > deal.top) {
      deal.patience--;
      if (deal.patience <= 0) {
        game.outcome = 'left';
        game.bubble = spec.leave;
        game.sales.push({ name: spec.name, price: 0 });
        floatText(markX, BAR_Y - 60, 'He walks away', '#ff9a7a');
        sfx('lose');
      } else {
        game.outcome = 'offended';
        const lines = spec.offended;
        game.bubble = lines[(spec.patience - deal.patience - 1) % lines.length];
        deal.top = Math.max(deal.low + TIP_WIDTH, deal.top - spec.drop);
        deal.speed *= 1.2;
        floatText(markX, BAR_Y - 60, 'Too much!', '#ff9a7a');
        sfx('wrong');
      }
    } else if (price >= deal.low) {
      game.outcome = 'sold';
      game.bubble = spec.sold;
      game.sales.push({ name: spec.name, price });
      const hard = price > deal.top - TIP_WIDTH;
      floatText(
        markX,
        BAR_Y - 60,
        hard ? `A hard bargain! ${price} gold` : `${price} gold`,
        '#ffe2a0',
      );
      sfx('coin');
    } else {
      game.outcome = 'cheap';
      game.bubble = spec.cheap;
      game.sales.push({ name: spec.name, price });
      floatText(markX, BAR_Y - 60, `Too cheap: ${price} gold`, '#d8e0f0');
      sfx('coin');
    }
    setPhase('reply');
  }

  game.update = function (dt) {
    game.t += dt;
    animate(seller, dt);
    if (game.buyer) animate(game.buyer, dt);
    for (const floating of game.texts) {
      floating.t += dt;
      floating.y -= 30 * dt;
    }
    game.texts = game.texts.filter(floating => floating.t < 1.4);
    switch (game.phase) {
      case 'intro':
        if (game.t > 2.2 || hit['enter']) nextBuyer();
        break;
      case 'arrive': {
        const k = Math.min(1, game.t / WALK_TIME);
        game.buyer.x = OFFSTAGE_X + (BUYER_X - OFFSTAGE_X) * k;
        game.buyer.walking = k < 1;
        game.buyer.state = k < 1 ? 'stand' : 'talk';
        if (k >= 1 && game.t > WALK_TIME + 1.2) {
          game.buyer.state = 'stand';
          setPhase('call');
        }
        break;
      }
      case 'call': {
        // the needle sweeps from end to end of the bar and back
        game.needle += game.direction * game.deal.speed * dt;
        if (game.needle > 1) {
          game.needle = 2 - game.needle;
          game.direction = -1;
        } else if (game.needle < 0) {
          game.needle = -game.needle;
          game.direction = 1;
        }
        if (game.t > KEY_DELAY && (hit[' '] || hit['e'] || hit['j'])) callPrice();
        break;
      }
      case 'reply':
        game.buyer.state = 'talk';
        if (game.t > REPLY_TIME) {
          game.buyer.state = 'stand';
          if (game.outcome === 'offended') setPhase('call');
          else setPhase('leave');
        }
        break;
      case 'leave': {
        const k = Math.min(1, game.t / WALK_TIME);
        game.buyer.facing = 1;
        game.buyer.walking = true;
        game.buyer.x = BUYER_X + (OFFSTAGE_X - BUYER_X) * k;
        if (k >= 1) nextBuyer();
        break;
      }
      case 'end':
        if (game.t > 0.5 && (hit['enter'] || hit[' '])) game.done = true;
        break;
    }
  };

  let view = null; // the 3D view (view3d/games/haggle.js), made when the game is first drawn in 3D
  game.render = function () {
    if (canShow3D()) {
      if (!view) view = new HaggleView(opts, seller);
      view.draw(game);
    } else {
      ctx.drawImage(bg(opts.bg), 0, 0);
      drawStall();
      drawFighter(seller);
      if (game.buyer) drawFighter(game.buyer);
    }
    finishFrame();
    drawBubble();
    if (game.buyer && game.phase !== 'end') drawBar();
    for (const floating of game.texts) {
      ctx.globalAlpha = 1 - Math.max(0, (floating.t - 0.8) / 0.6);
      text(floating.str, floating.x, floating.y, 24, floating.color, 'center', true, '600');
    }
    ctx.globalAlpha = 1;
    const taken = game.sales.reduce((sum, sale) => sum + sale.price, 0);
    text(opts.title, 60, 44, 26, '#f6e8cc', 'left', true);
    text(`Taken: ${taken} gold`, W - 60, 44, 24, '#f6e8cc', 'right', true);
    if (game.phase === 'intro') drawMiniIntro(opts.title, opts.sub, game.t);
    if (game.phase === 'end') drawMiniEnd('The stall is bare', endLines(), game.t);
  };

  function endLines() {
    const lines = game.sales.map(sale =>
      sale.price > 0 ? `${sale.name}: ${sale.price} gold` : `${sale.name}: walked away`,
    );
    lines.push(`In all, ${game.result.total} gold for your purse.`);
    return lines;
  }

  // the stall between them: a trestle under an awning, with bolts of silk on it
  function drawStall() {
    const left = 520;
    const right = 760;
    const top = GROUND - 78;
    ctx.fillStyle = '#5a3e26';
    ctx.fillRect(left + 12, top + 10, 10, 78);
    ctx.fillRect(right - 22, top + 10, 10, 78);
    ctx.fillStyle = '#8a5a3a';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(left, top, right - left, 14);
    ctx.strokeRect(left, top, right - left, 14);
    const bolts = ['#c84a3a', '#2f6a6a', '#e3b85a', '#7a4a8a', '#efe0c8', '#2a5a8a'];
    bolts.forEach((color, i) => {
      const x = left + 20 + (i % 3) * 70;
      const y = top - 22 - Math.floor(i / 3) * 22;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, 62, 22, 10);
      ctx.fill();
      ctx.stroke();
    });
  }

  // what the buyer says, in a bubble over his head
  function drawBubble() {
    if (!game.buyer || !game.bubble || game.phase === 'intro' || game.phase === 'end') return;
    const lines = wrap(game.bubble, 380, 19, true);
    const width = 420;
    const height = 44 + lines.length * 26;
    const head = (view && view.overBuyersHead()) || { x: game.buyer.x, y: 300 };
    const x = Math.min(W - width - 20, head.x - width / 2);
    const y = Math.max(70, head.y - height);
    panel(x, y, width, height, 0.72, 14);
    text(game.buyer.name, x + 20, y + 22, 18, '#e3b85a', 'left', false, '600');
    lines.forEach((line, i) => text(line, x + 20, y + 50 + i * 26, 19, '#f3e6cc', 'left', true));
  }

  // the price bar: the buyer's band, its gold tip, the needle, and how much patience he has left
  function drawBar() {
    const deal = game.deal;
    panel(BAR_LEFT - 50, BAR_Y - 60, BAR_WIDTH + 100, 124, 0.7, 14);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(18,10,6,0.85)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(BAR_LEFT, BAR_Y);
    ctx.lineTo(BAR_LEFT + BAR_WIDTH, BAR_Y);
    ctx.stroke();
    ctx.lineCap = 'butt';
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#6a9a4e';
    ctx.beginPath();
    ctx.moveTo(barX(deal.low), BAR_Y);
    ctx.lineTo(barX(deal.top - TIP_WIDTH), BAR_Y);
    ctx.stroke();
    ctx.strokeStyle = '#e3b85a';
    ctx.beginPath();
    ctx.moveTo(barX(deal.top - TIP_WIDTH), BAR_Y);
    ctx.lineTo(barX(deal.top), BAR_Y);
    ctx.stroke();
    // a mark every ten gold
    ctx.strokeStyle = 'rgba(243,230,204,0.55)';
    ctx.lineWidth = 1.5;
    for (let price = 0; price <= MAX_PRICE; price += 10) {
      const x = barX(price);
      ctx.beginPath();
      ctx.moveTo(x, BAR_Y + 10);
      ctx.lineTo(x, BAR_Y + 16);
      ctx.stroke();
      text(String(price), x, BAR_Y + 27, 13, '#cdbb98', 'center', false);
    }
    // the needle, and the price it points at
    const needleX = barX(game.needle * MAX_PRICE);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(needleX, BAR_Y - 20);
    ctx.lineTo(needleX, BAR_Y + 12);
    ctx.stroke();
    ctx.strokeStyle = '#f6e2b0';
    ctx.lineWidth = 3;
    ctx.stroke();
    text(`${priceAt(game.needle)}`, needleX, BAR_Y - 34, 18, '#f6e2b0', 'center', false, '600');
    // his patience: one mark for each price too high that he will still hear
    const spec = opts.buyers[game.index];
    const patienceX = BAR_LEFT + BAR_WIDTH - spec.patience * 18;
    text('Patience', patienceX - 14, BAR_Y - 40, 14, '#cdbb98', 'right', true);
    for (let i = 0; i < spec.patience; i++) {
      ctx.fillStyle = i < deal.patience ? '#e3b85a' : 'rgba(243,230,204,0.2)';
      ctx.beginPath();
      ctx.arc(patienceX + i * 18, BAR_Y - 40, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (game.phase === 'call') {
      keyText(
        'Call your price: {Space}      The gold tip is the most he will pay',
        W / 2,
        BAR_Y + 48,
        15,
        '#efe2c8',
      );
    }
  }

  return game;
}
