/* ══ BLOCK · LAUNCH ════════════════════════════════════════════════════════════════════════════
   THE LAUNCH · 進水 SHINSUI · a coin struck in the mint is put on the chain here (26 Nov 2026, the BNB Bangkok hackathon; Zac: "how would you *LAUNCH* a new ncoin?!").
   The mint (47-mint.js) is the ceremony; this is what the ceremony does. One transaction from the player's own wallet, to Flap's Pool Launch Portal on BNB Testnet:
   newLauncher(the house's Launcher Factory, the coin's name, ticker, picture, the round's target and its two clocks). From that block the launch is an island on the
   Flap sea (api/_flap.mjs), raising; when its round fills, the same transaction that fills it seeds its pool.
   Laws kept: no key is in the page and nothing is signed here: the wallet in the browser signs, and it is asked once, for the one thing. Test BNB on a testnet, said
   where it is asked for; never play money and never called real. What the office knows (the factory, Flap's floor, the fee) comes through the harbour's one door.
   The coin's address is known before the coin exists: the Portal clones its token with CREATE2, so a salt is searched for here until the address ends 7777 (the Portal
   takes no other), a fifth of a second of hashing, and that address is the island's name from its first second.
   ?wallet=shim is a wallet for the tests (it forwards to window.__shimWallet, which the rehearsal sets): never a real one. */
const LAUNCH = (() => {
  const L = { last: null, busy: false }, PAD = '/pad/', UPLOAD = 'https://funcs.flap.sh/api/upload', CID = /^(Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{50,})$/, T_MADE = '0xea7f50fa3b1e6ae1ab196f7eac047851a7e3ae23feb2ec0c8098f4ca1181ca03';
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
  const pad32 = (h) => h.replace(/^0x/, '').padStart(64, '0'), u256 = (n) => BigInt(n).toString(16).padStart(64, '0'), wei = (tbnb) => BigInt(Math.round(tbnb * 1e9)) * 1000000000n, enc = new TextEncoder();
  const bytesHex = (b) => { let o = ''; for (const x of b) o += x.toString(16).padStart(2, '0'); return o; }, strTail = (s) => { const b = enc.encode(s), n = Math.ceil(b.length / 32) * 32; return u256(b.length) + bytesHex(b).padEnd(n * 2, '0'); };
  /* newLauncher(address factory, bytes data), where data is abi.encode(UkaConfig): one tuple of name, symbol, meta, salt, targetRaise, saleDuration, roostDuration, walletCap */
  const callData = (factory, c) => { const tails = [strTail(c.name), strTail(c.symbol), strTail(c.meta)], offs = []; let at = 8 * 32; for (const t of tails) { offs.push(at); at += t.length / 2; }
    const tuple = offs.map(u256).join('') + pad32(c.salt) + u256(c.target) + u256(c.sale) + u256(c.roost) + u256(c.cap) + tails.join(''), data = u256(32) + tuple, n = data.length / 2;
    return '0x2d9bc0de' + pad32(factory) + u256(64) + u256(n) + data.padEnd(Math.ceil(n / 32) * 64, '0'); };
  /* (the coin's address from a salt: keccak(0xff, the Portal, the salt, the hash of the 55 bytes of a minimal proxy of the Portal's token)) */
  const search = (facts) => new Promise((ok) => { const code = new Uint8Array(55); code.set(HEXB('3d602d80600a3d3981f3363d3d373d3d3d363d73'), 0); code.set(HEXB(facts.tokenImpl), 20); code.set(HEXB('5af43d82803e903d91602b57fd5bf3'), 40);
    const b = new Uint8Array(85); b[0] = 0xff; b.set(HEXB(facts.portal), 1); b.set(K256(code), 53); crypto.getRandomValues(b.subarray(21, 49)); let n = 0;
    const turn = () => { for (let i = 0; i < 6000; i++) { n++; b[49] = n >>> 24; b[50] = (n >>> 16) & 255; b[51] = (n >>> 8) & 255; b[52] = n & 255; const h = K256(b); if (h[30] === 0x77 && h[31] === 0x77) return ok({ salt: BHEX(b.subarray(21, 53)), token: BHEX(h.subarray(12)), tries: n }); } setTimeout(turn, 0); }; turn(); });
  const fail = (code, key, vars) => Object.assign(new Error(T(key, vars)), { code });
  const wallet = () => (String(flagVal('wallet', '')) === 'shim' && window.__shimWallet) || window.ethereum || null;
  const hands = async (step) => { const eth = wallet(); if (!eth) throw fail('nowallet', 'lnNoWallet'); step('wallet'); let acct;
    try { acct = (await eth.request({ method: 'eth_requestAccounts' }))[0]; } catch (e) { throw fail('refused', 'lnRefused'); } if (!acct) throw fail('refused', 'lnRefused');
    /* (a wallet that does not know BNB Testnet says so in its own way: 4902 by the book, the same number inside another error on a phone, or only words. So any answer but the
       player's own no is taken as "I do not have that chain", and the chain is offered to it; and whether it is on the chain is asked again afterwards, never assumed) */
    const on97 = async () => { try { return parseInt(await eth.request({ method: 'eth_chainId' }), 16) === 97; } catch (e) { return false; } };
    if (!(await on97())) { try { await eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: '0x61' }] }); }
      catch (e) { if (e && e.code === 4001) throw fail('wrongchain', 'lnChain'); try { await eth.request({ method: 'wallet_addEthereumChain', params: [{ chainId: '0x61', chainName: 'BNB Smart Chain Testnet', nativeCurrency: { name: 'tBNB', symbol: 'tBNB', decimals: 18 }, rpcUrls: ['https://bsc-testnet-rpc.publicnode.com'], blockExplorerUrls: ['https://testnet.bscscan.com'] }] }); } catch (e2) { throw fail('wrongchain', 'lnChain'); } }
      if (!(await on97())) throw fail('wrongchain', 'lnChain'); }
    L.me = String(acct).toLowerCase(); return { eth, acct }; };
  const mined = async (eth, tx) => { for (let i = 0; i < 150; i++) { await new Promise((r) => setTimeout(r, 700)); let rc = null; try { rc = await eth.request({ method: 'eth_getTransactionReceipt', params: [tx] }); } catch (e) {} if (rc) return rc; } return null; };
  const send = async (eth, acct, to, data, value) => { let tx; try { tx = await eth.request({ method: 'eth_sendTransaction', params: [{ from: acct, to, data, value: '0x' + value.toString(16) }] }); } catch (e) { throw fail(e && e.code === 4001 ? 'refused' : 'failed', e && e.code === 4001 ? 'lnRefused' : 'lnFailed'); } return tx; };
  /* (the picture is pinned on Flap's own gateway, as their launch form pins one: the coin's metadata names it, and every terminal that lists the coin reads it from there) */
  const pin = async (file, about, creator) => { const body = new FormData(); body.set('operations', JSON.stringify({ query: 'mutation Create($file: Upload!, $meta: MetadataInput!) { create(file: $file, meta: $meta) }', variables: { file: null, meta: { website: null, twitter: null, telegram: null, description: about, creator } } })); body.set('map', JSON.stringify({ 0: ['variables.file'] })); body.set('0', file);
    const r = await fetch(UPLOAD, { method: 'POST', body }); if (!r.ok) throw new Error('upload ' + r.status); const j = await r.json(), cid = j && j.data && j.data.create; if (!cid || !CID.test(cid)) throw new Error('no address for the picture'); return cid; };
  L.floor = async () => { const hb = typeof WORLD !== 'undefined' && WORLD.harbour; if (!hb || !hb.mint) throw fail('failed', 'lnNoFactory'); const f = await hb.mint(); L.facts = f; return { min: f.min, usd: f.usd, fee: f.fee, open: !!f.factory }; };
  L.raise = async (d, step = () => {}) => { if (L.busy) throw fail('failed', 'lnBusy'); L.busy = true; try {
      const name = String(d.name || '').trim().slice(0, 24), symbol = String(d.ticker || '').trim().replace(/^\$+/, '').slice(0, 8), target = +d.target, sale = Math.round(+d.saleSecs), roost = Math.round(+d.roostSecs); if (!name || !symbol || !(sale > 0) || !(roost > 0)) throw fail('failed', 'lnFailed');
      const { eth, acct } = await hands(step); await L.floor(); const facts = L.facts; if (!facts || !facts.factory) throw fail('failed', 'lnNoFactory'); if (!(target >= facts.min)) throw fail('low', 'lnLow', { min: facts.min });
      step('picture'); let meta = ''; if (d.picture && d.picture.size) { if (d.picture.size > 3e6 || !/^image\/(png|jpeg|webp|gif)$/.test(d.picture.type)) throw fail('failed', 'lnPicture'); try { meta = await pin(d.picture, name, acct); } catch (e) { throw fail('failed', 'lnPicture'); } }
      step('salt'); const found = await search(facts);
      step('sign'); const tx = await send(eth, acct, facts.portal, callData(facts.factory, { name, symbol, meta, salt: found.salt, target: wei(target), sale, roost, cap: wei(Math.min(target, Math.max(0, +d.walletCap || 0))) }), wei(facts.fee));      /* (cap: the most one wallet may put into the round, the launcher's own rule; nothing is no cap) */
      step('sent'); const rc = await mined(eth, tx); if (!rc || rc.status !== '0x1') throw fail('failed', 'lnFailed');
      const log = (rc.logs || []).find((l) => l.topics && l.topics[0] === T_MADE), launcher = log ? '0x' + log.data.slice(26, 66).toLowerCase() : null; if (!launcher) throw fail('failed', 'lnFailed');
      step('mined'); L.last = { launcher, token: found.token, tx, name, symbol }; return { launcher, tx, token: found.token }; } finally { L.busy = false; } };
  /* (and the three things a round asks of a wallet afterwards: buy in, claim, take the BNB back. Each is the launcher's own function, with nothing but its name) */
  const ask = async (launcher, sel, value, step = () => {}) => { if (!/^0x[0-9a-f]{40}$/i.test(String(launcher))) throw fail('failed', 'lnFailed'); const { eth, acct } = await hands(step); step('sign'); const tx = await send(eth, acct, launcher, sel, value); step('sent'); const rc = await mined(eth, tx); if (!rc || rc.status !== '0x1') throw fail('failed', 'lnFailed'); step('mined'); return { tx, from: String(acct).toLowerCase() }; };
  /* (fill: the amount that is meant to finish the round goes a billionth of a BNB over. The launcher takes only what the round has room for and sends the rest straight back
     in the same transaction, so a round whose total was not a round number can never be left one wei short of its own launch by this page's arithmetic) */
  /* THE POOL (27 Nov 2026). Once a round has launched, its coin
     trades in an ordinary pool: the launch's own V2 pair against WBNB, made through the Portal. BUY there is a swap from the player's own wallet, test BNB in and the
     coin out, through that pair's own router, with the coin's tax taken on the way (which is what fills THE VAULT). One transaction. What it will hand over is asked
     of the router first (getAmountsOut), and the least it may hand over is 85% of that: the 3% tax and a move by someone else's trade fit inside it, and anything
     worse the router itself refuses. The router is the one whose factory made the pair and whose WBNB is the pair's other side: both read from the chain and compared,
     27 Nov. tokens: what reached the wallet, read from the receipt's own transfer */
  const ROUTER = '0xd99d1c33f9fc3444f8101754abc46c52416550d1', WBNB64 = 'ae13d989dac2f0debff460ac112a837c89baa7cd'.padStart(64, '0'), T_MOVE = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
  const h64 = (n) => BigInt(n).toString(16).padStart(64, '0'), a64 = (a) => String(a).replace(/^0x/i, '').toLowerCase().padStart(64, '0'), tokenOk = (t) => /^0x[0-9a-f]{40}$/i.test(String(t));
  L.outFor = async (token, tbnb) => { const eth = wallet(); if (!eth || !tokenOk(token) || !(tbnb > 0)) return null;
    try { const r = await eth.request({ method: 'eth_call', params: [{ to: ROUTER, data: '0xd06ca61f' + h64(wei(tbnb)) + h64(64) + h64(2) + WBNB64 + a64(token) }, 'latest'] }); return r && r.length >= 2 + 64 * 4 ? BigInt('0x' + r.slice(2 + 64 * 3, 2 + 64 * 4)) : null; } catch (e) { return null; } };
  L.swap = async (token, tbnb, step = () => {}) => { if (!tokenOk(token) || !(tbnb > 0)) throw fail('failed', 'lnFailed'); const { eth, acct } = await hands(step), out = await L.outFor(token, tbnb); if (!out) throw fail('failed', 'swNoQuote');
    step('sign'); const data = '0xb6f9de95' + h64((out * 85n) / 100n) + h64(128) + a64(acct) + h64(Math.floor(Date.now() / 1000) + 1200) + h64(2) + WBNB64 + a64(token);
    const tx = await send(eth, acct, ROUTER, data, wei(tbnb)); step('sent'); const rc = await mined(eth, tx); if (!rc || rc.status !== '0x1') throw fail('failed', 'lnFailed');
    let got = 0n; for (const l of rc.logs || []) if (l.topics && l.topics[0] === T_MOVE && String(l.address).toLowerCase() === String(token).toLowerCase() && l.topics[2] && l.topics[2].slice(-40).toLowerCase() === String(acct).slice(2).toLowerCase()) got += BigInt(l.data);
    step('mined'); return { tx, from: String(acct).toLowerCase(), tokens: Number((got > 0n ? got : (out * 97n) / 100n) / 1000000000000n) / 1e6 }; };
  /* (and the way back: the coin to the pool for BNB. The router must first be allowed to take the coin, which is the coin's own approve, for the amount being sold and
     no more, asked each time it is short; then one swap, the 5% tax taken on the way. What the sale will hand over is asked first and 75% of that is the least it may:
     the tax, and the coin's own sale of the tax it has collected, which goes in ahead in the same transaction, fit inside. bnb: what reached the wallet, read from the
     receipt (the router's own unwrapping of the WBNB). held: what the wallet holds of the coin, asked of the coin itself) */
  const W_OUT = '0x7fcf532c15f0a6db0bd6d0e038bea71d30d808c7d98cb3bf7268a95bf5081b65', tw = (n) => BigInt(Math.floor(n * 1e6)) * 1000000000000n;
  L.held = async (token) => { const eth = wallet(); if (!eth || !tokenOk(token)) return null; try { const a = (await eth.request({ method: 'eth_accounts' }))[0] || (await eth.request({ method: 'eth_requestAccounts' }))[0]; if (!a) return null; const r = await eth.request({ method: 'eth_call', params: [{ to: token, data: '0x70a08231' + a64(a) }, 'latest'] }); return r && r.length >= 66 ? Number(BigInt(r) / 1000000000000n) / 1e6 : null; } catch (e) { return null; } };
  L.backFor = async (token, tokens) => { const eth = wallet(); if (!eth || !tokenOk(token) || !(tokens > 0)) return null;
    try { const r = await eth.request({ method: 'eth_call', params: [{ to: ROUTER, data: '0xd06ca61f' + h64(tw(tokens)) + h64(64) + h64(2) + a64(token) + WBNB64 }, 'latest'] }); return r && r.length >= 2 + 64 * 4 ? BigInt('0x' + r.slice(2 + 64 * 3, 2 + 64 * 4)) : null; } catch (e) { return null; } };
  L.sell = async (token, tokens, all, step = () => {}) => { if (!tokenOk(token) || !(tokens > 0)) throw fail('failed', 'lnFailed'); const { eth, acct } = await hands(step), call = (to, data) => eth.request({ method: 'eth_call', params: [{ to, data }, 'latest'] });
    let amt = tw(tokens); if (all) { try { const r = await call(token, '0x70a08231' + a64(acct)); if (r && r.length >= 66 && BigInt(r) > 0n) amt = BigInt(r); } catch (e) {} } if (!(amt > 0n)) throw fail('failed', 'lnFailed');
    let allowed = 0n; try { const r = await call(token, '0xdd62ed3e' + a64(acct) + a64(ROUTER)); if (r && r.length >= 66) allowed = BigInt(r); } catch (e) {}
    if (allowed < amt) { step('allow'); const t0 = await send(eth, acct, token, '0x095ea7b3' + a64(ROUTER) + h64(amt), 0n), r0 = await mined(eth, t0); if (!r0 || r0.status !== '0x1') throw fail('failed', 'lnFailed'); }
    let out = 0n; try { const r = await call(ROUTER, '0xd06ca61f' + h64(amt) + h64(64) + h64(2) + a64(token) + WBNB64); if (r && r.length >= 2 + 64 * 4) out = BigInt('0x' + r.slice(2 + 64 * 3, 2 + 64 * 4)); } catch (e) {} if (!(out > 0n)) throw fail('failed', 'swNoQuote');
    step('sign'); const data = '0x791ac947' + h64(amt) + h64((out * 75n) / 100n) + h64(160) + a64(acct) + h64(Math.floor(Date.now() / 1000) + 1200) + h64(2) + a64(token) + WBNB64;
    const tx = await send(eth, acct, ROUTER, data, 0n); step('sent'); const rc = await mined(eth, tx); if (!rc || rc.status !== '0x1') throw fail('failed', 'lnFailed');
    let got = 0n; for (const l of rc.logs || []) if (l.topics && l.topics[0] === W_OUT && String(l.address).toLowerCase() === '0x' + WBNB64.slice(24) && l.topics[1] && l.topics[1].slice(-40).toLowerCase() === ROUTER.slice(2)) got += BigInt(l.data);
    step('mined'); return { tx, from: String(acct).toLowerCase(), tokens: Number(amt / 1000000000000n) / 1e6, bnb: Number((got > 0n ? got : (out * 95n) / 100n) / 1000000000n) / 1e9 }; };
  /* (dispatch(): the tax processor's own open door. It sends the BNB that is waiting there to the launch's slots, the launcher's among them: THE TAX ON ITS WAY, api/_flap.mjs) */
  L.dispatch = (proc, step) => ask(proc, '0xe9c4a3ac', 0n, step);
  L.buyIn = (launcher, tbnb, step, fill) => ask(launcher, '0xd7bb99ba', wei(tbnb) + (fill ? 1000000000n : 0n), step); L.claim = (launcher, step) => ask(launcher, '0x2c2e3abf', 0n, step); L.refund = (launcher, step) => ask(launcher, '0x590e1ae3', 0n, step); L.collect = (launcher, step) => ask(launcher, '0xe5225381', 0n, step);
  /* WHAT THE WALLET HOLDS, for the desk (THE DESK ON A RAISING ISLAND, 41-sheets.js): asked of the wallet itself, read and nothing more. Without `ask` not a word is shown to
     the player: a wallet that has not met this page answers with no account, and that is said back ({ off }); one on another chain says so ({ wrong }); a browser with no
     wallet at all, { none }. With `ask` the wallet's own "connect" comes up, and its change of chain, exactly as before a transaction (hands) */
  /* THE VAULT (27 Nov 2026; the Flap track's own words for it: "a Launcher UI + Vault UI"). The launcher is also where the token's tax goes: 38.2% of every trade's tax arrives there as BNB for the
     round's buyers who waited to the end of the unlock. What a wallet's part of it is, is the launcher's own answer, asked through that wallet with no word to the player: bnbAtDawn(address), what
     it is still owed from the tax so far; collectable(address), what it can take in this block (nothing before the unlock ends); collected(address), what it has taken. L.collect sends collect() */
  L.vault = async (launcher, ask) => { const eth = wallet(); if (!eth) return { none: true }; let acct = null;
    if (ask) acct = (await hands(() => {})).acct; else { try { const a = await eth.request({ method: 'eth_accounts' }); acct = a && a[0]; } catch (e) {} }
    if (!acct) return { off: true }; acct = String(acct).toLowerCase(); let chain = 0; try { chain = parseInt(await eth.request({ method: 'eth_chainId' }), 16); } catch (e) {}
    if (chain !== 97) return { acct, wrong: true }; if (!/^0x[0-9a-f]{40}$/i.test(String(launcher || ''))) return { acct, unread: true };
    const arg = acct.slice(2).padStart(64, '0'), call = async (sel) => { try { const r = await eth.request({ method: 'eth_call', params: [{ to: launcher, data: sel + arg }, 'latest'] }); return r && r.length >= 66 ? Number(BigInt(r) / 10000000000n) / 1e8 : 0; } catch (e) { return null; } };
    const [atDawn, ready, taken] = await Promise.all([call('0x3f01fe1c'), call('0x6aa0fddc'), call('0x38e43840')]); L.me = acct;
    return atDawn === null ? { acct, unread: true } : { acct, atDawn, ready: ready || 0, taken: taken || 0 }; };
  L.purse = async (ask, launcher) => { const eth = wallet(); if (!eth) return { none: true }; let acct = null;
    if (ask) acct = (await hands(() => {})).acct; else { try { const a = await eth.request({ method: 'eth_accounts' }); acct = a && a[0]; } catch (e) {} }
    if (!acct) return { off: true }; acct = String(acct).toLowerCase(); let chain = 0; try { chain = parseInt(await eth.request({ method: 'eth_chainId' }), 16); } catch (e) {}
    if (chain !== 97) return { acct, wrong: true }; let w = null; try { w = BigInt(await eth.request({ method: 'eth_getBalance', params: [acct, 'latest'] })); } catch (e) {}
    let mine = 0; if (w !== null && /^0x[0-9a-f]{40}$/i.test(String(launcher || ''))) { try { const r = await eth.request({ method: 'eth_call', params: [{ to: launcher, data: '0x42e94c90' + acct.slice(2).padStart(64, '0') }, 'latest'] }); if (r && r.length >= 66) mine = Number(BigInt(r) / 1000000000n) / 1e9; } catch (e) {} }      /* (what this wallet has put into that round already: the launcher's own contributions(address), for a round with a cap on each wallet) */
    L.me = acct; return w === null ? { acct, unread: true, mine: 0 } : { acct, tbnb: Number(w / 1000000000n) / 1e9, mine }; };      /* (unread: on BNB Testnet, and its node would not say what the wallet holds. It was answered as the wrong chain, which sent the player to a key that switches to the chain they were already on) */
  /* the lens goes to the new island: the sea is read again at once, and the launch is its first island */
  L.land = async (launcher) => { const hb = typeof WORLD !== 'undefined' && WORLD.harbour, id = L.last && L.last.launcher === String(launcher).toLowerCase() ? 'flap_' + L.last.token : null; if (!hb || !hb.reload) return false; try { await hb.reload(launcher); } catch (e) {} if (id && typeof WORLD !== 'undefined' && WORLD.bear) WORLD.bear(id, true);      /* (THE ISLAND IS RAISED, 24-world.js: it is set down under the water and comes up) */ if (id && typeof SHELL !== 'undefined' && SHELL.sailTo) { try { await SHELL.sailTo(id); } catch (e) {} } return true; };
  /* (until buying in and claiming are native, a raising island's BUY goes to the launch page at that launch: the house's own page, at /pad) */
  L.open = (launcher) => { location.assign(PAD + '?land=testnet#/m/' + String(launcher)); };
  L.callData = callData; L.search = search; L.keccak = (s) => BHEX(K256(typeof s === 'string' ? enc.encode(s) : s));
  return L;
})();
