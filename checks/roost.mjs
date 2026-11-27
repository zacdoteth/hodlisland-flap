// FUWARI · after the launch: whoever bought in to a round hangs at what the launcher would hand them this second against what they paid, and rises as their share unlocks.
// The house's launcher holds the buyers' coins and unlocks them evenly, 38.2% at the launch to all of it at "dawn"; claiming early takes only what has unlocked and leaves
// the rest to those who wait. So a buyer is worth 0.618 of what they paid at the launch and 1.618 at dawn, and height is price ÷ average buy: they start UNDER the line
// and rise through it. This holds the page to that.
//
//   node build.mjs && node test/roost.mjs [--soft]        exit code 1 if anything is not as it should be
//
// What it holds:
//   the launch     someone standing on the planks with their balloon tied leaves them when the round launches: out over the water, and down to 0.618×, under the line
//   the rise       with nothing but time passing they rise: the height is 1.618 × the unlocked part, read every frame, never a step; the balloon fills as it unlocks
//   the island     the launch is the island's moment too, whoever is watching: it is said once on the bus as it happens (the fireworks and the fanfare hang on that)
//   dawn           all of it unlocked is 1.618×, and the moment it is all out is marked once, for one who watched it come (never on arriving at a coin already unlocked)
//   the key        while they wait, BUY is CLAIM: a press opens what a claim would hand them now and what waiting hands them; the gold key asks the wallet for one
//                  transaction, to the launcher, fly(), no value
//   claimed        a claim is not a sale: they hold the coin, so they stay where they hang with their balloon (27 Nov; ?claimed=down is the parachute it had); the
//                  device remembers it; the key is BUY again; a second claim is not offered
//   coming back    arriving on a launched coin one has bought in to finds them hanging there, not on the planks
// The page here has no office and no chain: one island of the sample sea is marked as raising and then as launched at the harbour's door, and the wallet is a stand-in
// that keeps what it was asked (?wallet=shim). GPU on a Mac by default; --soft is software WebGL2.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), soft = process.argv.includes('--soft');
const LCH = '0x5227d90dd4e0526afd0ff181a765bc5614ae249b', ME = '0xabe0396eb93fff5b8cccef985bf4ca74d87e79e8';

const STEPS = `(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), F = window.__fuwari, out = {}, $ = (id) => document.getElementById(id);
  const asked = []; window.__shimWallet = { request: async ({ method, params }) => { asked.push({ method, params });
    if (method === 'eth_accounts' || method === 'eth_requestAccounts') return ['${ME}']; if (method === 'eth_getBalance') return '0x' + (4489000000000000000n).toString(16); if (method === 'eth_chainId') return '0x61';
    if (method === 'eth_sendTransaction') { await wait(700); return '0x' + 'cd'.repeat(32); } if (method === 'eth_getTransactionReceipt') return { status: '0x1', logs: [] }; return null; } };
  const press = (e) => { const r = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 11, pointerType: 'touch', isPrimary: true, button: 0 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); };
  const slide = async () => { const sl = $('amSl'), kb = $('amK'), r = kb.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, o = (dx) => ({ bubbles: true, cancelable: true, clientX: x + dx, clientY: y, pointerId: 12, pointerType: 'touch', isPrimary: true, button: 0 }); kb.dispatchEvent(new PointerEvent('pointerdown', o(0))); for (let i = 1; i <= 8; i++) { kb.dispatchEvent(new PointerEvent('pointermove', o((sl.clientWidth * i) / 8))); await wait(16); } kb.dispatchEvent(new PointerEvent('pointerup', o(sl.clientWidth))); };
  const pump = $('pump'), app = $('app'), b = F.WORLD.cur, hb = F.WORLD.harbour, id = b.id, H = F.HERO, V = F.VERBS, heard = []; for (const ev of ['launch', 'launchedIn', 'dawn', 'surfaced', 'claimed']) F.BUS.on(ev, () => heard.push(ev));
  let mark = {}; { const tag = (f) => (f && f.id === id ? { ...f, pre: mark.pre || null, ours: mark.ours || null } : f); for (const k of ['island', 'feed']) { const was = hb[k].bind(hb); hb[k] = (...a) => Promise.resolve(was(...a)).then((r) => (Array.isArray(r) ? r.map(tag) : tag(r))); } }
  const set = (m) => { mark = m; b.facts.pre = m.pre || null; b.facts.ours = m.ours || null; };
  const alt = () => +(H.pos.y).toFixed(3), state = () => ({ hero: H.state, onPier: H.onPier, balloon: H.balOn, m: H.m ? +H.m.toFixed(3) : null, y: alt(), rad: +H.rad.toFixed(3), key: pump.textContent.trim(), phase: V.phase });

  // a round, and a buy-in from the desk
  set({ pre: { launcher: '${LCH}', target: 3, raised: 0.5, deadline: Date.now() + 3600e3, open: true } }); await wait(900);
  press(pump); await wait(1500); const k = [...document.querySelectorAll('.desk .ladder button[data-amt]')][0]; if (!k) { out.err = 'no desk'; return JSON.stringify(out); } k.click(); await wait(300); await slide();
  for (let i = 0; i < 80 && !(V.phase === 'idle' && H.state === 'moored'); i++) await wait(100); await wait(900); out.moored = state(); out.kept = (F.STORE.s.raises || {})['${LCH}'] || null;

  // the round launches: all of it unlocks over thirty seconds
  const t0 = Date.now(); set({ ours: { launcher: '${LCH}', target: 3, launchedAt: t0, dawnAt: t0 + 30000, unlocked: 0.382 } });
  const trace = []; for (let i = 0; i < 40; i++) { await wait(100); trace.push([Date.now() - t0, H.state, alt(), H.m ? +H.m.toFixed(3) : null]); } out.launch = { after4s: state(), left: trace.find((x) => x[1] !== 'moored'), lowest: Math.min(...trace.map((x) => x[2])), trace: trace.filter((_, i) => i % 5 === 0) };
  // the rise: nothing but time
  const rise = []; for (let i = 0; i < 12; i++) { await wait(1000); rise.push([Math.round((Date.now() - t0) / 1000), H.m ? +H.m.toFixed(3) : null, alt(), +H.rad.toFixed(3)]); } out.rise = rise; out.mid = state();
  // the key while waiting, and what it opens
  press(pump); await wait(1200); out.sheet = { kind: app.dataset.sheet || '', words: (document.querySelector('#sheet') || { innerText: '' }).innerText.replace(/\\s+/g, ' ').slice(0, 420), go: (document.querySelector('[data-bi-go]') || { textContent: '' }).textContent.trim() };
  /* a press that is still down when the card is drawn again (it is, every second) must find its key still there: a key that is replaced under a finger gets no click */
  { const key = document.querySelector('#sheet [data-act=amCancel]'), r = key.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 21, pointerType: 'touch', isPrimary: true, button: 0 }; key.dispatchEvent(new PointerEvent('pointerdown', o)); await wait(1350); const same = document.querySelector('#sheet [data-act=amCancel]') === key; key.dispatchEvent(new PointerEvent('pointerup', o)); await wait(1300); out.heldKey = { same, drawnAgainAfter: document.querySelector('#sheet [data-act=amCancel]') !== key }; }
  F.SHEETS.close(); await wait(600);
  // dawn
  for (let i = 0; i < 40 && Date.now() - t0 < 31500; i++) await wait(500); set({ ours: { launcher: '${LCH}', target: 3, launchedAt: t0, dawnAt: t0 + 30000, unlocked: 1 } }); await wait(2500); out.dawn = state(); out.heard = heard.slice();
  // the claim
  asked.length = 0; press(pump); await wait(1200); const go = document.querySelector('[data-bi-go]'); if (go) go.click(); await wait(600); const tx = asked.find((q) => q.method === 'eth_sendTransaction'); out.claim = { tx: tx ? tx.params[0] : null };
  for (let i = 0; i < 120 && !(V.phase === 'idle' && V.kept && !V.busy); i++) await wait(100); await wait(1200); out.after = state(); out.keptUp = !!V.kept; out.mAfter = +(+H.m).toFixed(4); out.keptAfter = (F.STORE.s.raises || {})['${LCH}'] || null; out.sheetAfter = app.dataset.sheet || '';
  press(pump); await wait(1300); out.buyAfter = { kind: app.dataset.sheet || '', number: ($('amV') || { textContent: '' }).textContent.trim() }; F.SHEETS.close(); await wait(500);
  // coming back to a launched coin one is in: found hanging
  F.STORE.set('raises', { ['${LCH}']: { t: 0.25, at: Date.now(), id, who: '${ME}' } }); const t1 = Date.now(); set({ ours: { launcher: '${LCH}', target: 3, launchedAt: t1 - 15000, dawnAt: t1 + 15000, unlocked: 0.691 } }); heard.length = 0; await V.arrive(); await wait(2500); out.back = state(); set({ ours: { launcher: '${LCH}', target: 3, launchedAt: t1 - 30000, dawnAt: t1 - 1000, unlocked: 1 } }); F.STORE.set('raises', { ['${LCH}']: { t: 0.25, at: Date.now(), id, who: '${ME}' } }); await V.arrive(); await wait(1500); out.heardBack = heard.slice();
  // the flag never comes back down its mast while you are on the island: a reading older than the last one (the edge keeps copies) must not lower it
  { F.STORE.set('raises', {}); set({ pre: { launcher: '${LCH}', target: 3, raised: 2.8, deadline: Date.now() + 3600e3, open: true } }); await V.arrive(); await wait(3200); const h1 = b.hoist; set({ pre: { launcher: '${LCH}', target: 3, raised: 0.5, deadline: Date.now() + 3600e3, open: true } }); await wait(2600); const h2 = b.hoist; const t2 = Date.now(); set({ ours: { launcher: '${LCH}', target: 3, launchedAt: t2, dawnAt: t2 + 30000, unlocked: 0.382 } }); await wait(3200); out.flag = { nearlyFull: +h1.toFixed(3), afterAStaleReading: +h2.toFixed(3), launched: +b.hoist.toFixed(3) }; }
  // a coin of ours as it really comes in: by the door every real coin comes in by, a million tokens where the sea's own islands count a billion
  { const n2 = Date.now(), row = { id: 'flap_0x' + '5'.repeat(36) + '7777', net: 'flap', pool: 'flap_${LCH}', dex: 'flap-pool-launch', ticker: 'UNIT', name: 'Unit', price: 0.0054973822, fdv: 5497.3822, mcap: 5497.3822, liq: 4200, created: n2 - 60000, ours: { launcher: '${LCH}', target: 3, launchedAt: n2, dawnAt: n2 + 300000, unlocked: 0.382, open: 0.0054973822 } };
    const isl = F.TAPE.REAL.adopt(row, (ms) => (ms - n2) / 60000, 0), rm = V.roostM({ id: isl.id, price: isl.price, facts: { price: isl.price, ours: isl.ours } }); out.million = { scale: isl.k, m: rm ? +rm.m.toFixed(4) : null }; }
  return JSON.stringify(out);
})()`;

const bad = [], say = (ok, line) => { if (!ok) bad.push(line); console.log((ok ? '  ok   ' : '  BAD  ') + line); return ok; };
for (const c of [{ name: 'a phone, 402 × 716', w: 402, h: 716 }]) {
  console.log(c.name);
  const r = spawnSync(process.execPath, [path.join(here, 'shot.mjs'), 'fuwari.html', '-', '--w', String(c.w), '--h', String(c.h), '--dpr', '1', ...(soft ? [] : ['--gpu']), '--touch', '--flags', 'nointro.wallet=shim', '--wait', '8000', '--steps', STEPS, '--quiet'], { encoding: 'utf8', cwd: path.join(here, '..'), timeout: 300000 });
  const line = ((r.stdout || '') + (r.stderr || '')).split('\n').find((l) => l.startsWith('→ {')); let o = null; try { o = JSON.parse(line.slice(2)); } catch (e) {}
  if (!o) { say(false, 'the page gave no answer: ' + ((r.stdout || '') + (r.stderr || '')).trim().split('\n').slice(-3).join(' | ').slice(0, 400)); continue; }
  if (!say(!o.err && o.moored && o.moored.hero === 'moored', `a buy-in from the desk leaves them on the planks with the balloon tied (${o.err || (o.moored && o.moored.hero)})`)) continue;
  say(!!o.kept && o.kept.who === ME, `the device keeps whose wallet it was (${o.kept ? o.kept.who : 'nothing kept'})`);
  const L = o.launch;
  say(L.after4s.hero === 'aloft' && !L.after4s.onPier && L.after4s.balloon, `when the round launches they leave the planks (${L.after4s.hero}, on the planks ${L.after4s.onPier}; left them ${L.left ? L.left[0] + ' ms after' : 'never'})`);
  say(L.left && L.left[0] <= 1200, `within a second or so of the launch (${L.left ? L.left[0] : '?'} ms)`);
  say(L.after4s.m !== null && L.after4s.m > 0.6 && L.after4s.m < 0.78 && L.after4s.y < 0, `to what the launcher would hand them now: a little over 0.618×, under the line (${L.after4s.m}×, height ${L.after4s.y})`);
  say(/claim/i.test(L.after4s.key), `and BUY is CLAIM while they wait ("${L.after4s.key}")`);
  const R = o.rise, ms = R.map((x) => x[1]);
  say(ms.every((m, i) => !i || m > ms[i - 1]), `with nothing but time they rise, every second higher (${ms.join(' ')})`);
  say(R.every((x) => Math.abs(x[1] - 1.618 * Math.min(1, 0.382 + 0.618 * (x[0] / 30))) < 0.06), `at 1.618 × the unlocked part (${R.map((x) => x[0] + 's ' + x[1]).join(', ')})`);
  say(R[R.length - 1][3] > R[0][3], `and the balloon fills as it unlocks (radius ${R[0][3]} → ${R[R.length - 1][3]})`);
  say(R.some((x) => x[2] < 0) && R.some((x) => x[2] > 0), `they come up through the line on the way (${R.map((x) => x[2]).join(' ')})`);
  const S = o.sheet;
  say(S.kind === 'buyin' && /claim/i.test(S.go), `a press on CLAIM opens the claim (${S.kind || 'no sheet'}; the key "${S.go}")`);
  say(/now/i.test(S.words) && /wait|unlock/i.test(S.words) && /BNB\s+Testnet/i.test(S.words), `which says what a claim hands them now, what waiting hands them, and where this is ("${S.words.slice(0, 200)}")`);
  say(!!o.heldKey && o.heldKey.same, `a key that is being pressed is not replaced under the finger when the card is drawn again (the same key after 1.35 s held: ${o.heldKey && o.heldKey.same})`);
  say(!!o.heldKey && o.heldKey.drawnAgainAfter, `and the card goes on counting once the finger is up (drawn again: ${o.heldKey && o.heldKey.drawnAgainAfter})`);
  say(o.dawn.m !== null && Math.abs(o.dawn.m - 1.618) < 0.03, `all of it unlocked is 1.618× (${o.dawn.m})`);
  say(o.heard.filter((e) => e === 'launch').length === 1 && o.heard.indexOf('launch') <= o.heard.indexOf('launchedIn'), `the island's launch is said once, as it happens (${o.heard.join(' ')})`);
  say(o.heard.filter((e) => e === 'dawn').length === 1 && o.heard.indexOf('surfaced') < o.heard.indexOf('dawn'), `and the moment all of it is out is marked once, after the crossing (${o.heard.join(' ')})`);
  say(!(o.heardBack || []).includes('dawn') && !(o.heardBack || []).includes('launch'), `neither is said again on arriving at a coin already launched and unlocked (${(o.heardBack || []).join(' ') || 'nothing heard'})`);
  const t = o.claim.tx;
  if (say(!!t, 'the claim\'s gold key asks the wallet for a transaction')) { say(String(t.to).toLowerCase() === LCH && t.data === '0x2c2e3abf' && BigInt(t.value || '0x0') === 0n, `to the launcher, fly(), no value (${t.to}, ${t.data}, ${t.value})`); }
  say(o.after.hero === 'aloft' && !o.after.onPier && o.after.balloon && o.after.phase === 'idle' && o.keptUp, `claimed, they hold the coin: they stay where they hang, with their balloon (${o.after.hero}, balloon ${o.after.balloon}, ${o.after.phase}, at ${o.mAfter}×)`);
  say(Math.abs(o.mAfter - 1.618) < 0.02, `and at the height they had: a whole share claimed after the unlock is 1.618× (${o.mAfter}×)`);
  say(!!o.keptAfter && o.keptAfter.flown === true, `the device remembers the claim (${JSON.stringify(o.keptAfter)})`);
  say(/^buy$/i.test(o.after.key) && o.sheetAfter === '', `the key is BUY again and the sheet is put away ("${o.after.key}", ${o.sheetAfter || 'no sheet'})`);
  say(o.buyAfter.kind === 'amount' && /^\$/.test(o.buyAfter.number), `and BUY on the launched coin is a buy like any other (${o.buyAfter.kind}, "${o.buyAfter.number}")`);
  say(o.back.hero === 'aloft' && !o.back.onPier && o.back.balloon && o.back.m > 1 && o.back.m < 1.3 && /claim/i.test(o.back.key), `coming back to a launched coin one is in finds them hanging there (${o.back.hero}, ${o.back.m}×, key "${o.back.key}")`);
  say(!!o.flag && o.flag.nearlyFull > 0.8 && o.flag.afterAStaleReading >= o.flag.nearlyFull - 0.002 && o.flag.launched > 0.97, `the flag never comes back down its mast: nearly full ${o.flag && o.flag.nearlyFull}, after a stale reading ${o.flag && o.flag.afterAStaleReading}, launched ${o.flag && o.flag.launched}`);
  say(!!o.million && Math.abs(o.million.m - 0.618) < 0.01, `a coin of a million tokens, as every coin of ours is, hangs at 0.618× at its launch too: its opening price comes in over the island's scale as its price does (${o.million ? o.million.m + '×, the island counts 1 for the coin\'s ' + o.million.scale : 'not asked'})`);
}
console.log(bad.length ? `\nAFTER THE LAUNCH IS NOT RIGHT: ${bad.length} thing${bad.length > 1 ? 's' : ''}` : '\nafter the launch is right');
process.exit(bad.length ? 1 : 0);
