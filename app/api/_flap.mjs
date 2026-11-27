// THE FLAP SEA · every coin launched on Flap's Pool Launch on BNB Testnet, read from the chain itself (26 Nov 2026, the BNB Bangkok hackathon;
// Zac: "hodlisland.com/flap - why isnt this our hodlisalnd app tho"). The other five waters come from the listing rail. No rail lists a testnet, so this
// water is read where it is written: the Pool Launch Portal announces every launch in one log (the coin, its pool, what the pool is paid in, its name,
// its picture's address, its supply), a pool's own logs say every trade, and a coin's own logs say who holds it. The office (sea.mjs) answers the same
// doors in the same shapes as for any water, so the page draws an island and its crowd with nothing new.
//
// Laws kept here, as in the office:
//   unknown stays unknown   a wallet's average buy is what it paid the pool for the coins the pool sent it, and only that. A wallet that was sent its
//                           coins (a claim from a launcher, a gift) has no average and is passed on without one: it sits in a boat
//   the pool is the witness a price is the pool's two reserves, before the coin's own trading tax. Nothing is priced that has no pool paid in BNB
//   no key                  public nodes only (BSC_TESTNET_RPC_URL, if the host has one, is asked first); nothing is signed or sent
// The public node keeps about two and a half days of logs: a coin launched before that is not on this sea, and it says so by not being there.
import { readFileSync } from 'node:fs';
const PORTAL = '0x000042108465206185a077edc3f3fd2b49060000', ZERO = '0x' + '0'.repeat(40), DEAD = new Set([ZERO, '0x000000000000000000000000000000000000dead', '0x0000000000000000000000000000000000000001']);
const T_LAUNCHED = '0x1cd955dcdd7a83382ee57896bcbc339565a84f9c8a35d2f70cf6c797bcce3aad', SCHEMA_V2 = '0x3e20dbb3c6d6fa5852f247ce93b3abfcd3e813b5551d12fd2d16426e3734a395';
const T_SWAP = '0xd78ad95fa46c994b6551d0da85fc275fe613ce37657fb8d5e3d130840159d822', T_SYNC = '0x1c411e9a96e071241c2f21f7726b17ae89e3cab4c78be50e062b03a9fffbbad1', T_TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const SPAN = 45000, DEPTH = 12, BLOCK_S = 0.45, DAY_SPANS = 5;      // a public node answers 50,000 blocks of logs a call; twelve spans is all it still has; a day is 192,000 blocks
const GATEWAY = 'https://flap.mypinata.cloud/ipfs/', CID = /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{50,})$/;
export const is = (h) => /^flap_0x[0-9a-f]{40}$/.test(String(h || '')), bare = (h) => String(h || '').slice(5);

// ── the node ──────────────────────────────────────────────────────────────────────
const nodes = () => [process.env.BSC_TESTNET_RPC_URL, 'https://bsc-testnet-rpc.publicnode.com', 'https://bsc-testnet-dataseed.bnbchain.org'].filter(Boolean);
let asked = 0; export const calls = () => asked;
const post = async (body) => { let last; for (const url of nodes()) { try { asked++; const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(7000) }); if (!r.ok) throw new Error('node ' + r.status); return await r.json(); } catch (e) { last = e; } } const e = new Error('the chain did not answer: ' + ((last && last.message) || '')); e.status = 502; throw e; };
const rpc = async (method, params) => { const j = await post({ jsonrpc: '2.0', id: 1, method, params }); if (j.error) { const e = new Error(j.error.message || 'node error'); e.status = 502; throw e; } return j.result; };
/* (many state reads in one request; a node that will not take a batch is asked one at a time) */
const callMany = async (list) => { if (!list.length) return []; try { const j = await post(list.map((c, i) => ({ jsonrpc: '2.0', id: i, method: 'eth_call', params: [{ to: c.to, data: c.data }, 'latest'] }))); if (!Array.isArray(j)) throw new Error('no batch'); const by = new Map(j.map((x) => [x.id, x.error ? null : x.result])); return list.map((_, i) => by.get(i) || null); }
  catch (e) { const out = []; for (const c of list) out.push(await rpc('eth_call', [{ to: c.to, data: c.data }, 'latest']).catch(() => null)); return out; } };
const hex = (n) => '0x' + n.toString(16), pool4 = async (jobs, n = 6) => { const out = new Array(jobs.length); let i = 0; await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, async () => { while (i < jobs.length) { const k = i++; out[k] = await jobs[k](); } })); return out; };
/* (logs between two blocks, a span a call, four calls at a time; oldest first when they come back) */
const logsOf = async (address, topics, from, to) => { const jobs = []; for (let hi = to; hi >= from; hi -= SPAN) { const lo = Math.max(from, hi - SPAN + 1); jobs.push(() => rpc('eth_getLogs', [{ address, topics, fromBlock: hex(lo), toBlock: hex(hi) }])); }
  const got = (await pool4(jobs)).flat(); for (const l of got) { l.b = parseInt(l.blockNumber, 16); l.i = parseInt(l.logIndex, 16); l.ts = l.blockTimestamp ? parseInt(l.blockTimestamp, 16) : 0; } return got.sort((p, q) => p.b - q.b || p.i - q.i); };

/* WHAT A BNB IS COUNTED AT HERE: the Portal's own figure (launchQuoteConfig(0, BNB) → enabled, dollars at 18 decimals), the one its liquidity floor is measured in and the one the
   launch page prints by. Test BNB has no market, so no market price is borrowed for it: every dollar on this water is the Portal's dollar. Asked once in ten minutes */
let USD = 0, usdAt = 0;
export const bnbUsd = async () => { if (USD && Date.now() - usdAt < 600000) return USD; try { const r = await rpc('eth_call', [{ to: PORTAL, data: '0x709774c0' + '0'.repeat(128) }, 'latest']), v = Number(BigInt('0x' + r.slice(66, 130))) / 1e18; if (v > 0) { USD = v; usdAt = Date.now(); } } catch (e) {} return USD || 700; };

// ── reading what the chain wrote ─────────────────────────────────────────────────────
const W = (d, i) => d.slice(i * 64, i * 64 + 64), A = (w) => '0x' + w.slice(24).toLowerCase(), N = (w) => BigInt('0x' + (w || '0')), F = (big, dec = 18) => Number(big) / 10 ** dec;
const text = (tup, off) => { const o = Number(N(off)) * 2, len = Number(N(tup.slice(o, o + 64))); if (!(len >= 0) || len > 400) return ''; try { return Buffer.from(tup.slice(o + 64, o + 64 + len * 2), 'hex').toString('utf8'); } catch (e) { return ''; } };
/* (a stranger typed the words: nothing unseen, nothing blank, nothing absurdly long. The office's word guard is laid over them as over any coin's) */
const plain = (s, most) => { const t = String(s || '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim(); return t.length > most ? t.slice(0, most - 1).trimEnd() + '…' : t; };
/* one FlapDirectLaunched(address token, uint8 kind, address creator, bytes32 schemaId, bytes data), whose data is Flap's DirectLaunchV2Data, field for field as their
   "Build an Indexer" page gives it: nonce, ts, tokenVersion, quoteToken, migratorType, initialPriceWad, name, symbol, meta, pool, totalSupply, antiSniperMode, maxBuyBps */
const announced = (log) => { try { const d = log.data.slice(2); if (Number(N(W(d, 1))) !== 0 || '0x' + W(d, 3) !== SCHEMA_V2) return null; const o = Number(N(W(d, 4))) * 2, len = Number(N(d.slice(o, o + 64))), inner = d.slice(o + 64, o + 64 + len * 2), tup = inner.slice(Number(N(W(inner, 0))) * 2);
  const token = A(W(d, 0)), pool = A(W(tup, 9)); if (token === ZERO || pool === ZERO) return null;
  return { token, pool, creator: A(W(d, 2)), quote: A(W(tup, 3)), ts: Number(N(W(tup, 1))), open: F(N(W(tup, 5))), name: plain(text(tup, W(tup, 6)), 40), symbol: plain(text(tup, W(tup, 7)), 14).replace(/^\$+(?=[^$\s])/, ''), meta: plain(text(tup, W(tup, 8)), 200), supply: F(N(W(tup, 10))), block: log.b, tx: log.transactionHash }; } catch (e) { return null; } };
const pictureAt = (meta) => { const r = String(meta || '').trim(); if (CID.test(r)) return GATEWAY + r; if (r.startsWith('ipfs://')) return GATEWAY + r.slice(7).replace(/^ipfs\//, ''); return /^https:\/\/[^\s"'<>]+$/.test(r) ? r : null; };

// ── what is on this sea: the launches the Portal announced, each with its pool's reserves and its last day ───────────────
let SEA = null, seaAt = 0, seaWait = null, SAID = null, saidAt = 0;
const readSea = async () => {
  const blk = await rpc('eth_getBlockByNumber', ['latest', false]), head = parseInt(blk.number, 16), headTs = parseInt(blk.timestamp, 16);
  if (!SAID || Date.now() - saidAt > 120000) { SAID = await logsOf(PORTAL, [T_LAUNCHED], Math.max(1, head - SPAN * DEPTH + 1), head); saidAt = Date.now(); }      /* (the launches themselves, twelve calls: kept two minutes; `forget` drops them when one of our own has just launched) */
  const said = SAID, by = new Map();
  for (const l of said) { const a = announced(l); if (a && a.quote === ZERO && a.name && a.symbol && a.supply > 0) by.set(a.token, a); }      // paid in BNB itself, or it cannot be priced here
  const list = [...by.values()], res = await callMany(list.flatMap((c) => [{ to: c.pool, data: '0x0902f1ac' }, { to: c.pool, data: '0x0dfe1681' }]));
  list.forEach((c, k) => { const r = res[k * 2], t0 = res[k * 2 + 1]; c.live = false; if (!r || r.length < 130 || !t0) return; const d = r.slice(2), r0 = N(W(d, 0)), r1 = N(W(d, 1)); c.side = A(t0.slice(2)) === c.token ? 0 : 1; c.rt = F(c.side === 0 ? r0 : r1); c.rb = F(c.side === 0 ? r1 : r0); c.live = c.rt > 0 && c.rb > 0; c.bnb = c.live ? c.rb / c.rt : 0; });
  const live = list.filter((c) => c.live), byPool = new Map(live.map((c) => [c.pool, c]));
  for (const c of live) { c.day = []; c.swaps = []; }
  /* (TEN POOLS A QUESTION. The public node answers a question about logs for ten addresses at most: an eleventh is refused whole (403, "a maximum of 10 addresses"), and
     with it the whole sea. Found in rehearsal the moment the eleventh coin launched, which was ours. So the pools are asked about ten at a time) */
  const tens = []; for (let i = 0; i < live.length; i += 10) tens.push(live.slice(i, i + 10).map((c) => c.pool));
  const dayLogs = (await Promise.all(tens.map((pools) => logsOf(pools, [[T_SWAP, T_SYNC]], Math.max(1, head - SPAN * DAY_SPANS + 1), head)))).flat().sort((p, q) => p.b - q.b || p.i - q.i);
  for (const l of dayLogs) { const c = byPool.get(l.address.toLowerCase()); if (!c) continue; const d = l.data.slice(2), ts = l.ts || Math.round(headTs - (head - l.b) * BLOCK_S);
    if (l.topics[0] === T_SYNC) { const r0 = F(N(W(d, 0))), r1 = F(N(W(d, 1))), rt = c.side === 0 ? r0 : r1, rb = c.side === 0 ? r1 : r0; if (rt > 0 && rb > 0) { c.day.push([ts, rb / rt]); c.px = rb / rt; } }      /* (px: the pool's price as that trade left it. A V2 pair says its reserves, then the trade, so the reading just before a trade's line is the price after it) */
    else { const tIn = F(N(W(d, c.side))), bIn = F(N(W(d, 1 - c.side))), tOut = F(N(W(d, 2 + c.side))), bOut = F(N(W(d, 3 - c.side))); if (tOut > 0 && bIn > 0) c.swaps.push({ ts, side: 1, bnb: bIn, tokens: tOut, after: c.px || 0, to: A(l.topics[2].slice(2)), tx: l.transactionHash }); else if (tIn > 0 && bOut > 0) c.swaps.push({ ts, side: -1, bnb: bOut, tokens: tIn, after: c.px || 0, to: A(l.topics[2].slice(2)), tx: l.transactionHash }); } }
  return { at: Date.now(), head, headTs, coins: live, by: new Map(live.map((c) => [c.token, c])), byPool };
};
/* (one reading serves a quarter of a minute, and two askers in the same second share it) */
const sea = async () => { if (SEA && Date.now() - seaAt < 15000) return SEA; if (!seaWait) seaWait = readSea().then((s) => { SEA = s; seaAt = Date.now(); return s; }).finally(() => { seaWait = null; }); try { return await seaWait; } catch (e) { if (SEA) return SEA; throw e; } };

/* (a picture that did not come is remembered, so the list stops promising it: two test coins name a file that is not a picture, and the page asked for each and was told 404) */
const PIC = new Map();
const rowOf = (c, S, usd) => { const now = S.headTs, at = (secs) => { let p = null; for (const [ts, px] of c.day) { if (ts <= now - secs) p = px; else break; } return p; }, born = now - c.ts;
  const ch = (secs) => { const was = at(secs) || (born <= secs ? c.open : null); return was > 0 ? Math.round((c.bnb / was - 1) * 10000) / 100 : null; };
  const win = (secs) => { const w = c.swaps.filter((s) => s.ts > now - secs), b = w.filter((s) => s.side > 0), s = w.filter((x) => x.side < 0); return { tx: [b.length, s.length, new Set(b.map((x) => x.to)).size, new Set(s.map((x) => x.to)).size], vol: w.reduce((a, x) => a + x.bnb, 0) * usd }; };
  const m5 = win(300), h1 = win(3600), h24 = win(86400), price = c.bnb * usd, fdv = price * c.supply;
  return { id: 'flap_' + c.token, net: 'flap', paid: 'native', pool: 'flap_' + c.pool, dex: 'flap-pool-launch', ticker: c.symbol, name: c.name, price, fdv, mcap: fdv, liq: 2 * c.rb * usd, created: c.ts * 1000,
    ch: { m5: ch(300), h1: ch(3600), h6: ch(21600), h24: ch(86400) }, tx: { m5: m5.tx, h1: h1.tx, h24: h24.tx }, vol: { m5: m5.vol, h1: h1.vol, h24: h24.vol }, logo: PIC.has(c.token) ? PIC.get(c.token) : !!pictureAt(c.meta), logoFocus: null, dev: null, holdersN: null };      /* (dev: who made it and what they still hold is said with the crowd, where the holding is counted; said here with no figure, the page lettered "creator holds 0%" on the biggest balloon) */
};
/* the whole water: every launch still in the node's memory with a pool paid in BNB, the busiest of the last day first, then the deepest */
/* (every picture is fetched once before the list first promises it, two and a half seconds allowed for all of them together: a coin whose picture has not come by then is
   promised on trust and corrected in the next list) */
const warmPictures = async (S) => { const unknown = S.coins.filter((c) => !PIC.has(c.token) && pictureAt(c.meta)); if (!unknown.length) return; await Promise.race([Promise.all(unknown.map((c) => picture(c).then((img) => { PIC.set(c.token, !!img); if (img) { KEPT.set(c.token, img); while (KEPT.size > 40) KEPT.delete(KEPT.keys().next().value); } }, () => { PIC.set(c.token, false); }))), new Promise((ok) => setTimeout(ok, 2500))]); };
const KEPT = new Map();
const feedCoin = async () => { const usd = await bnbUsd(); const S = await sea(); await warmPictures(S); const rows = S.coins.map((c) => rowOf(c, S, usd)).filter((r) => r.price > 0 && r.fdv > 0 && r.liq > 0).sort((p, q) => (q.vol.h24 || 0) - (p.vol.h24 || 0) || q.liq - p.liq).slice(0, 24);
  return { at: S.at, chain: 'all', nets: ['flap'], wide: true, isles: rows.map((r, i) => ({ ...r, trend: i + 1, rank: i + 1, read: 0, both: false, up: null, lead: false })) }; };
const coinOf = async (h) => { const S = await sea(), a = bare(h), c = S.by.get(a) || S.byPool.get(a); if (!c) { const e = new Error('not on this sea'); e.status = 404; throw e; } return [c, S]; };
const islandCoin = async (pool) => { const usd = await bnbUsd(); const [c, S] = await coinOf(pool); return { at: S.at, isle: rowOf(c, S, usd) }; };
const pulseCoin = async (pool) => { const usd = await bnbUsd(); const [c, S] = await coinOf(pool); return { at: S.at, trades: c.swaps.slice(-60).reverse().map((s) => ({ ts: s.ts * 1000, tx: s.tx, from: s.to, side: s.side, tokens: s.tokens, usd: s.bnb * usd, price: (s.after > 0 ? s.after : s.bnb / s.tokens) * usd })) }; };      /* (a trade's price is the price it left the pool at, the same reading the list gives. It was what the trade paid on average, which in a small pool is half the trade's own move away: one who bought a twentieth of a pool was told two prices a few seconds apart, and hung at two heights) */

// ── a coin's whole life so far: every reserve its pool has had (the chart), and every coin that moved (the crowd) ───────────────
const LIFE = new Map();
const life = async (c, S) => { const k = c.token, was = LIFE.get(k); if (was && Date.now() - was.at < 20000) return was.v; const from = Math.max(1, Math.min(c.block, S.head) - 2, S.head - SPAN * DEPTH + 1);
  const [pl, tr] = await Promise.all([logsOf(c.pool, [[T_SWAP, T_SYNC]], from, S.head), logsOf(c.token, [T_TRANSFER], from, S.head)]), v = { pl, tr, head: S.head, headTs: S.headTs }; LIFE.set(k, { at: Date.now(), v }); while (LIFE.size > 40) LIFE.delete(LIFE.keys().next().value); return v; };
const prices = (c, L) => { const out = [[c.ts, c.open]]; for (const l of L.pl) { if (l.topics[0] !== T_SYNC) continue; const d = l.data.slice(2), r0 = F(N(W(d, 0))), r1 = F(N(W(d, 1))), rt = c.side === 0 ? r0 : r1, rb = c.side === 0 ? r1 : r0; if (rt > 0 && rb > 0) out.push([l.ts || Math.round(L.headTs - (L.head - l.b) * BLOCK_S), rb / rt]); } return out; };
const chartCoin = async (pool) => { const usd = await bnbUsd(); const [c, S] = await coinOf(pool), px = prices(c, await life(c, S)), step = Math.max(1, Math.ceil(px.length / 400)); let ath = 0, athAt = 0; const line = [];
  px.forEach(([ts, p], i) => { if (p > ath) { ath = p; athAt = ts * 1000; } if (i % step === 0 || i === px.length - 1) line.push([ts * 1000, p * usd]); }); return { at: Date.now(), frame: 'hour', line, ath: ath * usd || null, athAt: athAt || null }; };
const TF = { '5m': 300, '15m': 900, '1h': 3600, '4h': 14400, '1d': 86400 };
const candlesCoin = async (pool, tf) => { const usd = await bnbUsd(); const [c, S] = await coinOf(pool), L = await life(c, S), px = prices(c, L), w = TF[tf] || 900, rows = []; let cur = null, last = c.open;
  for (const [ts, p] of px) { const t0 = Math.floor(ts / w) * w; if (!cur || cur[0] !== t0 * 1000) { if (cur) rows.push(cur); cur = [t0 * 1000, last * usd, last * usd, last * usd, last * usd, 0]; } const v = p * usd; cur[2] = Math.max(cur[2], v); cur[3] = Math.min(cur[3], v); cur[4] = v; last = p; }
  if (cur) rows.push(cur); return { at: Date.now(), tf, rows: rows.slice(-160) }; };

/* THE CROWD, FROM THE COIN'S OWN LOGS. Who holds: every Transfer since the launch, added up. What each paid: for every trade the pool wrote (Swap), the BNB that went in and
   the coins the pool then sent that wallet in the same transaction (the coin's own tax is already out of them), so an average buy is BNB paid over coins received, to the wei.
   A wallet that sold: the coins it sent the pool and the BNB the pool paid out. Anything else that holds coins (a launcher keeping the unlocking share, a vault, the pool itself,
   a burn address) is a contract or a dead address: it is ground, not a person, and is marked as the rail marks a pool. */
const crowdCoin = async (mint) => { const usd = await bnbUsd(); const [c, S] = await coinOf(mint), L = await life(c, S), bal = new Map(), pos = new Map(), byTx = new Map(), wei = (k) => bal.get(k) || 0n;
  for (const l of L.tr) { if (l.topics.length < 3) continue; const from = A(l.topics[1].slice(2)), to = A(l.topics[2].slice(2)), v = N(l.data.slice(2, 66)); if (from !== ZERO) bal.set(from, wei(from) - v); bal.set(to, wei(to) + v); if (!byTx.has(l.transactionHash)) byTx.set(l.transactionHash, []); byTx.get(l.transactionHash).push({ from, to, v }); }
  const P = (k) => { if (!pos.has(k)) pos.set(k, { got: 0, paid: 0, buys: 0, sold: 0, back: 0, sells: 0, first: 0 }); return pos.get(k); };
  for (const l of L.pl) { if (l.topics[0] !== T_SWAP) continue; const d = l.data.slice(2), tIn = N(W(d, c.side)), bIn = F(N(W(d, 1 - c.side))), tOut = N(W(d, 2 + c.side)), bOut = F(N(W(d, 3 - c.side))), moved = byTx.get(l.transactionHash) || [], ts = l.ts || 0;
    if (tOut > 0n && bIn > 0) { const to = A(l.topics[2].slice(2)), mine = moved.filter((m) => m.from === c.pool && m.to !== c.pool), direct = mine.filter((m) => m.to === to), who = direct.length ? to : (mine.sort((p, q) => (q.v > p.v ? 1 : -1))[0] || {}).to, got = F((direct.length ? direct : mine.filter((m) => m.to === who)).reduce((a, m) => a + m.v, 0n)); if (who && got > 0) { const p = P(who); p.got += got; p.paid += bIn; p.buys++; if (!p.first) p.first = ts; } }
    else if (tIn > 0n && bOut > 0) { const gave = moved.filter((m) => m.to === c.pool && m.from !== c.pool).sort((p, q) => (q.v > p.v ? 1 : -1))[0]; if (gave) { const p = P(gave.from); p.sold += F(gave.v); p.back += bOut; p.sells++; } } }
  const price = c.bnb * usd, held = [...bal.entries()].filter(([k, v]) => v > 0n).map(([k, v]) => ({ k, amount: F(v) })).sort((p, q) => q.amount - p.amount), top = held.slice(0, 50);
  const code = await callCode(top.map((h) => h.k)), people = held.filter((h) => !DEAD.has(h.k) && h.k !== c.pool).length;
  const holders = top.map((h, i) => { const p = pos.get(h.k), ground = DEAD.has(h.k) || h.k === c.pool || code[i], avg = p && p.got > 0 && p.paid > 0 ? (p.paid / p.got) * usd : null;
    return { addr: h.k, amount: h.amount, pct: (h.amount / c.supply) * 100, value: h.amount * price, avg: ground ? null : avg, buys: p ? p.buys : 0, sells: p ? p.sells : 0, rpnl: p && p.sells && avg ? (p.back - p.sold * (p.paid / p.got)) * usd : null, label: ground ? 'LP' : null, ...(p && p.first ? { first: p.first * 1000 } : {}) }; });
  const dv = holders.find((h) => h.addr === c.creator);
  return { at: Date.now(), snapshotAt: L.headTs * 1000, max: 50, source: 'chain', holdersN: people, dev: { addr: c.creator, pct: dv ? dv.pct : 0 }, about: '', mintAuth: null, freezeAuth: null, honeypot: null, holders }; };
/* (which of these addresses is a contract: one request for all of them) */
const callCode = async (list) => { if (!list.length) return []; try { const j = await post(list.map((a, i) => ({ jsonrpc: '2.0', id: i, method: 'eth_getCode', params: [a, 'latest'] }))); if (!Array.isArray(j)) throw new Error('no batch'); const by = new Map(j.map((x) => [x.id, x.result])); return list.map((_, i) => { const r = by.get(i); return !!r && r !== '0x'; }); } catch (e) { return list.map(() => false); } };


// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// OUR OWN LAUNCHES · the coins struck in this app's mint (src/47-mint.js, src/48-launch.js), through the house's Launcher Factory
// A launch is on this sea from the moment it is struck, not from the moment it trades: while it is raising it is an island with no price, so everyone who has bought
// in waits in a boat (the house law: no height that cannot be read); when the round fills, the same transaction seeds its pool and it is a coin like any other, and
// each buyer then hangs at what they could take now against what they paid. That is the launcher's own unlock, drawn on our ruler: 0.618× the instant it launches,
// 1.618× when the whole share has unlocked, through break-even 38.2% of the way. Read from the launcher's own state and logs; nothing is assumed.
// The island's name on this sea is the coin's address, which is known before the coin exists (the salt is locked at the striking: CREATE2 of the Portal's own clone).
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const K256 = (() => {
  const RC = [0x00000001, 0x00000000, 0x00008082, 0x00000000, 0x0000808a, 0x80000000, 0x80008000, 0x80000000, 0x0000808b, 0x00000000, 0x80000001, 0x00000000, 0x80008081, 0x80000000, 0x00008009, 0x80000000, 0x0000008a, 0x00000000, 0x00000088, 0x00000000, 0x80008009, 0x00000000, 0x8000000a, 0x00000000,
    0x8000808b, 0x00000000, 0x0000008b, 0x80000000, 0x00008089, 0x80000000, 0x00008003, 0x80000000, 0x00008002, 0x80000000, 0x00000080, 0x80000000, 0x0000800a, 0x00000000, 0x8000000a, 0x80000000, 0x80008081, 0x80000000, 0x00008080, 0x80000000, 0x80000001, 0x00000000, 0x80008008, 0x80000000];
  const ROT = [0, 1, 62, 28, 27, 36, 44, 6, 55, 20, 3, 10, 43, 25, 39, 41, 45, 15, 21, 8, 18, 2, 61, 56, 14];      // by lane, x + 5y
  const PI = new Int32Array(25); for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) PI[x + 5 * y] = y + 5 * ((2 * x + 3 * y) % 5);      // where a lane goes
  const s = new Uint32Array(50), b = new Uint32Array(50), c = new Uint32Array(10);
  const f = () => { for (let r = 0; r < 48; r += 2) {
    for (let x = 0; x < 5; x++) { c[2 * x] = s[2 * x] ^ s[2 * x + 10] ^ s[2 * x + 20] ^ s[2 * x + 30] ^ s[2 * x + 40]; c[2 * x + 1] = s[2 * x + 1] ^ s[2 * x + 11] ^ s[2 * x + 21] ^ s[2 * x + 31] ^ s[2 * x + 41]; }
    for (let x = 0; x < 5; x++) { const p = ((x + 4) % 5) * 2, n = ((x + 1) % 5) * 2, dl = c[p] ^ ((c[n] << 1) | (c[n + 1] >>> 31)), dh = c[p + 1] ^ ((c[n + 1] << 1) | (c[n] >>> 31)); for (let y = 0; y < 50; y += 10) { s[2 * x + y] ^= dl; s[2 * x + y + 1] ^= dh; } }
    for (let i = 0; i < 25; i++) { const lo = s[2 * i], hi = s[2 * i + 1], n = ROT[i], t = PI[i] * 2; if (n === 0) { b[t] = lo; b[t + 1] = hi; } else if (n < 32) { b[t] = (lo << n) | (hi >>> (32 - n)); b[t + 1] = (hi << n) | (lo >>> (32 - n)); } else if (n === 32) { b[t] = hi; b[t + 1] = lo; } else { const m = n - 32; b[t] = (hi << m) | (lo >>> (32 - m)); b[t + 1] = (lo << m) | (hi >>> (32 - m)); } }
    for (let y = 0; y < 50; y += 10) for (let x = 0; x < 10; x += 2) { const n1 = y + ((x + 2) % 10), n2 = y + ((x + 4) % 10); s[y + x] = b[y + x] ^ (~b[n1] & b[n2]); s[y + x + 1] = b[y + x + 1] ^ (~b[n1 + 1] & b[n2 + 1]); }
    s[0] ^= RC[r]; s[1] ^= RC[r + 1]; } };
  return (m) => { s.fill(0); const n = m.length, RATE = 136; let o = 0;
    const take = (i, v) => { s[i >> 2] ^= v << ((i & 3) * 8); };
    for (; o + RATE <= n; o += RATE) { for (let i = 0; i < RATE; i++) take(i, m[o + i]); f(); }
    const rest = n - o; for (let i = 0; i < rest; i++) take(i, m[o + i]); take(rest, 0x01); take(RATE - 1, 0x80); f();
    const out = new Uint8Array(32); for (let i = 0; i < 32; i++) out[i] = (s[i >> 2] >>> ((i & 3) * 8)) & 255; return out; };
})();
const HEXB = (h) => { const t = h.replace(/^0x/, ''), o = new Uint8Array(t.length / 2); for (let i = 0; i < o.length; i++) o[i] = parseInt(t.substr(i * 2, 2), 16); return o; }, BHEX = (b) => '0x' + Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const T_NEWLAUNCHER = '0xea7f50fa3b1e6ae1ab196f7eac047851a7e3ae23feb2ec0c8098f4ca1181ca03', T_CONTRIBUTED = '0x62722348256371b5147820d6cad90c40fd2da1ccee18c3ed52c0bca5a61dbbab', T_FLEW_EARLY = '0xe9bd129ac86411c75bdd018cfa076d2e96f4996667129d03fcd1c294fccc229d', T_FLEW_DAWN = '0x7a56fb2e719965ac09c37f1b8a3d547ad1f6ecea507b4a7ecdc5ce60fe769b3d', T_REFUNDED = '0xd7dee2702d63ad89917b6a4da9981c90c4d24f8c2bdfd64c604ecae57d8d0651';
const TOKEN_IMPL = '0x7777c57ff7dc441c1715b2e36fa581c48b782222', OUR_SUPPLY = 1e6, POOL_SHARE = 0.382, ROOST_TOKENS = OUR_SUPPLY * (1 - POOL_SHARE);
const INIT_HASH = (() => { const c = new Uint8Array(55); c.set(HEXB('3d602d80600a3d3981f3363d3d373d3d3d363d73'), 0); c.set(HEXB(TOKEN_IMPL), 20); c.set(HEXB('5af43d82803e903d91602b57fd5bf3'), 40); return K256(c); })();
export const tokenOfSalt = (salt) => { const b = new Uint8Array(85); b[0] = 0xff; b.set(HEXB(PORTAL), 1); b.set(HEXB(salt), 21); b.set(INIT_HASH, 53); return BHEX(K256(b).subarray(12)); };
let DOOR = {}; try { DOOR = JSON.parse(readFileSync(new URL('../pad/door.json', import.meta.url), 'utf8')); } catch (e) {}
/* (the factory this app mints through: the host's FLAP_FACTORY if it has one, else the one the launch page was pulled with, pad/door.json) */
export const factory = () => String(process.env.FLAP_FACTORY || DOOR.factory || '').toLowerCase();
/* (the house's earlier factory, the build of the launcher before it paid BNB out at dawn: launches made through it stay on the sea and can be bought into and claimed, and
   nothing new is struck through it. The mint strikes through `factory()`, the one the launch page was last pulled with) */
const EARLIER = ['0xedca25a043a10a1ac19d230c73fb1ea3dfe6defe'], ourFactories = () => { const f = factory(); return [f, ...EARLIER.filter((x) => x !== f)].filter((x) => /^0x[0-9a-f]{40}$/.test(x)); };
const SEL = { launched: '0x8091f3bf', token: '0xfc0c546a', pool: '0x16f0115b', raised: '0xf0ea4bfc', target: '0x5114e975', deadline: '0x888ea120', roost: '0xb1c74769', name: '0x06fdde03', symbol: '0x95d89b41', meta: '0xc885044e', dawnAt: '0x9263f121', unlocked: '0x6b8fc1d6', launchedAt: '0xbf56b371', salt: '0xa64e41d3', cap: '0x58950c22', revenue: '0x3e9491a2' }, KEYS = Object.keys(SEL);      /* (revenue(): all the BNB the trading tax has sent the launcher for the buyers who waited; a launcher from before that was built has no such counter and does not answer) */
const strOf = (r) => { try { const d = r.slice(2); return text(d, W(d, 0)); } catch (e) { return ''; } }, numOf = (r) => (r && r.length >= 66 ? N(r.slice(2, 66)) : 0n);
let OURS = null, oursAt = 0, oursWait = null;
const readOurs = async (S) => { const facs = ourFactories(); if (!facs.length) return [];
  const made = (await logsOf(PORTAL, [T_NEWLAUNCHER], Math.max(1, S.head - SPAN * DEPTH + 1), S.head)).map((l) => { const d = l.data.slice(2); return { launcher: A(W(d, 0)), fac: A(W(d, 1)), creator: A(W(d, 2)), block: l.b, ts: l.ts || Math.round(S.headTs - (S.head - l.b) * BLOCK_S) }; }).filter((m) => facs.includes(m.fac)).slice(-24);
  const res = await callMany(made.flatMap((m) => KEYS.map((k) => ({ to: m.launcher, data: SEL[k] })))), out = [];
  made.forEach((m, i) => { const g = (k) => res[i * KEYS.length + KEYS.indexOf(k)]; if (!g('target')) return; const launched = numOf(g('launched')) === 1n, salt = '0x' + (g('salt') || '').slice(2, 66).padStart(64, '0'), token = launched && g('token') ? A(g('token').slice(2, 66)) : tokenOfSalt(salt);
    out.push({ ...m, launched, token, pool: launched && g('pool') ? A(g('pool').slice(2, 66)) : null, target: F(numOf(g('target'))), raised: F(numOf(g('raised'))), deadline: Number(numOf(g('deadline'))), roost: Number(numOf(g('roost'))), dawnAt: Number(numOf(g('dawnAt'))), unlocked: Number(numOf(g('unlocked'))) / 10000, launchedAt: Number(numOf(g('launchedAt'))), cap: F(numOf(g('cap'))), pays: !!(g('revenue') && g('revenue').length >= 66), tax: g('revenue') && g('revenue').length >= 66 ? F(numOf(g('revenue'))) : 0,
      name: plain(strOf(g('name')), 40), symbol: plain(strOf(g('symbol')), 14).replace(/^\$+(?=[^$\s])/, ''), meta: plain(strOf(g('meta')), 200) }); });
  /* (THE TAX ON ITS WAY, 27 Nov 2026: a trade's tax is taken in the coin and stands in the coin's own account; the next sale turns it into BNB at the coin's tax processor, Flap's own; and there it waits
     until dispatch() is called, which anyone may and Flap's keeper does. Only then is it in the launcher. So a vault that stands at nothing after a day of buying is not
     broken, and the page can say where the tax is: taxed, the coins of tax not yet sold; wait, the BNB at the processor for the launcher's slot; proc, where to dispatch) */
  { const live = out.filter((o) => o.launched && o.pays && o.token); if (live.length) { try { const pr = await callMany(live.map((o) => ({ to: o.token, data: '0xf3635019' }))); live.forEach((o, i) => { const r = pr[i]; o.proc = r && r.length >= 66 && numOf(r) > 0n ? A(r.slice(2, 66)) : null; });
      const withP = live.filter((o) => o.proc), q = await callMany(withP.flatMap((o) => [{ to: o.proc, data: '0x5d6cafd5' }, { to: o.token, data: '0x70a08231' + o.token.slice(2).padStart(64, '0') }])); withP.forEach((o, i) => { o.wait = F(numOf(q[i * 2])); o.taxed = F(numOf(q[i * 2 + 1])); }); } catch (e) {} } }
  return out.filter((o) => o.name && o.symbol && o.target > 0); };
const ours = async (S) => { if (OURS && Date.now() - oursAt < 8000) return OURS; if (!oursWait) oursWait = readOurs(S).then((o) => { OURS = o; oursAt = Date.now(); return o; }).finally(() => { oursWait = null; }); try { return await oursWait; } catch (e) { return OURS || []; } };
/* a launch that is still raising, as a row: priced at what its pool will open at if the round fills (the target over 382,000 coins), which is a promise of the contract's and
   not a market's; its "liquidity" is the BNB that is in so far. `pre` says so, and the page draws and words it as a raise */
const preRow = (o, usd, now) => { const open = (o.target / (OUR_SUPPLY * POOL_SHARE)) * usd; return { id: 'flap_' + o.token, net: 'flap', paid: 'native', pool: 'flap_' + o.launcher, dex: 'flap-pool-launch', ticker: o.symbol, name: o.name, price: open, fdv: open * OUR_SUPPLY, mcap: open * OUR_SUPPLY, liq: Math.max(o.raised * usd, 0.01), created: o.ts * 1000,
  ch: { m5: null, h1: null, h6: null, h24: null }, tx: { m5: [0, 0, 0, 0], h1: [0, 0, 0, 0], h24: [0, 0, 0, 0] }, vol: { m5: 0, h1: 0, h24: 0 }, logo: PIC.has(o.token) ? PIC.get(o.token) : !!pictureAt(o.meta), logoFocus: null, dev: null, holdersN: null,
  pre: { launcher: o.launcher, target: o.target, raised: o.raised, cap: o.cap || 0, deadline: o.deadline * 1000, open: o.deadline > now && o.raised < o.target, creator: o.creator } }; };
/* (what the app's mint needs to know before it asks a wallet for anything: what a BNB is counted at, the fee for locking a coin's address, whether Flap has opened this factory and
   at what share of its floor, and so the smallest target that can ever launch: $750 over the pool's 38.2% of the supply, times that share, in BNB, rounded up to the next hundredth) */
export const mint = async () => { const fac = factory(), usd = await bnbUsd(), ok = /^0x[0-9a-f]{40}$/.test(fac), r = await callMany([{ to: PORTAL, data: '0xbc778a25' }, ...(ok ? [{ to: PORTAL, data: '0xa42ee793' + fac.slice(2).padStart(64, '0') }] : [])]), code = ok ? await rpc('eth_getCode', [fac, 'latest']).catch(() => '0x') : '0x';
  const fee = F(numOf(r[0])), enabled = !!(r[1] && numOf('0x' + r[1].slice(2, 66)) === 1n), bps = r[1] ? Number(N(r[1].slice(66, 130))) : 10000, share = enabled ? bps / 10000 : 1, min = Math.ceil(((750 * share) / POOL_SHARE / usd) * 100 + 1e-9) / 100;
  return { at: Date.now(), chain: 97, portal: PORTAL, tokenImpl: TOKEN_IMPL, factory: ok && code && code !== '0x' ? fac : null, usd, fee, enabled, bps, min: Math.max(min, 0.01), supply: OUR_SUPPLY, poolShare: POOL_SHARE }; };

// ── a coin's picture: its launch gave an address for it (a file on Flap's own gateway that names the picture, or the picture itself) ───────────────
const logoCoin = async (mint) => { const [c] = await coinOf(mint), img = KEPT.get(c.token) || (await picture(c).catch(() => null)); PIC.set(c.token, !!img); return img; };
const picture = async (c) => { const at = pictureAt(c.meta); if (!at) return null;
  const take = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(8000) }); if (!r.ok) return null; const type = (r.headers.get('content-type') || '').split(';')[0]; if (/^image\/(png|jpeg|webp|gif)$/.test(type)) { const buf = Buffer.from(await r.arrayBuffer()); return buf.length > 0 && buf.length < 900000 ? { type, buf } : null; }
    if (/json|text\/plain/.test(type)) { try { const j = JSON.parse(await r.text()); return typeof j.image === 'string' ? j.image : null; } catch (e) { return null; } } return null; };
  const first = await take(at); if (first && first.buf) return first; const next = typeof first === 'string' ? pictureAt(first) : null; if (!next) return null; const second = await take(next); return second && second.buf ? second : null; };
export const about = async (mint) => { const [c] = await coinOf(mint); return { name: c.name, symbol: c.symbol, creator: c.creator, launched: c.ts * 1000, tx: c.tx, pool: c.pool, token: c.token, supply: c.supply }; };

// ── the doors, for every coin on this water: one launched by anybody (above), or one of our own at any moment of its life ───────────────
/* (a launch has just been made or bought into: what was kept is dropped, so the next list is read from the chain) */
export const forget = () => { SEA = null; seaAt = 0; OURS = null; oursAt = 0; ROUND.clear(); LIFE.clear(); };      /* (the list of launches itself, twelve calls, is kept: a buy-in changes a round, not the list; a launch of ours is noticed by the list above) */
const mineOf = async (h, S) => { const a = bare(h); return (await ours(S)).find((o) => o.token === a || o.launcher === a || o.pool === a) || null; };
/* (open: the price the pool opened at, the whole raise against the 38.2% of the supply it was seeded with, at the same figure for a BNB that the row's own price is counted in.
   A buyer's height after the launch is 1.618 × the unlocked part × price ÷ this: the page reads it here and never works it back from two readings taken seconds apart, which
   put it 4% out in rehearsal, 26 Nov 2026) */
const withOurs = (row, o, usd) => ({ ...row, pool: 'flap_' + o.launcher, ours: { launcher: o.launcher, target: o.target, dawnAt: o.dawnAt * 1000, unlocked: o.unlocked, launchedAt: o.launchedAt * 1000, open: usd > 0 ? (o.target / (OUR_SUPPLY * POOL_SHARE)) * usd : null, pays: !!o.pays, tax: o.tax || 0, proc: o.proc || null, wait: o.wait || 0, taxed: o.taxed || 0 } });
/* (what the launcher itself wrote: who bought in and for how much, who took their BNB back, who has claimed and what they received) */
const ROUND = new Map();
const roundOf = async (o, S) => { const was = ROUND.get(o.launcher); if (was && Date.now() - was.at < 6000) return was.v; const logs = await logsOf(o.launcher, [[T_CONTRIBUTED, T_REFUNDED, T_FLEW_EARLY, T_FLEW_DAWN]], Math.max(1, o.block - 2), S.head), who = new Map(), ins = [];
  const P = (k) => { if (!who.has(k)) who.set(k, { paid: 0, got: 0, flown: false, first: 0 }); return who.get(k); };
  for (const l of logs) { const acct = A(l.topics[1].slice(2)), d = l.data.slice(2), v = F(N(W(d, 0))), ts = l.ts || Math.round(S.headTs - (S.head - l.b) * BLOCK_S), t = l.topics[0]; if (t === T_CONTRIBUTED) { const p = P(acct); p.paid += v; if (!p.first) p.first = ts; ins.push({ ts, acct, bnb: v, tx: l.transactionHash }); } else if (t === T_REFUNDED) P(acct).paid -= v; else { const p = P(acct); p.got += v; p.flown = true; } }
  const v = { who, ins }; ROUND.set(o.launcher, { at: Date.now(), v }); while (ROUND.size > 30) ROUND.delete(ROUND.keys().next().value); return v; };
export const feed = async () => { const usd = await bnbUsd(); let S = await sea(); const mine = await ours(S);
  /* (one of ours has launched and the sea's list of launches does not have it yet: the list is two minutes old at most. It is read again now, once, so the island goes from
     a raise to a coin in the same answer and never stands missing between the two) */
  if (mine.some((o) => o.launched && !S.by.has(o.token))) { SAID = null; SEA = null; seaAt = 0; S = await sea(); }
  const j = await feedCoin(), by = new Map(mine.map((o) => [o.token, o])), now = S.headTs;
  const pres = mine.filter((o) => !o.launched && (o.deadline > now || (o.raised > 0 && now - o.deadline < 21600))).sort((p, q) => q.ts - p.ts).map((o) => preRow(o, usd, now));      /* (still raising, or missed its target in the last six hours with BNB still to take back) */
  /* (OUR OWN LAUNCHES STAND FIRST, 27 Nov 2026; Zac, of his $HODL standing eighteenth in the row: "i feel like the hodl coin should be what u land on on hodlisland.com/flap". The sea you land
     on is its first island. Rounds still raising come first, newest first; then the coins launched through the house's own factory, newest launch first; then every other Flap launch by its
     day's trading, as before. A coin's place among the trending is still what its trading says, whatever place it is shown in: `trend` is counted before ours are brought forward, and `rank`
     is the place in the row. test/flap-order.mjs holds it) */
  const rows = j.isles.map((r, i) => { const o = by.get(bare(r.id)); return { ...(o ? withOurs(r, o, usd) : r), trend: i + 1 }; }), mineFirst = rows.filter((r) => r.ours).sort((p, q) => q.ours.launchedAt - p.ours.launchedAt);
  const isles = [...pres.map((r) => ({ ...r, trend: 0 })), ...mineFirst, ...rows.filter((r) => !r.ours)].slice(0, 24);
  return { ...j, isles: isles.map((r, i) => ({ ...r, trend: r.trend || i + 1, rank: i + 1, read: 0, both: false, up: null, lead: false })) }; };
export const island = async (pool) => { const S = await sea(), o = await mineOf(pool, S); if (o && !o.launched) return { at: Date.now(), isle: preRow(o, await bnbUsd(), S.headTs) }; if (!o) return islandCoin(pool); const j = await islandCoin('flap_' + o.token); return { ...j, isle: withOurs(j.isle, o, await bnbUsd()) }; };
/* (a raise's own tape: every buy-in is a buy, at the price the pool will open at) */
export const pulse = async (pool) => { const S = await sea(), o = await mineOf(pool, S); if (!o) return pulseCoin(pool); if (o.launched) return pulseCoin('flap_' + o.token); const usd = await bnbUsd(), R = await roundOf(o, S), open = o.target / (OUR_SUPPLY * POOL_SHARE);
  return { at: Date.now(), trades: R.ins.slice(-60).reverse().map((x) => ({ ts: x.ts * 1000, tx: x.tx, from: x.acct, side: 1, tokens: (x.bnb / o.target) * ROOST_TOKENS, usd: x.bnb * usd, price: open * usd })) }; };
export const chart = async (pool) => { const S = await sea(), o = await mineOf(pool, S); if (!o) return chartCoin(pool); if (o.launched) return chartCoin('flap_' + o.token); const usd = await bnbUsd(), open = (o.target / (OUR_SUPPLY * POOL_SHARE)) * usd; return { at: Date.now(), frame: 'hour', line: [[o.ts * 1000, open], [Date.now(), open]], ath: open, athAt: o.ts * 1000 }; };
export const candles = async (pool, tf) => { const S = await sea(), o = await mineOf(pool, S); if (!o) return candlesCoin(pool, tf); if (o.launched) return candlesCoin('flap_' + o.token, tf); return { at: Date.now(), tf, rows: [] }; };
export const logo = async (mint) => { const S = await sea(), o = await mineOf(mint, S); if (!o || o.launched) return logoCoin(o ? 'flap_' + o.token : mint); const img = KEPT.get(o.token) || (await picture(o).catch(() => null)); PIC.set(o.token, !!img); if (img) KEPT.set(o.token, img); return img; };
/* THE CROWD OF ONE OF OUR OWN. Raising: everyone who has bought in, in a boat, each with the share of the 618,000 coins the round would give them. Launched: the coin's own
   crowd as for any coin, and with it everyone still waiting on the unlock, each holding what the launcher would hand them THIS SECOND (flyNow) against the BNB they put in: that
   is their height, and it climbs as the share unlocks. Someone who has claimed holds real coins, and what they paid for them is the same BNB over the coins they were handed. */
export const crowd = async (mint) => { const S = await sea(), o = await mineOf(mint, S); if (!o) return crowdCoin(mint); const usd = await bnbUsd(), R = await roundOf(o, S), paidBy = [...R.who.entries()].filter(([, p]) => p.paid > 1e-12);
  if (!o.launched) { const holders = paidBy.map(([addr, p]) => { const amount = (p.paid / o.target) * ROOST_TOKENS; return { addr, amount, pct: (amount / OUR_SUPPLY) * 100, value: p.paid * usd, avg: null, buys: 1, sells: 0, rpnl: null, label: null, first: p.first * 1000 }; }).sort((p, q) => q.amount - p.amount).slice(0, 50);
    return { at: Date.now(), snapshotAt: S.headTs * 1000, max: 50, source: 'chain', holdersN: paidBy.length, dev: null, about: '', mintAuth: null, freezeAuth: null, honeypot: null, holders }; }
  const base = await crowdCoin('flap_' + o.token), price = (base.holders.length && base.holders[0].amount > 0 ? base.holders[0].value / base.holders[0].amount : 0), waiting = paidBy.filter(([, p]) => !p.flown);
  const now = await callMany(waiting.map(([addr]) => ({ to: o.launcher, data: '0xe1486203' + addr.slice(2).padStart(64, '0') }))), by = new Map(base.holders.map((h) => [h.addr, h]));
  for (const [addr, p] of paidBy) { const h = by.get(addr); if (p.flown && h && p.got > 0 && !(h.avg > 0)) { h.avg = (p.paid / p.got) * usd; h.buys = Math.max(1, h.buys); } }      // claimed: the coins are in their wallet, and this is what they cost
  waiting.forEach(([addr, p], i) => { const amount = F(numOf(now[i])); if (!(amount > 0)) return; const was = by.get(addr), row = { addr, amount: amount + (was ? was.amount : 0), pct: 0, value: 0, avg: (p.paid / amount) * usd, buys: 1 + (was ? was.buys : 0), sells: was ? was.sells : 0, rpnl: was ? was.rpnl : null, label: null, first: p.first * 1000, waiting: true }; row.pct = (row.amount / OUR_SUPPLY) * 100; row.value = row.amount * price; by.set(addr, row); });
  const holders = [...by.values()].sort((p, q) => q.amount - p.amount).slice(0, 50);
  return { ...base, holdersN: (base.holdersN || 0) + waiting.filter(([a]) => !base.holders.some((h) => h.addr === a)).length, dev: { addr: o.creator, pct: (by.get(o.creator) || { pct: 0 }).pct }, holders, round: { target: o.target, dawnAt: o.dawnAt * 1000, unlocked: o.unlocked } }; };
