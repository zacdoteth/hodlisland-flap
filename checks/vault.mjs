// FUWARI · the vault: on an island launched through the house's own factory, what the trading tax has paid in for the buyers who waited, this wallet's part, and COLLECT.
//
//   node build.mjs && node test/vault.mjs [--soft]        exit code 1 if anything is not as it should be
//
// The Launcher is also where the token's tax goes: 38.2% of every trade's tax arrives there as BNB and is paid to the round's buyers who waited to the end of the unlock
// (revenue(), bnbAtDawn(address), collectable(address), collect()). This holds the glass to showing it, on an island of the sample sea marked as one of ours, with a stand-in wallet
// (?wallet=shim) that keeps what it was asked.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), soft = process.argv.includes('--soft');
const LCH = '0x5227d90dd4e0526afd0ff181a765bc5614ae249b', PROC = '0x812abcf6e6d233129f7bcb59c5d950a35c8fafb8', ME = '0xabe0396eb93fff5b8cccef985bf4ca74d87e79e8';
const STEPS = `(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), F = window.__fuwari, out = {}, $ = (id) => document.getElementById(id), app = $('app');
  const wei = (t) => '0x' + (BigInt(Math.round(t * 1e9)) * 1000000000n).toString(16).padStart(64, '0'), asked = []; let part = 0.0041, ready = 0.0041, taken = 0, has = true;
  const shim = { request: async ({ method, params }) => { asked.push({ method, params }); if (method === 'eth_accounts' || method === 'eth_requestAccounts') return ['${ME}']; if (method === 'eth_chainId') return '0x61'; if (method === 'eth_getBalance') return '0x' + (1600000000000000000n).toString(16);
    if (method === 'eth_call') { const d = params[0].data || ''; return d.startsWith('0x3f01fe1c') ? wei(part) : d.startsWith('0x6aa0fddc') ? wei(ready) : d.startsWith('0x38e43840') ? wei(taken) : wei(0); }
    if (method === 'eth_sendTransaction') { await wait(500); taken += ready; part = 0; ready = 0; return '0x' + 'ef'.repeat(32); } if (method === 'eth_getTransactionReceipt') return { status: '0x1', logs: [] }; return null; } };
  window.__shimWallet = shim;
  const b = F.WORLD.cur, hb = F.WORLD.harbour, id = b.id; let mark = {}; { const tag = (f) => (f && f.id === id ? { ...f, pre: mark.pre || null, ours: mark.ours || null } : f); for (const k of ['island', 'feed']) { const was = hb[k].bind(hb); hb[k] = (...a) => Promise.resolve(was(...a)).then((r) => (Array.isArray(r) ? r.map(tag) : tag(r))); } }
  const set = async (m) => { mark = m; b.facts.pre = m.pre || null; b.facts.ours = m.ours || null; if (F.SHELL.paintVerbs) F.SHELL.paintVerbs(); await wait(350); };
  const press = (e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y) || e, o = { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, pointerId: 9, pointerType: innerWidth < 900 ? 'touch' : 'mouse', isPrimary: true, button: 0 }; t.dispatchEvent(new PointerEvent('pointerdown', o)); t.dispatchEvent(new PointerEvent('pointerup', o)); t.dispatchEvent(new MouseEvent('click', o)); return t === e || e.contains(t); };
  const key = () => { const e = $('rVault'); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return { there: !e.hidden && cs.display !== 'none' && r.width > 0, w: Math.round(r.width), h: Math.round(r.height), words: e.textContent.trim() }; };
  const words = () => (document.querySelector('#sheet') || { innerText: '' }).innerText.replace(/\\s+/g, ' ').trim(), go = () => document.querySelector('#sheet [data-vt=go]');
  const t = Date.now(), ours = (more) => ({ ours: { launcher: '${LCH}', target: 3, launchedAt: t - 400000, dawnAt: t - 100000, unlocked: 1, tax: 0.0123, pays: true, ...more } });
  // 1. an island that is not ours has no vault
  await set({}); out.plain = key();
  // 2. one of ours from before the payout was built has none either
  await set(ours({ pays: false, tax: 0 })); out.old = key();
  // 3. one of ours, launched, the unlock over: the key, the card, this wallet's part, COLLECT
  await set(ours({})); out.key = key(); const k = $('rVault'); if (!k || !out.key.there) return JSON.stringify(out); out.keyIsItsOwn = press(k); await wait(1600);
  out.sheet = { kind: app.dataset.sheet || '', words: words().slice(0, 520), go: go() ? go().textContent.trim() : '', goOff: go() ? go().disabled : null, goH: go() ? Math.round(go().getBoundingClientRect().height) : 0 };
  asked.length = 0; if (go()) press(go()); await wait(400); out.during = go() ? go().textContent.trim() : ''; for (let i = 0; i < 60 && !asked.find((q) => q.method === 'eth_getTransactionReceipt'); i++) await wait(100); await wait(1500);
  const tx = asked.find((q) => q.method === 'eth_sendTransaction'); out.tx = tx ? tx.params[0] : null; out.after = { words: words().slice(0, 420), go: go() ? go().textContent.trim() : '', goOff: go() ? go().disabled : null, toast: [...document.querySelectorAll('#toasts > *')].map((x) => x.textContent.trim()).join(' | ') };
  F.SHEETS.close(); await wait(600);
  // 4. before the unlock ends: the part is said, and the key waits
  part = 0.0041; ready = 0; taken = 0; await set(ours({ dawnAt: Date.now() + 200000, unlocked: 0.7 })); press($('rVault')); await wait(1600); out.before = { words: words().slice(0, 420), go: go() ? go().textContent.trim() : '', goOff: go() ? go().disabled : null }; F.SHEETS.close(); await wait(600);
  // 5. a wallet that was never in the round
  part = 0; ready = 0; taken = 0; await set(ours({})); press($('rVault')); await wait(1600); out.stranger = { words: words().slice(0, 420), go: !!go() }; F.SHEETS.close(); await wait(600);
  // 5b. THE TAX ON ITS WAY: what waits at the coin's tax processor is said, with the key that brings it in; and tax still in coins is said when nothing waits
  asked.length = 0; await set(ours({ proc: '${PROC}', wait: 0.0131, taxed: 564 })); press($('rVault')); await wait(1600); const bk = () => document.querySelector('#sheet [data-vt=bring]'); out.way = { words: words().slice(0, 520), bring: bk() ? bk().textContent.trim() : '', bringH: bk() ? Math.round(bk().getBoundingClientRect().height) : 0 };
  if (bk()) press(bk()); for (let i = 0; i < 60 && !asked.find((q) => q.method === 'eth_sendTransaction'); i++) await wait(100); { const tx2 = asked.find((q) => q.method === 'eth_sendTransaction'); out.wayTx = tx2 ? tx2.params[0] : null; } await wait(1500); F.SHEETS.close(); await wait(600);
  await set(ours({ proc: '${PROC}', wait: 0, taxed: 564 })); press($('rVault')); await wait(1600); out.taxed = { words: words().slice(0, 520), bring: !!bk() }; F.SHEETS.close(); await wait(600);
  // 6. no wallet at all: the vault is still told
  window.__shimWallet = null; await set(ours({})); press($('rVault')); await wait(1600); out.nowallet = { kind: app.dataset.sheet || '', words: words().slice(0, 420), go: !!go() }; F.SHEETS.close();
  return JSON.stringify(out);
})()`;
const CASES = [{ name: 'a phone, 402 × 716', w: 402, h: 716 }, { name: 'a wide window, 1440 × 900', w: 1440, h: 900 }];
const bad = [], say = (ok, line) => { if (!ok) bad.push(line); console.log((ok ? '  ok   ' : '  BAD  ') + line); return ok; };
for (const c of CASES) {
  console.log(c.name);
  const r = spawnSync(process.execPath, [path.join(here, 'shot.mjs'), 'fuwari.html', '-', '--w', String(c.w), '--h', String(c.h), '--dpr', '1', ...(soft ? [] : ['--gpu']), ...(c.w < 900 ? ['--touch'] : []), '--flags', 'nointro.wallet=shim', '--wait', '8000', '--steps', STEPS, '--quiet'], { encoding: 'utf8', cwd: path.join(here, '..'), timeout: 240000 });
  const line = ((r.stdout || '') + (r.stderr || '')).split('\n').find((l) => l.startsWith('→ {')); let o = null; try { o = JSON.parse(line.slice(2)); } catch (e) {}
  if (!o) { say(false, 'the page gave no answer: ' + ((r.stdout || '') + (r.stderr || '')).trim().split('\n').slice(-3).join(' | ').slice(0, 400)); continue; }
  say(!o.plain || !o.plain.there, `an island that is not ours has no vault key (${JSON.stringify(o.plain)})`);
  say(!o.old || !o.old.there, `nor does a launch of ours from before the payout was built (${JSON.stringify(o.old)})`);
  if (!say(!!o.key && o.key.there && o.key.w >= 44 && o.key.h >= 44 && /vault/i.test(o.key.words), `a launch of ours has the vault key on the rail, a finger wide (${JSON.stringify(o.key)})`)) continue;
  say(o.keyIsItsOwn && o.sheet.kind === 'vault', `a press on it opens the vault (${o.sheet.kind || 'no sheet'})`);
  const S = o.sheet.words;
  say(/0\.0123/.test(S) && /tBNB/.test(S) && /tax/i.test(S), `which says what the trading tax has paid in ("${S.slice(0, 110)}")`);
  say(/38\.2%/.test(S) && /61\.8%/.test(S) && /3%/.test(S) && /5%/.test(S) && /30 days/.test(S), 'where the tax goes, and its rates');
  say(/your part/i.test(S) && /0\.0041/.test(S), 'and this wallet\'s part of it');
  say(/COLLECT/.test(o.sheet.go) && /0\.0041/.test(o.sheet.go) && o.sheet.goOff === false && o.sheet.goH >= 44, `with a gold key to collect it ("${o.sheet.go}", ${o.sheet.goH} px)`);
  const t = o.tx; if (say(!!t, `a press on it asks the wallet for a transaction (the key meanwhile: "${o.during}")`)) say(String(t.to).toLowerCase() === LCH && t.data === '0xe5225381' && BigInt(t.value || '0x0') === 0n, `to the launcher, collect(), no value (${t.to}, ${t.data}, ${t.value})`);
  say(/collected/i.test(o.after.words + ' ' + o.after.toast) && /0\.0041/.test(o.after.words + ' ' + o.after.toast) && o.after.goOff !== false, `afterwards it says what was collected and the key is spent ("${o.after.go}"; toast "${o.after.toast}")`);
  say(/0\.0041/.test(o.before.words) && o.before.goOff === true && /unlock/i.test(o.before.go), `before the unlock ends the part is said and the key waits ("${o.before.go}")`);
  if (say(!!o.way, 'the tax on its way was looked at')) { say(/on its way/i.test(o.way.words) && /0\.0131/.test(o.way.words) && /BRING/i.test(o.way.bring) && o.way.bringH >= 44, `tax that is waiting at the coin's tax processor is said, with a key to bring it in ("${o.way.bring}", ${o.way.bringH} px)`);
    say(!!o.wayTx && String(o.wayTx.to).toLowerCase() === PROC && o.wayTx.data === '0xe9c4a3ac' && BigInt(o.wayTx.value || '0x0') === 0n, `that key asks the wallet for one transaction: to the processor, dispatch(), no value (${o.wayTx && o.wayTx.to}, ${o.wayTx && o.wayTx.data})`);
    say(!!o.taxed && /564/.test(o.taxed.words) && /next sale/i.test(o.taxed.words) && !o.taxed.bring, 'and tax still in coins is said, with no key, when nothing waits at the processor'); }
  say(!o.stranger.go && /waited/i.test(o.stranger.words), `a wallet that was never in the round is told who the vault pays ("${o.stranger.words.slice(-120)}")`);
  say(o.nowallet.kind === 'vault' && /0\.0123/.test(o.nowallet.words) && !o.nowallet.go && /wallet/i.test(o.nowallet.words), `and with no wallet at all the vault is still told ("${o.nowallet.words.slice(-110)}")`);
}
console.log(bad.length ? `\nTHE VAULT IS NOT RIGHT: ${bad.length} thing${bad.length > 1 ? 's' : ''}` : '\nthe vault is right');
process.exit(bad.length ? 1 : 0);
