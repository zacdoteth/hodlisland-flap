// FUWARI · buying in to a raise is a BUY: the same key, the same desk, the same pump. An island that is still raising has no pool, so what BUY spends there is test BNB
// from the player's own wallet, sent to the launcher; everything the hand does is what it does on any coin. This holds that to what it promises.
//
//   node build.mjs && node test/buyin.mjs [shots-dir] [--only 402] [--soft]        exit code 1 if anything is not as it should be
//
// What it holds the buy-in to:
//   the desk      BUY on a raising island opens the desk, with the one at the pump; the number is in tBNB, never dollars; the keys are the ones every buy has, 10% · 25% ·
//                 50% · MAX and a pencil, shares of what the player CAN put in: what the wallet holds (a hundredth of a BNB kept back for gas) or what the round still has
//                 room for, whichever is less, so a wallet with a thousand BNB in it is offered a tenth of the round's room and not a hundred BNB;
//                 the line over the slide says what the wallet holds; the round's own bar; the small print says test BNB on BNB Testnet and never play money; every key a finger's 44
//   a cap         a round may say the most one wallet can put in (the launcher's own rule): the keys are then shares of what THIS wallet may still put in, the cap
//                 less what it has put in already, read from the launcher; the line over the slide says the cap; MAX is that and no more
//   the wallet    is asked what it holds without a word to the player; one that has not met this page gets one key in the keys' place, "Connect wallet", and the keys
//                 come when it has answered; a browser with no wallet is told so, and its slide does nothing
//   the wallet    the slide asks the wallet for one transaction: to the launcher, contribute(), the amount in wei. The amount that fills the round is sent a hair
//                 over (the launcher returns what is over), so dust can never leave a round one wei short of its launch
//   the wait      while the wallet and the chain do their part he keeps pumping, the desk is put away, and the BUY key says where the transaction is
//   in            the balloon is his, over his head, and he stays on the planks with it tied (a raise has no price to lift him yet); it is remembered on the device;
//                 the glass says so; not a cent of play money is spent
//   a silent node a wallet on the right chain whose node will not say what it holds is not sent round in circles: the keys are shares of the round's room, the
//                 glass says the wallet did not say, and the slide works (the wallet itself refuses what it cannot pay)
//   a no          a wallet that says no leaves everything as it was, and the glass says what the wallet said
//   closed        a raise that closed without filling offers the way to take the BNB back (the sheet), as before
//   ?buyin=sheet  the buy-in as a sheet, as it was for its first hours
//   any other     BUY on a coin that is not raising is the desk in dollars, as ever
// The page here has no office and no chain: one island of the sample sea is marked as raising, and the wallet is a stand-in that answers as a browser wallet does and
// keeps what it was asked (?wallet=shim). What a real wallet and the real testnet do is not held here. GPU on a Mac by default, as test/press.mjs; --soft is software WebGL2.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';

const here = path.dirname(fileURLToPath(import.meta.url)), a = process.argv.slice(2), soft = a.includes('--soft'), only = a.includes('--only') ? a[a.indexOf('--only') + 1] : '', shots = a.find((x, i) => !x.startsWith('--') && a[i - 1] !== '--only') || '';
if (shots) fs.mkdirSync(shots, { recursive: true });
const LCH = '0x5227d90dd4e0526afd0ff181a765bc5614ae249b';

const STEPS = (c) => `(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), F = window.__fuwari, out = { win: [innerWidth, innerHeight] }, $ = (id) => document.getElementById(id);
  const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.right * 10) / 10, Math.round(r.bottom * 10) / 10]; };
  const asked = []; let mode = 'yes', met = ${c.stranger ? 'false' : 'true'};
  window.__shimWallet = { request: async ({ method, params }) => { asked.push({ method, params });
    if (method === 'eth_accounts') return met ? ['0xabe0396eb93fff5b8cccef985bf4ca74d87e79e8'] : [];
    if (method === 'eth_getBalance') { ${c.noBal ? `throw Object.assign(new Error('the node did not answer'), { code: -32603 });` : ''} return '0x' + (${c.bal || '4489000000000000000'}n).toString(16); }
    if (method === 'eth_requestAccounts') { await wait(400); met = true; return ['0xabe0396eb93fff5b8cccef985bf4ca74d87e79e8']; }
    if (method === 'eth_call') { const t = params[0] || {}; return String(t.data || '').startsWith('0x42e94c90') && String(t.to).toLowerCase() === '${LCH}' ? '0x' + (${c.mine || '0'}n).toString(16).padStart(64, '0') : '0x'; }
    if (method === 'eth_chainId') return '0x61';
    if (method === 'eth_sendTransaction') { if (mode === 'no') { await wait(300); const e = new Error('User rejected the request.'); e.code = 4001; throw e; } await wait(3200); return '0x' + 'ab'.repeat(32); }
    if (method === 'eth_getTransactionReceipt') return { status: '0x1', logs: [] };
    return null; } };
  const press = (e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 11, pointerType: 'touch', isPrimary: true, button: 0 }; e.dispatchEvent(new PointerEvent('pointerdown', o)); e.dispatchEvent(new PointerEvent('pointerup', o)); };
  const slide = async () => { const sl = $('amSl'), kb = $('amK'); if (!sl || !kb) return false; const r = kb.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, o = (dx) => ({ bubbles: true, cancelable: true, clientX: x + dx, clientY: y, pointerId: 12, pointerType: 'touch', isPrimary: true, button: 0 });
    kb.dispatchEvent(new PointerEvent('pointerdown', o(0))); for (let i = 1; i <= 8; i++) { kb.dispatchEvent(new PointerEvent('pointermove', o((sl.clientWidth * i) / 8))); await wait(16); } kb.dispatchEvent(new PointerEvent('pointerup', o(sl.clientWidth))); return true; };
  const pump = $('pump'), app = $('app'), sheetKind = () => app.dataset.sheet || '', glass = () => [...document.querySelectorAll('.toast, #toast, [role=status]')].map((e) => e.textContent.trim()).filter(Boolean).join(' | ');
  const said = []; new MutationObserver(() => { const t = glass(); if (t && said[said.length - 1] !== t) said.push(t); }).observe(document.body, { subtree: true, childList: true, characterData: true });
  const desk = () => { const v = $('amV'), keys = [...document.querySelectorAll('.desk .ladder button')]; return { kind: sheetKind(), phase: F.VERBS.phase, hero: F.HERO.state, number: v ? v.textContent.trim() : '', slide: ($('amSl') || { textContent: '' }).textContent.trim(), keys: keys.map((k) => ({ amt: k.dataset.amt || '', act: k.dataset.act || '', word: k.textContent.trim(), box: R(k) })), off: !!($('amSl') && $('amSl').classList.contains('off')), all: (document.querySelector('.desk') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim(), bar: !!document.querySelector('.desk .biBar'), fine: ($('amD') || { textContent: '' }).textContent.trim(), sub: ($('amN') || { textContent: '' }).textContent.trim(), room: ($('amA') || { textContent: '' }).textContent.trim() }; };
  const b = F.WORLD.cur, cash0 = F.VERBS.acct ? F.VERBS.acct.cash : null;

  // any other coin: the desk in dollars, as ever
  press(pump); await wait(1100); out.plain = desk(); F.SHEETS.close(); await wait(700);

  const PRE = (open) => ({ launcher: '${LCH}', target: 3, raised: 0.5, cap: ${c.cap || 0}, deadline: Date.now() + (open ? 3600e3 : -60e3), open, creator: '0x000000000000000000000000000000000000dead' });
  /* (the island is marked as raising where the page gets its facts, at the harbour's door, so every reading of it says so: the one door the page's data comes through) */
  let pre = null; { const hb = F.WORLD.harbour, id = b.id, tag = (f) => (f && f.id === id && pre ? { ...f, pre } : f); for (const k of ['island', 'feed']) { const was = hb[k].bind(hb); hb[k] = (...a) => Promise.resolve(was(...a)).then((r) => (Array.isArray(r) ? r.map(tag) : tag(r))); } }
  const mark = (open) => { pre = PRE(open); b.facts.pre = pre; };
  ${c.closed ? `mark(false); await wait(200); press(pump); await wait(1000); out.closed = { kind: sheetKind(), phase: F.VERBS.phase, body: (document.querySelector('.sh-body') || { textContent: '' }).textContent.trim().slice(0, 160) }; return JSON.stringify(out);` : ''}
  mark(true); await wait(1200); out.staysMarked = !!(F.WORLD.cur.facts.pre && F.WORLD.cur.facts.pre.open);

  // the desk
  press(pump); await wait(1300); out.desk = desk();
  ${c.keysOnly ? `{ const mx = [...document.querySelectorAll('.desk .ladder button[data-amt]')].pop(); if (mx) { mx.click(); await wait(450); out.max = { number: $('amV').textContent.trim(), sub: $('amN').textContent.trim(), off: $('amSl').classList.contains('off') }; } }` : ''}
  ${c.sheet || c.nowallet || c.keysOnly ? `return JSON.stringify(out);` : ''}
  ${c.stranger ? `{ const con = document.querySelector('.desk [data-act=biConnect]'); out.stranger = { key: con ? con.textContent.trim() : '', box: R(con), askedBefore: asked.some((q) => q.method === 'eth_requestAccounts') }; if (con) { con.click(); await wait(1500); } out.stranger.askedAfter = asked.some((q) => q.method === 'eth_requestAccounts'); out.desk2 = desk(); }` : ''}
  const key = (word) => [...document.querySelectorAll('.desk .ladder button[data-amt]')].find((k) => k.textContent.trim() === word);
  if (out.desk.kind !== 'amount' || !key('10%')) return JSON.stringify(out);
  key('25%').click(); await wait(300); key('10%').click(); await wait(500); out.picked = { number: $('amV').textContent.trim(), sub: $('amN').textContent.trim(), radT: +F.HERO.radT.toFixed(3), pressed: key('10%').getAttribute('aria-pressed'), others: ['25%', '50%', 'MAX'].map((w) => key(w).getAttribute('aria-pressed')).join(',') };

  // the wallet, and the wait
  asked.length = 0; await slide(); await wait(500);
  const tx = () => asked.find((q) => q.method === 'eth_sendTransaction');
  let pedal = 0, phases = new Set(), heroes = new Set(), words = new Set(); for (let i = 0; i < 26; i++) { await wait(80); pedal = Math.max(pedal, F.HERO.pose.pedal); phases.add(F.VERBS.phase); heroes.add(F.HERO.state); words.add(pump.textContent.trim()); }
  out.wait = { tx: tx() ? tx().params[0] : null, pedal: +pedal.toFixed(3), phases: [...phases], heroes: [...heroes], words: [...words], kind: sheetKind(), dataPhase: app.dataset.phase || '', balloon: F.HERO.balOn };
  for (let i = 0; i < 60 && F.VERBS.phase !== 'idle'; i++) await wait(100); await wait(1400);
  const kept = () => { const r = (F.STORE.s.raises || {})['${LCH}']; return r ? r.t : null; };
  out.in = { phase: F.VERBS.phase, hero: F.HERO.state, balloon: F.HERO.balOn, onPier: F.HERO.onPier, holding: F.HERO.holding, kept: kept(), cash: F.VERBS.acct ? F.VERBS.acct.cash : null, cash0, said: said.slice(), rad: +F.HERO.radT.toFixed(3), busy: F.VERBS.busy };

  // more, and this time the rest of the round
  await wait(2600); said.length = 0; asked.length = 0; press(pump); await wait(1300); const last = [...document.querySelectorAll('.desk .ladder button[data-amt]')].pop(); out.again = { kind: sheetKind(), hero: F.HERO.state, lastKey: last ? last.dataset.amt : '', lastWord: last ? last.textContent.trim() : '' };
  if (last) { last.click(); await wait(400); out.again.sub = $('amN').textContent.trim(); await slide(); await wait(600); out.again.tx = tx() ? tx().params[0] : null; for (let i = 0; i < 70 && F.VERBS.phase !== 'idle'; i++) await wait(100); await wait(900); out.again.kept = kept(); out.again.heroAfter = F.HERO.state; out.again.rad = +F.HERO.radT.toFixed(3); }

  // a wallet that says no
  await wait(2600); mode = 'no'; said.length = 0; asked.length = 0; const keptWas = kept(); press(pump); await wait(1300); const small = [...document.querySelectorAll('.desk .ladder button[data-amt]')][0];
  if (small) { small.click(); await wait(400); await slide(); for (let i = 0; i < 40 && !(tx() && F.VERBS.phase === 'idle'); i++) await wait(100); await wait(700); out.no = { asked: !!tx(), phase: F.VERBS.phase, hero: F.HERO.state, kept: kept(), keptWas, said: said.slice(), busy: F.VERBS.busy, kind: sheetKind() }; }
  return JSON.stringify(out);
})()`;

const CASES = [
  { name: 'a phone, 402 × 716', w: 402, h: 716, flags: 'nointro.wallet=shim' },
  { name: 'a wide window, 1440 × 900', w: 1440, h: 900, flags: 'nointro.wallet=shim' },
  { name: 'a raise that closed without filling (402)', w: 402, h: 716, flags: 'nointro.wallet=shim', closed: true },
  { name: '?buyin=sheet (402)', w: 402, h: 716, flags: 'nointro.wallet=shim.buyin=sheet', sheet: true },
  { name: 'a wallet with a crazy amount in it (402)', w: 402, h: 716, flags: 'nointro.wallet=shim', bal: '1000000000000000000000', keysOnly: ['0.25', '0.625', '1.25', '2.5'], holds: /1000\s*tBNB/ },
  { name: 'a wallet with less than the round has room for (402)', w: 402, h: 716, flags: 'nointro.wallet=shim', bal: '310000000000000000', keysOnly: ['0.03', '0.075', '0.15', '0.3'], holds: /0\.31\s*tBNB/ },
  { name: 'a round with a cap of 0.3 a wallet, 0.1 of it already in (402)', w: 402, h: 716, flags: 'nointro.wallet=shim', cap: 0.3, mine: '100000000000000000', keysOnly: ['0.02', '0.05', '0.1', '0.2'], holds: /4\.489\s*tBNB/, says: /0\.3\s*tBNB/, notLaunch: true },
  { name: 'a wallet whose node will not say what it holds (402)', w: 402, h: 716, flags: 'nointro.wallet=shim', noBal: true, keysOnly: ['0.25', '0.625', '1.25', '2.5'], holds: /did not say|could not/i },
  { name: 'a wallet that has not met this page (402)', w: 402, h: 716, flags: 'nointro.wallet=shim', stranger: true },
  { name: 'a browser with no wallet (402)', w: 402, h: 716, flags: 'nointro', nowallet: true },
].filter((c) => !only || String(c.w) === only || c.name.includes(only));

const bad = [], say = (ok, line) => { if (!ok) bad.push(line); console.log((ok ? '  ok   ' : '  BAD  ') + line); return ok; };
const span = (b, i) => Math.round((b[i + 2] - b[i]) * 10) / 10, near = (x, y) => Math.abs(x - y) < 1e-9;
for (const c of CASES) {
  console.log(c.name);
  const tag = c.closed ? 'closed' : c.sheet ? 'sheet' : c.stranger ? 'stranger' : c.nowallet ? 'nowallet' : c.cap ? 'cap' : c.keysOnly ? 'bal' + c.keysOnly[3] : String(c.w), phone = c.w < 900;
  const steps = STEPS(c);
  const r = spawnSync(process.execPath, [path.join(here, 'shot.mjs'), 'fuwari.html', shots ? path.join(shots, 'buyin-' + tag + '.png') : '-', '--w', String(c.w), '--h', String(c.h), '--dpr', shots ? (phone ? '3' : '2') : '1', ...(soft ? [] : ['--gpu']), ...(phone ? ['--touch'] : []), '--flags', c.flags, '--wait', '8000', '--steps', steps, '--quiet'], { encoding: 'utf8', cwd: path.join(here, '..'), timeout: 240000 });
  const line = ((r.stdout || '') + (r.stderr || '')).split('\n').find((l) => l.startsWith('→ {')); let o = null; try { o = JSON.parse(line.slice(2)); } catch (e) {}
  if (!o) { say(false, 'the page gave no answer: ' + ((r.stdout || '') + (r.stderr || '')).trim().split('\n').slice(-3).join(' | ').slice(0, 400)); continue; }
  say(o.plain.kind === 'amount' && /^\$/.test(o.plain.number) && !/tBNB/.test(o.plain.number), `on a coin that is not raising, BUY is the desk in dollars (${o.plain.kind || 'no sheet'}, "${o.plain.number}")`);
  if (c.closed) { say(o.closed.kind === 'buyin' && o.closed.phase === 'idle', `a closed raise opens the way to take it back (${o.closed.kind || 'no sheet'}, ${o.closed.phase})`); say(/back/i.test(o.closed.body), `and says so ("${o.closed.body.slice(0, 90)}")`); continue; }
  say(o.staysMarked, 'the island is still raising a second later (the test\'s own mark holds)');
  const d = o.desk;
  if (c.sheet) { say(d.kind === 'buyin' && d.phase === 'idle', `?buyin=sheet: BUY opens the sheet (${d.kind || 'no sheet'}, ${d.phase})`); continue; }
  if (!say(d.kind === 'amount', `BUY on a raising island opens the desk (${d.kind || 'no sheet'})`)) continue;
  say(d.phase === 'typing' && d.hero === 'pumping', `with the one at the pump (${d.phase}, ${d.hero})`);
  if (c.nowallet) { say(/no wallet/i.test(d.all), `a browser with no wallet is told so ("${d.all.slice(0, 110)}")`); say(d.off, 'and its slide does nothing'); say(d.keys.filter((k) => k.amt).length === 0, 'no amounts are offered that could not be paid'); say(/BNB\s+Testnet/i.test(d.fine) && !/play\s+money/i.test(d.fine), 'the small print is still said'); continue; }
  if (c.stranger) { const x = o.stranger || {}; say(/connect/i.test(x.key || '') && d.keys.filter((k) => k.amt).length === 0, `a wallet that has not met the page gets one key in the keys' place ("${x.key || 'nothing'}")`); say(!!x.box && span(x.box, 1) >= 44 && span(x.box, 0) >= 44, `a finger's 44 (${x.box ? span(x.box, 0) + '×' + span(x.box, 1) : '?'})`); say(x.askedBefore === false && d.off, 'nothing is asked of the wallet until that key is pressed, and the slide waits'); say(x.askedAfter === true, 'the key asks the wallet to connect'); const d2 = o.desk2 || { keys: [] }; say(d2.keys.filter((k) => k.amt).map((k) => k.word).join(' ') === '10% 25% 50% MAX', `and the keys come when it has answered (${d2.keys.map((k) => k.word || k.act).join(' · ')})`); continue; }
  say(/tBNB/.test(d.number) && !/\$/.test(d.number), `the number is in tBNB, never dollars ("${d.number}")`);
  const amts = d.keys.filter((k) => k.amt), pen = d.keys.filter((k) => k.act === 'other');
  if (c.keysOnly) { say(amts.map((k) => k.word).join(' ') === '10% 25% 50% MAX' && amts.every((k, i) => near(+k.amt, +c.keysOnly[i])), `the keys are shares of what this wallet can put in (${amts.map((k) => k.amt).join(' ')}; wanted ${c.keysOnly.join(' ')})`); say(c.holds.test(d.room), `and what it holds is said ("${d.room}")`); say(!d.off, 'the slide is ready'); if (c.says) say(c.says.test(d.room) || c.says.test(d.all), `the cap is said on the desk ("${d.room}")`); if (c.notLaunch) say(!!o.max && !/launch/i.test(o.max.sub) && /^0\.2\s*tBNB$/.test(o.max.number.replace(/\s+/g, ' ')) && !o.max.off, `MAX is what this wallet may still put in, and it does not say it launches the coin ("${o.max ? o.max.number + ' · ' + o.max.sub : 'no MAX'}")`); continue; }
  say(amts.map((k) => k.word).join(' ') === '10% 25% 50% MAX' && pen.length === 1, `the keys every buy has, and a pencil (${d.keys.map((k) => k.word || k.act).join(' · ')})`);
  say(amts.length === 4 && near(+amts[0].amt, 0.25) && near(+amts[1].amt, 0.625) && near(+amts[2].amt, 1.25), `shares of what the player can put in: the round has room for 2.5 and the wallet 4.479 to spend (${amts.map((k) => k.amt).join(' ')}; wanted 0.25 0.625 1.25)`);
  say(amts.length === 4 && near(+amts[3].amt, 2.5), `MAX is all of it (${amts.length ? amts[amts.length - 1].amt : '?'})`);
  say(/^0\.25\s*tBNB$/.test(d.number.replace(/\s+/g, ' ')), `it opens on the first share, a small first step ("${d.number}")`);
  say(d.keys.every((k) => span(k.box, 0) >= 44 && span(k.box, 1) >= 44), `every key a finger's 44 (${d.keys.map((k) => span(k.box, 0) + '×' + span(k.box, 1)).join(' ')})`);
  say(d.keys.every((k) => k.box[0] >= 0 && k.box[2] <= o.win[0]), 'every key on the glass');
  say(d.bar, 'the round\'s own bar is on the desk');
  say(/test\s+BNB/i.test(d.fine) && /BNB\s+Testnet/i.test(d.fine) && /wallet\s+signs/i.test(d.fine) && !/play\s+money/i.test(d.fine), `the small print says test BNB, BNB Testnet and whose wallet signs, never play money ("${d.fine.slice(0, 80)}")`);
  say(/^slide to buy$/i.test(d.slide), `the slide says what every buy's slide says ("${d.slide}")`);
  say(/4\.489\s*tBNB/.test(d.room) && /wallet/i.test(d.room), `what the wallet holds is said where a buy says your cash ("${d.room}")`);
  if (!say(!!o.picked, 'a press on 10% takes')) continue;
  say(/^0\.25\s*tBNB$/.test(o.picked.number.replace(/\s+/g, ' ')) && o.picked.pressed === 'true' && o.picked.others === 'false,false,false', `0.25 is on the desk and 10% alone is lit ("${o.picked.number}"; the others ${o.picked.others})`);
  say(Math.abs(o.picked.radT - 0.444) < 0.01, `and the balloon on the nozzle is already that size, on the round's own scale (radius ${o.picked.radT}, wanted 0.444)`);
  say(/GOLD|\$|unlock/i.test(o.picked.sub) && o.picked.sub.length > 8, `what it comes to is said ("${o.picked.sub.slice(0, 90)}")`);
  const w = o.wait, t = w.tx;
  if (!say(!!t, 'the slide asks the wallet for a transaction')) continue;
  say(String(t.to).toLowerCase() === LCH && t.data === '0xd7bb99ba', `to the launcher, contribute() (${t.to}, ${t.data})`);
  say(BigInt(t.value) === 250000000000000000n, `0.25 tBNB in wei (${BigInt(t.value)})`);
  say(w.phases.length === 1 && w.phases[0] === 'signing' && w.dataPhase === 'signing', `while the wallet has it the buy is waiting (${w.phases.join(', ')})`);
  say(w.heroes.length === 1 && w.heroes[0] === 'pumping' && w.balloon && w.pedal > 0.5, `and he keeps pumping (${w.heroes.join(', ')}; the handle went down to ${w.pedal})`);
  say(w.kind === '', `the desk is put away (${w.kind || 'no sheet'})`);
  say(w.words.size !== 0 && ![...w.words].every((x) => /^BUY$/i.test(x)), `the BUY key says where the transaction is (${[...w.words].join(' / ')})`);
  const n = o.in;
  say(n.phase === 'idle' && !n.busy, `then it is done (${n.phase})`);
  say(n.hero === 'moored' && n.balloon && n.onPier && !n.holding, `he stands on the planks with his balloon tied (${n.hero}, balloon ${n.balloon}, on the planks ${n.onPier})`);
  say(near(n.kept, 0.25), `the device remembers 0.25 in this round (${n.kept})`);
  say(Math.abs(n.rad - 0.444) < 0.01, `and the balloon he holds is that part of the round (radius ${n.rad})`);
  say(n.cash !== null && n.cash === n.cash0, `not a cent of play money was spent (${n.cash0} → ${n.cash})`);
  say(n.said.some((x) => /in the round/i.test(x)), `the glass says so ("${n.said.join(' / ').slice(0, 120)}")`);
  const g = o.again;
  say(g.kind === 'amount' && g.hero === 'pumping' && near(+g.lastKey, 2.5) && g.lastWord === 'MAX', `BUY again is the desk again (${g.kind}, ${g.hero}, ${g.lastWord} ${g.lastKey})`);
  say(/launch/i.test(g.sub || ''), `the amount that fills the round says it launches ("${(g.sub || '').slice(0, 90)}")`);
  say(!!g.tx && BigInt(g.tx.value) === 2500000001000000000n, `and is sent a hair over, which the launcher returns (${g.tx ? BigInt(g.tx.value) : 'not asked'})`);
  say(near(g.kept, 2.75) && g.heroAfter === 'moored', `the device remembers 2.75 in all (${g.kept}, ${g.heroAfter})`);
  say(g.rad <= 0.8 + 1e-6 && g.rad > 0.7, `and even nearly the whole round is a balloon that fits the glass (radius ${g.rad}, at most 0.8)`);
  const x = o.no;
  if (!say(!!x && x.asked, 'a third buy-in asks the wallet')) continue;
  say(x.phase === 'idle' && !x.busy && x.kind === '', `a wallet that says no leaves the buy idle (${x.phase})`);
  say(x.hero === 'moored' && near(x.kept, x.keptWas), `and everything as it was (${x.hero}, ${x.kept} kept)`);
  say(x.said.some((s) => /said no/i.test(s)), `the glass says what the wallet said ("${x.said.join(' / ').slice(0, 120)}")`);
}
console.log(bad.length ? `\nTHE BUY-IN IS NOT RIGHT: ${bad.length} thing${bad.length > 1 ? 's' : ''}` : '\nthe buy-in is right');
process.exit(bad.length ? 1 : 0);
