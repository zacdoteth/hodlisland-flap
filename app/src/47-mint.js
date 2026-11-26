
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SHELL · 鋳 CHŪ · THE MINT: where a coin is struck, and from where it is raised
// 26 Nov 2026, Zac, at the BNB Bangkok hackathon, of launching a coin on Flap from inside the app: "how would you *LAUNCH* a new coin?!?! nahmean?! like how epic is our BUY?!?!
// where hes pumping the balloon?!?! how would you launch". BUY is a body doing a thing: a pump, a breath, a lift. So is this. A coin is MINTED, and minting is a press:
//   the lesson, with no words    the picture is on the die, the gold on the anvil is blank, and the die hangs over it from its screw
//   the hold                     hold the one gold key and the die is wound up its screw (it slows as it nears the top, three low notes climb, your animal braces);
//                                at the top one frame is HELD, a tenth of a second in which nothing moves
//   the strike                   let go and it is down in a twentieth of a second, three frames. On the frame it lands: the glass jolts four pixels, a white ring opens from the
//                                coin and is gone in a fifth of a second, the die gives a twelfth of its height and springs back up its screw, sparks leave, iron rings on gold,
//                                the heaviest touch the hand has, and the gold is no longer blank: it is thrown up off the anvil turning, your picture struck into it
//   and only then                its name is lettered under it, and your animal is glad
// A press under 0.382 s only shakes the die (it wants holding); a thumb slid off the key before it lets go strikes nothing, as the slide to buy forgives a thumb.
// Then what it costs to RAISE it: a target in test BNB, how long the sale stays open, how long the unlock runs, and one gold key. That key is the lead's half (LAUNCH,
// 48-launch.js: the wallet, the picture pinned, the coin's address found, the Portal's newLauncher): this block only walks beside it, a word a step, the coin turning.
// With no LAUNCH the key says the mint is not open yet; ?mint=mock stands a rehearsal in its place that sends nothing.
// What is drawn: the blank, the anvil, the die and its screw are this block's own lines (SVG, nothing borrowed). The struck coin is THE COIN ITSELF (39-coin.js), the
// live one, as large as the glass allows and a pixel of its own for each of the glass's. Your animal is the booth's photograph of your own character.
// The way in is on the Flap sea only (?chains=flap): a blank gold coin with a plus at the head of the row of coins. ?mint opens it on landing. Every word is in COPY.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
const MINT = (() => {
  const M = { on: false, step: 'name', draft: null, last: '', shook: false, log: [], timings: null }, app = document.getElementById('app');
  const FLAP = String(flagVal('chains', '') || '').toLowerCase() === 'flap', MOCK = String(flagVal('mint', '')) === 'mock';
  /* the clock of a strike, in milliseconds: PHI's own where a length was free to choose (0.618, 0.382), and the four the hand feels given as they were asked for */
  const T_WIND = 618, T_MIN = 382, T_HELD = 100, T_DOWN = 50, T_SQUASH = 62, T_UP = 382, T_RING = 200, T_SHAKE = 125, T_AIR = 618;
  /* (?mintslow=8 runs the strike's own clock eight times slower, so each of its frames can be photographed: the die, the ring, the sparks, the throw. The coin's own spin is its own and is not slowed) */
  const SLOW = clamp(+flagVal('mintslow', 1) || 1, 1, 32), clock = () => performance.now() / SLOW;
  /* where the die's face stands over the coin's middle, in coin widths (up is less): at rest, wound up, on the coin, and out of the way after */
  const Y = { idle: -0.6, top: -0.95, hit: -0.035, park: -1.84 };      /* (parked, its foot is 0.1 of a coin above the scene's top, where its box is cut: at -1.58 a dark crescent of it stayed under the plate, behind the coin) */
  const calm = () => app.dataset.calm !== undefined || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const fresh = () => ({ name: '', ticker: '', own: false, blob: null, url: '', struck: false, target: 0, custom: false, sale: 3600, roost: 300, cap: 0 });
  M.draft = fresh();
  /* THE TICKER IS MADE FROM THE NAME as it is typed, until the player edits it: one word is its first eight letters; several are joined if they come to eight or fewer,
     else the first word if it is three to eight letters, else their initials. Any script's letters and digits count; nothing else does */
  M.tickerOf = (name) => { const w = String(name || '').match(/[\p{L}\p{N}]+/gu) || []; if (!w.length) return ''; const up = (s) => [...s].slice(0, 8).join('').toLocaleUpperCase(), all = w.join('');
    if (w.length === 1 || [...all].length <= 8) return up(all); const n0 = [...w[0]].length; return n0 >= 3 && n0 <= 8 ? up(w[0]) : up(w.map((x) => [...x][0]).join('')); };
  const letter = () => ([...(M.draft.ticker || M.draft.name || '$')].find((c) => /[\p{L}\p{N}$]/u.test(c)) || '$').toLocaleUpperCase();
  const facts = () => { const D = M.draft; return { id: D.url ? 'mint:pic' : 'mint:' + letter(), logo: D.url || '', ticker: D.ticker || D.name || '$' }; };
  const coinOn = () => typeof COIN !== 'undefined' && COIN.ON, ready = () => !coinOn() || COIN.ready(facts());

  // ── the lead's half, or its stand-in ─────────────────────────────────────────────────────────────
  const REHEARSAL = { mock: true, floor: () => new Promise((ok) => setTimeout(() => ok({ min: 2.81, usd: 700, fee: 0.005 }), 120)),
    raise: (what, said) => new Promise((ok) => { const steps = [['wallet', 0], ['picture', 500], ['salt', 1000], ['sign', 1618], ['sent', 2236], ['mined', 3000]]; for (const [s, ms] of steps) setTimeout(() => said(s), ms); setTimeout(() => ok({ launcher: '0x' + '5eed'.repeat(10), tx: '0x' + 'ab'.repeat(32) }), 3090); }) };
  const launcher = () => (MOCK ? REHEARSAL : typeof LAUNCH !== 'undefined' && LAUNCH && LAUNCH.raise ? LAUNCH : null);      /* (asked for by name, the rehearsal is the rehearsal, whether or not the real launch is in the page: it was only the stand-in while the launch was not yet written, and after the two were joined ?mint=mock sent for real) */
  let FLOOR = null; M.floor = async () => { const L = launcher(); if (!L) return null; if (!FLOOR) { try { FLOOR = await L.floor(); } catch (e) { FLOOR = null; } } return FLOOR; };
  const amount = (v) => String(Math.round(v * 1000) / 1000).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''), targets = () => { if (!FLOOR || !(FLOOR.min > 0)) return []; const m = Math.ceil(FLOOR.min * 100 - 1e-9) / 100; return [m, m * 2, m * 5]; };

  // ── what is drawn: the anvil and the blank that lies on it, and the die on its screw. One unit is a hundredth of the coin's width ──────────
  const IRON = `<linearGradient id="mnIron" x1="0" x2="1"><stop offset="0" stop-color="#6a4a44"/><stop offset=".07" stop-color="#38406c"/><stop offset=".42" stop-color="#1d2548"/><stop offset=".86" stop-color="#121834"/><stop offset="1" stop-color="#2a3566"/></linearGradient><linearGradient id="mnTop" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#4a568c"/><stop offset=".55" stop-color="#2a3360"/><stop offset="1" stop-color="#1c2448"/></linearGradient><linearGradient id="mnWarm" x1="0" x2="1"><stop offset="0" stop-color="#ffa35a" stop-opacity=".85"/><stop offset="1" stop-color="#ffa35a" stop-opacity="0"/></linearGradient>`;
  const drum = (cy, rx, ry, h, cls = '') => `<path class="${cls}" fill="url(#mnIron)" d="M${-rx} ${cy}v${h}a${rx} ${ry} 0 0 0 ${rx * 2} 0v${-h}z"/><path fill="url(#mnWarm)" opacity=".55" d="M${-rx} ${cy}v${h}a${rx} ${ry} 0 0 0 ${rx * 0.22} ${ry * 0.6}v${-h}z"/><ellipse cx="0" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#mnTop)"/><path d="M${-rx} ${cy}a${rx} ${ry} 0 0 0 ${rx * 2} 0" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width=".9"/>`;
  const ANVIL = `<svg class="mnBed" viewBox="-130 -152 260 257" aria-hidden="true"><defs>${IRON}<radialGradient id="mnGold" cx=".36" cy=".3" r=".9"><stop offset="0" stop-color="#fff6cf"/><stop offset=".42" stop-color="#ffd768"/><stop offset=".8" stop-color="#f2ad2c"/><stop offset="1" stop-color="#c7800f"/></radialGradient><linearGradient id="mnEdge" x1="0" x2="1"><stop offset="0" stop-color="#b5730c"/><stop offset=".3" stop-color="#ffd56a"/><stop offset=".62" stop-color="#d08b16"/><stop offset="1" stop-color="#8a5206"/></linearGradient><filter id="mnSoft" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="3.2"/></filter></defs>
    <ellipse cx="0" cy="84" rx="104" ry="11" fill="#02040c" opacity=".5" filter="url(#mnSoft)"/>
    ${drum(54, 88, 15, 22)}${drum(22, 56, 12, 34)}${drum(3, 76, 31, 13)}
    <ellipse cx="0" cy="3" rx="61" ry="24.6" fill="none" stroke="#0b1024" stroke-opacity=".55" stroke-width="1.4"/><ellipse cx="0" cy="3.8" rx="61" ry="24.6" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width=".8"/>
    <g class="mnBlank"><ellipse cx="1.5" cy="7.5" rx="53" ry="22.5" fill="#02040c" opacity=".55" filter="url(#mnSoft)"/>
      <path fill="url(#mnEdge)" d="M-50 0v5.2a50 21 0 0 0 100 0v-5.2z"/><path d="M-50 2.6a50 21 0 0 0 100 0" fill="none" stroke="#7a4a05" stroke-opacity=".7" stroke-width="5" stroke-dasharray=".9 1.5"/>
      <ellipse cx="0" cy="0" rx="50" ry="21" fill="url(#mnGold)"/><ellipse cx="0" cy="0" rx="44.5" ry="18.4" fill="none" stroke="#a86a08" stroke-opacity=".5" stroke-width="1.1"/><ellipse cx="0" cy=".7" rx="44.5" ry="18.4" fill="none" stroke="#fff8d8" stroke-opacity=".7" stroke-width=".8"/>
      <path d="M-49.4 -3a50 21 0 0 1 60 -17.6" fill="none" stroke="#fffbe6" stroke-opacity=".9" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="-13" cy="-5" rx="19" ry="5.2" fill="#fff" opacity=".34" transform="rotate(-8 -13 -5)"/></g></svg>`;
  const DIE = `<svg class="mnHead" viewBox="-60 -230 120 255" aria-hidden="true"><defs><pattern id="mnThread" width="18" height="7" patternUnits="userSpaceOnUse"><rect width="18" height="7" fill="#232b52"/><path d="M-2 6.4 20 1.2" stroke="#5a67a0" stroke-width="1.5"/><path d="M-2 8.6 20 3.4" stroke="#0c1128" stroke-width="1.3"/></pattern></defs>
    <rect x="-8" y="-230" width="16" height="196" fill="url(#mnThread)"/><rect x="-8" y="-230" width="3.2" height="196" fill="#ffa35a" opacity=".3"/><rect x="5.6" y="-230" width="2.4" height="196" fill="#8ea0ff" opacity=".18"/>
    ${drum(-52, 21, 8.4, 9)}<ellipse cx="0" cy="0" rx="53" ry="22" fill="#080c1e"/>${drum(-41, 53, 22, 41)}
    <ellipse cx="0" cy="-41" rx="45" ry="18.6" fill="none" stroke="#0b1024" stroke-opacity=".5" stroke-width="1.2"/><path d="M-53 -3.5a53 22 0 0 0 106 0" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2.4"/>
    <circle cx="0" cy="-17" r="15.6" fill="#0b1026"/><circle cx="0" cy="-17" r="15.6" fill="none" stroke="#c99a3a" stroke-width="1.6"/><circle cx="0" cy="-17" r="13.2" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1"/></svg>`;
  const X = '<svg class="i" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>';
  const PIC = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10.5" r="1.7"/><path d="m5 17 5-4.5 3.5 3 2.5-2 3 3.5"/></svg>';
  const PEN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 20 1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5z"/></svg>';
  /* the blank coin with a plus: the way in, and the same drawing wherever it stands */
  const blankKey = (px) => `<i class="mkc" style="width:${px}px;height:${px}px" aria-hidden="true">${PLUS}</i>`;
  /* (the rail's: a chip like the coins beside it, the blank where their picture is and two words where their name and size are. A bare gold plus was the purse's own key over
     again, at the other end of the same row of the glass: the words say which plus this is) */
  M.key = (where) => (FLAP ? `<button type="button" class="mintKey rail" data-mnk="open" aria-label="${T('mnNew')}"><span class="cl">${blankKey(32)}</span><b>${T('mnRail')}</b><span class="r2"><em>${T('mnRailSub')}</em></span></button>` : '');

  // ── the glass ──────────────────────────────────────────────────────────────────────────────────
  let root = null, S = { phase: 'idle' }, pushed = false, backing = 0, prepT = 0, Dpx = 144, tossing = null;
  const q = (s) => (root ? root.querySelector(s) : null);
  /* YOUR ANIMAL, at the anvil's foot: three of the booth's photographs of your own character (39-icons.js), in three of its plain moods. The booth dresses a sitter for the
     height they hang at, and the first prints asked for came back in a snorkel and in goggles; the glad one keeps the scarf the app gives anyone who has doubled. They are the
     dressing room's figure, the booth's sharpest print of a whole animal with no balloon (208 px across; the card's is 176, and at three pixels to the point it was soft) */
  const pal = () => { const L = HERO.look || STORE.s.look || {}, px = Math.round(Dpx * 0.56); if (typeof BOOTH === 'undefined' || !BOOTH.ok) return `<span class="p idle joy strain">${faceOf(L, Math.round(px * 0.8))}</span>`;
    return `<span class="p idle">${BOOTH.img('fig', { ...L, u: 0.12 }, px)}</span><span class="p strain">${BOOTH.img('fig', { ...L, u: 0.005 }, px)}</span><span class="p joy">${BOOTH.img('fig', { ...L, u: 0.45 }, px)}</span>`; };
  const size = () => { const vw = window.innerWidth, vh = window.innerHeight, wide = vw >= 900; Dpx = Math.round(clamp(Math.min(vw * 0.42, (vh - (wide ? 380 : vh < 680 ? 372 : 356)) / 2.57), 104, 233));      /* (a phone keeps 356 px under the anvil, where it kept 296: the raise has a fourth row since a wallet's cap was offered, and with three rows' room its small print stood 26 px under the glass of a 716 px phone and its key at the very foot of a 640 px one) */ root.style.setProperty('--d', Dpx + 'px'); root.classList.toggle('wide', wide); };
  const build = () => { if (root) return; root = document.createElement('div'); root.id = 'mint'; root.hidden = true;
    root.innerHTML = `<div class="mnStage" role="dialog" aria-modal="true" aria-labelledby="mnT"><span class="mnPlate" id="mnT">${T('mnPlate')}</span><button type="button" class="gx mnX" data-mnk="close" aria-label="${T('mnClose')}">${X}</button>
      <div class="mnScene"><i class="mnNut" aria-hidden="true"></i>${ANVIL}<div class="mnWell" aria-hidden="true"><div class="mnDie">${DIE}<span class="mnFace"></span></div></div><i class="mnRing" aria-hidden="true"></i><span class="mnSparks" aria-hidden="true"></span><span class="mnCoin"></span><i class="mnShade" aria-hidden="true"></i><span class="mnPal" aria-hidden="true"></span></div>
      <p class="mnName" aria-live="polite"><b></b><span class="num"></span></p><div class="mnForm"></div></div>`;
    app.appendChild(root);
    root.addEventListener('keydown', (e) => { e.stopPropagation(); const t = e.target; if (e.key === 'Escape') { if (t && t.matches && t.matches('input')) return t.blur(); return M.close(); }
      if (e.key === 'Enter' && t && t.matches && t.matches('input')) { e.preventDefault(); if (t.id === 'mnName') { const n = q('#mnTick'); if (n) n.focus(); } else t.blur(); } });
    root.addEventListener('pointerdown', (e) => { if (e.target === root && M.step !== 'going') M.close(); });      // a press on the glass round the stage puts it away
    root.addEventListener('input', onInput); root.addEventListener('change', onChange); };
  const face = () => { const f = q('.mnFace'), D = M.draft; if (!f) return; f.innerHTML = D.url ? `<img src="${D.url}" alt="">` : `<b>${esc(letter())}</b>`; nameLine(D.struck); };      // (what is cut into the die, and with it the name under the press: both follow every key)
  /* ITS NAME, UNDER THE PRESS. While it is being typed it stands there faint, in the letters it will be struck in, so the room under the anvil is never an empty band and the
     player reads the coin's name large as they write it; the strike letters it: it comes up to full cream with a spring, 0.618 s after the die lands */
  const nameLine = (on) => { const n = q('.mnName'), D = M.draft, name = D.name.trim(); n.firstChild.textContent = name; n.lastChild.textContent = D.ticker ? '$' + D.ticker : ''; n.classList.toggle('on', !!on); n.classList.toggle('mnGhost', !on && !!name); };

  // ── the form: what it is called, then what it costs to raise it ───────────────────────────────────────
  /* ONE GLASS CONTROL A ROW (27 Nov 2026, Zac, of the round's four rows of three separate chips: "the 3 buttons on each row feels like we could design it better … iOS liquid glass level quality"). He is
     right: twelve loose buttons read as a form. Each row is now the app's own control, the one track with the lens that slides to what is chosen (.seg, as the feeds and the sheets have it): one
     object a row, and the choice is seen to move. ?mintseg=0 is the loose chips. The marks the checks press by (data-k, data-v, aria-pressed) are as they were */
  const SEG = String(flagVal('mintseg', '')) !== '0';
  const track = (k, n, i, inner) => `<div class="mnChips${SEG ? ' seg' : ''}" data-k="${k}" role="group"${SEG ? ` style="--n:${n};--i:${Math.max(i, 0)}"${i < 0 ? ' data-none' : ''}` : ''}>${SEG ? '<i class="lens"></i>' : ''}${inner}</div>`;
  const chips = (k, list, cur) => track(k, list.length, list.findIndex(([v]) => v === cur), list.map(([v, word]) => `<button type="button" data-v="${v}" aria-pressed="${v === cur}">${word}</button>`).join(''));
  const TIMES = () => [[300, T('mn5m')], [3600, T('mn1h')], [86400, T('mn1d')]];
  const form = () => { const f = q('.mnForm'), D = M.draft; root.dataset.step = M.step;
    if (M.step === 'name') { f.innerHTML = `<div class="mnRowN"><label class="mnF n"><input id="mnName" maxlength="24" value="${esc(D.name)}" placeholder="${T('mnName')}" aria-label="${T('mnName')}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next"></label><label class="mnF t"><b aria-hidden="true">$</b><input id="mnTick" maxlength="8" value="${esc(D.ticker)}" placeholder="${T('mnTick')}" aria-label="${T('mnTick')}" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"></label></div>
        <label class="mnPic${D.url ? ' set' : ''}"><input type="file" id="mnFile" accept="image/png,image/jpeg,image/webp,image/gif">${PIC}<span>${T(D.url ? 'mnPicSet' : 'mnPic')}</span></label>
        <button type="button" class="mnKey" id="mnStrike" disabled><i class="fill" aria-hidden="true"></i><b>${T('mnNameFirst')}</b></button>`; bindKey(); keyWord(); return; }
    if (M.step === 'raise') { const tg = targets(), L = launcher();
      f.innerHTML = `${tg.length ? `<div class="mnRow"><span class="k">${T('mnRaiseK')}</span>${D.custom ? `<label class="mnF mnAmt"><input id="mnAmt" inputmode="decimal" value="${amount(D.target)}" aria-label="${T('mnPencil')}" autocomplete="off"><em>${T('mnUnit')}</em></label>` : `${track('target', tg.length + 1, tg.findIndex((v) => Math.abs(v - D.target) < 1e-9), tg.map((v) => `<button type="button" data-v="${v}" aria-pressed="${Math.abs(v - D.target) < 1e-9}">${amount(v)}</button>`).join('') + `<button type="button" class="pen" data-pen="1" aria-label="${T('mnPencil')}">${PEN}</button>`)}<em class="u">${T('mnUnit')}</em>`}</div>` : `<p class="mnWait" role="status">${T(L ? 'mnAsking' : 'mnNotOpen')}</p>`}
        <div class="mnRow"><span class="k">${T('mnSaleK')}</span>${chips('sale', TIMES(), D.sale)}</div><div class="mnRow"><span class="k">${T('mnRoostK')}</span>${chips('roost', TIMES(), D.roost)}</div><div class="mnRow"><span class="k">${T('mnCapK')}</span>${chips('cap', [[0, T('mnCapNone')], [0.25, '25%'], [0.1, '10%']], D.cap)}</div>
        ${M.err ? `<p class="mnErr" role="alert">${esc(M.err)}</p>` : ''}<button type="button" class="mnKey" id="mnRaise"><b>${T('mnRaise')}</b></button>
        <p class="mnFine">${T('mnFine')}${FLOOR && FLOOR.fee > 0 ? ' ' + T('mnFee', { fee: amount(FLOOR.fee) }) : ''} <button type="button" class="mnAgain" data-mnk="again">${T('mnAgain')}</button></p>`; return; }
    f.innerHTML = `<p class="mnStep" role="status"><b id="mnStepW">${T('mnS_wallet')}</b><span class="mnPips" aria-hidden="true">${STEPS.map(() => '<i></i>').join('')}</span><span>${T('mnGoing')}</span></p>`; pips(0); };
  /* the six steps of raising it, as the lead's half says them, and a pip for each: the ones behind are cream, the one being done breathes, the ones to come are faint */
  const STEPS = ['wallet', 'picture', 'salt', 'sign', 'sent', 'mined'], pips = (at) => { const p = root.querySelectorAll('.mnPips i'); p.forEach((e, i) => { e.className = i < at ? 'done' : i === at ? 'now' : ''; }); };
  const keyWord = () => { const k = q('#mnStrike'); if (!k) return; const D = M.draft, named = !!(D.name.trim() && D.ticker), ok = named && ready(); k.disabled = !ok || S.phase !== 'idle' && S.phase !== 'wind' && S.phase !== 'top'; if (S.phase === 'idle') k.lastChild.textContent = T(!named ? 'mnNameFirst' : ok ? 'mnHold' : 'mnGetting'); };
  /* the striking is worked out a quarter second after the last key, so by the time a thumb reaches the gold key the relief is ready (39-coin.js: two or three milliseconds a turn, between frames) */
  const prep = () => { clearTimeout(prepT); prepT = setTimeout(() => { if (!M.on || M.draft.struck) return; if (coinOn() && (M.draft.name.trim() || M.draft.url)) COIN.prep(facts()); keyWord(); }, 250); };
  const onInput = (e) => { const D = M.draft, t = e.target; M.err = '';
    if (t.id === 'mnName') { D.name = t.value.replace(/\s+/g, ' ').replace(/^\s/, '').slice(0, 24); if (!D.own) { D.ticker = M.tickerOf(D.name); const k = q('#mnTick'); if (k) k.value = D.ticker; } face(); prep(); keyWord(); }
    else if (t.id === 'mnTick') { const v = (t.value.match(/[\p{L}\p{N}]+/gu) || []).join('').toLocaleUpperCase(); D.ticker = [...v].slice(0, 8).join(''); D.own = D.ticker !== ''; if (t.value !== D.ticker) t.value = D.ticker; if (!D.own) { D.ticker = M.tickerOf(D.name); } face(); prep(); keyWord(); }
    else if (t.id === 'mnAmt') { const v = parseFloat(String(t.value).replace(',', '.')); D.target = v > 0 ? v : 0; } };
  const onChange = (e) => { const t = e.target, D = M.draft; if (t.id !== 'mnFile') return; const file = t.files && t.files[0]; if (!file || !/^image\//.test(file.type) || file.size > 6e6) { if (file) toast(T('mnPicBad')); return; }
    if (D.url) { try { URL.revokeObjectURL(D.url); } catch (x) {} } D.blob = file; D.url = URL.createObjectURL(file); face(); const l = q('.mnPic'); if (l) { l.classList.add('set'); l.lastChild.textContent = T('mnPicSet'); } haptic('light'); prep(); keyWord(); };
  if (typeof BUS !== 'undefined') BUS.on('minted', () => { if (M.on) keyWord(); });

  // ── the strike ────────────────────────────────────────────────────────────────────────────────
  const say = (word) => { const k = q('#mnStrike'); if (k) k.lastChild.textContent = word; };
  const down = () => { const k = q('#mnStrike'); if (!k || k.disabled || S.phase !== 'idle' || M.step !== 'name') return false; S = { phase: 'wind', t0: clock(), inside: true, notes: 0 }; root.dataset.pal = 'strain'; root.dataset.phase = 'wind'; haptic('light'); if (typeof VOICE !== 'undefined') VOICE.wake(); return true; };
  const up = (ok) => { if (S.phase !== 'wind' && S.phase !== 'top') return; const now = clock(), held = now - S.t0, k = q('#mnStrike'); if (k) k.classList.remove('off');
    if (!ok || !S.inside || held < T_MIN) { M.last = !ok || !S.inside ? 'off' : 'short'; S = { phase: 'back', t1: now, y1: S.y, short: M.last === 'short' }; root.dataset.pal = 'idle'; root.dataset.phase = 'idle'; if (M.last === 'short') { haptic('tick'); say(T('mnHoldMe')); } return; }
    M.last = 'strike'; S = { phase: 'rise', t0: S.t0, t1: now, y1: S.y, riseMs: Math.max(1, Math.round((1 - clamp(held / T_WIND, 0, 1)) * 90)), held }; if (k) k.disabled = true; root.dataset.pal = 'up'; };      /* (your animal, which braced as the die was wound, comes up on its toes with it for the held tenth) */
  const bindKey = () => { const k = q('#mnStrike'); if (!k) return;
    k.onpointerdown = (e) => { if (e.button) return; if (!down()) return; e.preventDefault(); S.id = e.pointerId; try { k.setPointerCapture(e.pointerId); } catch (x) {} };
    k.onpointermove = (e) => { if (S.phase !== 'wind' && S.phase !== 'top') return; const r = k.getBoundingClientRect(), m = 13; S.inside = e.clientX >= r.left - m && e.clientX <= r.right + m && e.clientY >= r.top - m && e.clientY <= r.bottom + m; k.classList.toggle('off', !S.inside); };
    k.onpointerup = () => up(true); k.onpointercancel = () => up(false); k.oncontextmenu = (e) => e.preventDefault();
    k.onkeydown = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); down(); } }; k.onkeyup = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); up(true); } }; k.onblur = () => up(false); };
  const spring = (k) => 1 - Math.exp(-6.2 * k) * Math.cos(9.4 * k) * (1 - k);      // up its screw and a little past, then home
  const ring = () => { const r = q('.mnRing'); r.animate([{ transform: 'translate(-50%, -50%) scale(.32)', opacity: 0.95 }, { transform: 'translate(-50%, -50%) scale(2.1)', opacity: 0 }], { duration: T_RING * SLOW, easing: 'cubic-bezier(.2, .8, .2, 1)' }); };
  /* THE SPARKS LEAVE FROM WHERE IRON MEETS GOLD: the rim of the die's foot, to both sides and up, and fall. (The first ones left from the middle of the anvil, which is behind
     the die's front: in the film they burst out of the medallion on its face.) Each begins on the front half of the rim, a = how far round it from the front, and flies outward
     from there along the anvil's plane as the lens sees it (0.42 as deep as wide), lifted */
  const sparks = () => { const box = q('.mnSparks'), n = calm() ? 5 : 13, half = Math.ceil(n / 2); box.textContent = ''; for (let i = 0; i < n; i++) { const s = document.createElement('i'), side = i % 2 ? 1 : -1, a = side * (0.44 + ((Math.floor(i / 2) + Math.random()) / half) * 1.4), r = Dpx * (0.5 + Math.random() * 0.62),
      x0 = Math.sin(a) * Dpx * 0.53, y0 = Math.cos(a) * Dpx * 0.22, dx = Math.sin(a) * r, dy = (Math.cos(a) * 0.42 - (0.22 + Math.random() * 0.56)) * r, deg = (Math.atan2(dy, dx) * 180) / Math.PI; box.appendChild(s);
      s.animate([{ transform: `translate(${x0}px, ${y0}px) rotate(${deg}deg) scaleX(.4)`, opacity: 1 }, { transform: `translate(${x0 + dx * 0.72}px, ${y0 + dy * 0.86}px) rotate(${deg}deg) scaleX(1.5)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x0 + dx}px, ${y0 + dy + Dpx * 0.2}px) rotate(${deg + 24 * side}deg) scaleX(.5)`, opacity: 0 }], { duration: (382 + Math.random() * 236) * SLOW, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'forwards' }); } setTimeout(() => { box.textContent = ''; }, 700 * SLOW); };
  /* THE GOLD IS NO LONGER BLANK. On the frame the die lands the blank is gone under it and the coin itself lies in its place, flat, as the blank lay (as wide, 0.42 as deep) and
     UNDER the die, which hides all of it for as long as it is down. The die springs off and the coin is thrown up after it, standing up as it rises, turning twice, to just under
     the plate, and comes down on its edge, where its own hand takes over (a bounce, a wobble, heads up). (In the first film the coin was drawn in front of the die from the frame
     the die began to lift: a small coin on the die's face, for one frame) */
  const stand = (thrown) => { const c = q('.mnCoin'), f = facts(), b = q('.mnBlank'); if (b) b.style.opacity = '0';
    if (!(coinOn() && COIN.mount(c, f, Dpx))) c.innerHTML = `<i class="mnFlat">${M.draft.url ? `<img src="${M.draft.url}" alt="">` : `<b>${esc(letter())}</b>`}</i>`;
    c.classList.add('on'); c.style.zIndex = thrown ? '2' : ''; if (!thrown) return; if (coinOn()) { COIN.flip(2, 1); COIN.state.spark = 0; }
    const d = Dpx, lie = `translateY(${0.485 * d}px) scale(1, .42)`, n = T_SQUASH + T_AIR; tossing = c.animate([{ transform: lie }, { transform: lie, offset: T_SQUASH / n, easing: 'cubic-bezier(.2, .7, .4, 1)' }, { transform: `translateY(${-0.52 * d}px) scale(1.07, 1.07)`, offset: (T_SQUASH + T_AIR * 0.5) / n, easing: 'cubic-bezier(.6, 0, .8, .4)' }, { transform: 'translateY(0) scale(1, 1)' }], { duration: n * SLOW });
    tossing.onfinish = () => { tossing = null; if (!M.on) return; if (coinOn()) { COIN.state.vy = Math.max(COIN.state.vy, 1.7); COIN.state.vp += 0.9; } if (typeof VOICE !== 'undefined' && VOICE.coin) VOICE.coin(0.7); haptic('light'); }; };
  const impact = (now) => { const D = M.draft; D.struck = true; root.dataset.phase = 'struck'; haptic('heavy'); if (typeof VOICE !== 'undefined' && VOICE.strike) VOICE.strike();
    M.shook = !calm(); if (M.shook) q('.mnStage').animate([{ translate: '0 0' }, { translate: '-4px 2px' }, { translate: '3px -3px' }, { translate: '-2px 2px' }, { translate: '1px -1px' }, { translate: '0 0' }], { duration: T_SHAKE * SLOW, easing: 'linear' });
    ring(); sparks(); stand(true); root.dataset.pal = 'hit'; const p = q('.mnPal');      /* the blow comes up through the floor: your animal is flattened a little by it, is thrown an eighth of a coin into the air, and lands */
    if (p && !calm()) p.animate([{ transform: 'translateY(0) scale(1.09, .86)', easing: 'cubic-bezier(.2, .7, .4, 1)' }, { transform: `translateY(${-0.13 * Dpx}px) scale(.95, 1.07)`, offset: 0.38, easing: 'cubic-bezier(.6, 0, .8, .4)' }, { transform: 'translateY(0) scale(1.06, .92)', offset: 0.76, easing: 'ease-out' }, { transform: 'translateY(0) scale(1, 1)' }], { duration: 382 * SLOW });
    setTimeout(() => { if (!M.on || !M.draft.struck) return; root.dataset.pal = 'joy'; nameLine(true); haptic('light'); }, 618 * SLOW);
    setTimeout(() => { if (!M.draft.struck) return; M.step = 'raise'; if (M.on) { form(); M.floor().then(() => { if (M.on && M.step === 'raise') { if (!M.draft.target) { const t = targets(); M.draft.target = t[0] || 0; } form(); } }); } }, 1618 * SLOW); };
  const frame = () => { if (!M.on) return; requestAnimationFrame(frame); const now = clock(), d = S, die = q('.mnDie'), key = q('#mnStrike'); let y = Y.idle, sx = 1, sy = 1, fill = 0, rot = 0;
    if (d.phase === 'wind') { const k = clamp((now - d.t0) / T_WIND, 0, 1); y = lerp(Y.idle, Y.top, 1 - Math.pow(1 - k, 3)); fill = k; const n = Math.min(3, Math.floor(k * 3) + 1); if (n > d.notes) { d.notes = n; if (typeof VOICE !== 'undefined' && VOICE.wind) VOICE.wind(n - 1); if (n > 1) haptic('tick'); } if (k >= 1) { d.phase = 'top'; say(T('mnLetGo')); root.dataset.phase = 'top'; } }
    else if (d.phase === 'top') { y = Y.top; fill = 1; }
    else if (d.phase === 'rise') { const k = clamp((now - d.t1) / d.riseMs, 0, 1); y = lerp(d.y1, Y.top, k); fill = 1; if (k >= 1) { d.phase = 'held'; d.t2 = now; } }
    else if (d.phase === 'held') { y = Y.top; fill = 1; if (now - d.t2 >= T_HELD - 4) { d.phase = 'down'; d.t3 = now; d.frames = 0; } }      /* (4 ms of grace on each: a screen's frames come a hair under a sixtieth of a second apart, and without it the held frame was 117 ms and the way down four frames, measured) */
    if (d.phase === 'down' && now > d.t3) { const k = clamp((now - d.t3) / (T_DOWN - 4), 0, 1); d.frames++; y = lerp(Y.top, Y.hit, k * k); sy = 1 + k * (1 - k) * 0.4; sx = 1 - k * (1 - k) * 0.12; fill = 1 - k; if (k >= 1) { d.phase = 'hit'; d.t4 = now; M.timings = { held: Math.round(d.held), top: Math.round(d.t3 - d.t2), down: Math.round(d.t4 - d.t3), frames: d.frames, letGoToStrike: Math.round(d.t4 - d.t1) }; impact(now); } }
    if (d.phase === 'hit') { y = Y.hit; sy = 1 - 1 / 12; sx = 1 + 1 / 30; if (now - d.t4 >= T_SQUASH) { d.phase = 'up'; d.t5 = now; } }
    else if (d.phase === 'up') { const k = clamp((now - d.t5) / T_UP, 0, 1); y = lerp(Y.hit, Y.park, spring(k)); if (!d.out && y < -0.45) { d.out = true; const c = q('.mnCoin'); if (c) c.style.zIndex = ''; } if (k >= 1) d.phase = 'parked'; }      /* (the die is clear of the coin: from here the coin is in front of everything) */
    else if (d.phase === 'parked') y = Y.park;
    else if (d.phase === 'back') { const k = clamp((now - d.t1) / T_UP, 0, 1); y = lerp(d.y1, Y.idle, 1 - Math.pow(1 - k, 3)); if (d.short && !calm()) rot = Math.sin(k * Math.PI * 3) * 2.6 * (1 - k); if (k >= 1) { S = { phase: 'idle' }; keyWord(); } }
    d.y = y; if (die) { die.style.transform = `translate3d(0, ${(y * Dpx).toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`; const th = die.querySelector('#mnThread'); if (th) th.setAttribute('patternTransform', `translate(0 ${(((y - Y.idle) * 260) % 7).toFixed(2)})`); }
    if (key) key.style.setProperty('--fill', fill.toFixed(3)); };

  // ── raising it ────────────────────────────────────────────────────────────────────────────────
  const pick = (e) => { const b = e.target.closest('.mnChips button'), D = M.draft; if (!b || M.step !== 'raise') return false; const k = b.parentNode.dataset.k; haptic('tick');
    if (b.dataset.pen) { D.custom = true; form(); const i = q('#mnAmt'); if (i) { i.focus(); i.select(); } return true; } D[k] = +b.dataset.v; { const bs = [...b.parentNode.querySelectorAll('button')]; for (const o of bs) o.setAttribute('aria-pressed', o === b); b.parentNode.style.setProperty('--i', bs.indexOf(b)); delete b.parentNode.dataset.none; } M.err = ''; const er = q('.mnErr'); if (er) er.remove(); return true; };
  const raise = async () => { const L = launcher(), D = M.draft; if (M.step !== 'raise') return; if (!L) { haptic('tick'); return toast(T('mnNotOpen')); } await M.floor(); const t = targets();
    if (!t.length) { M.err = T('mnNoFloor'); haptic('heavy'); return form(); }      /* (the smallest raise could not be read: nothing is asked of a wallet on a guess. It went on with a target of nothing, and the chain refused it: found in rehearsal, 26 Nov 2026, with the node behind the office failing. The press asks again) */
    if (!(D.target > 0)) D.target = t[0] || 0; if (t.length && D.target < t[0] - 1e-9) { M.err = T('mnLow', { min: amount(t[0]) }); haptic('heavy'); return form(); }
    M.step = 'going'; M.err = ''; M.log = []; form(); haptic('medium'); root.dataset.pal = 'idle';
    const said = (step) => { M.log.push(step); if (!M.on || M.step !== 'going') return; const w = q('#mnStepW'), at = STEPS.indexOf(step); if (w && at >= 0) { w.textContent = T('mnS_' + step); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); pips(at); } haptic('tick'); if (coinOn() && at > 0) { COIN.flip(1, 1); } };      /* (a step this block has no word for is written down and not said: T() of an unknown key would letter the key itself) */
    /* (the most one wallet may put into the round: a share of the target, the launcher's own rule. Zac, 26 Nov 2026: "do we allow a MAX amt of bnb per user per launch?".
       No cap unless the player says: a round with one is a round nobody can fill alone, which is the point of it and has to be chosen) */
    M.sent = { target: D.target, saleSecs: D.sale, roostSecs: D.roost, walletCap: D.cap > 0 ? Math.round(D.target * D.cap * 1e9) / 1e9 : 0 };
    try { const r = await L.raise({ name: D.name.trim(), ticker: D.ticker, picture: D.blob, ...M.sent }, said);
      /* it is on the chain: the coin leaves the anvil for the sea, the mint shuts behind it, and the lead flies the lens to where it will rise */
      const c = q('.mnCoin'); haptic('pop'); if (typeof VOICE !== 'undefined' && VOICE.fanfare) VOICE.fanfare(); root.dataset.pal = 'joy'; if (M.on) pips(STEPS.length);
      if (c && M.on) c.animate([{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: `translateY(${0.2 * Dpx}px) scale(.94)`, opacity: 1, offset: 0.24, easing: 'cubic-bezier(.5, 0, .9, .4)' }, { transform: `translateY(${-(window.innerHeight * 0.9)}px) scale(.42)`, opacity: 1 }], { duration: 618, fill: 'forwards' });
      /* (the mint stays up over the sea until the new island has been set down under it, then shuts on the empty water and gives the word: the coin leaves, the glass clears, the island comes up.
         It shut at once, and the island you had been on stood there for a second and a half before the cut: seen in the film of it, 27 Nov 2026. Five seconds at most) */
      setTimeout(async () => { if (L.land) { try { await Promise.race([L.land(r && r.launcher), new Promise((res) => setTimeout(res, 5000))]); } catch (e) {} } M.close(); M.reset(); if (typeof WORLD !== 'undefined' && WORLD.born) WORLD.born.held = false; if (!L.land) toast(T('mnMock'), 'gold'); }, 600);
    } catch (e) { M.step = 'raise'; M.err = (e && e.message) || T('mnFailed'); if (M.on) form(); haptic('heavy'); } };

  // ── open, and shut ────────────────────────────────────────────────────────────────────────────
  const paint = () => { const D = M.draft; size(); q('.mnPal').innerHTML = pal(); face(); const b = q('.mnBlank'), c = q('.mnCoin'); c.classList.remove('on', 'lit'); c.style.zIndex = ''; c.textContent = ''; if (b) b.style.opacity = '';
    S = { phase: D.struck ? 'parked' : 'idle' }; M.step = D.struck ? 'raise' : 'name'; root.dataset.phase = D.struck ? 'struck' : 'idle'; root.dataset.pal = D.struck ? 'joy' : 'idle'; nameLine(D.struck); form(); if (D.struck) stand(false); };
  M.open = () => { if (M.on || !app) return; build(); M.on = true; M.err = ''; FLOOR = null; app.dataset.mint = '1'; root.hidden = false; paint(); void root.offsetWidth; root.classList.add('on'); haptic('light');
    try { if (!mine()) history.pushState({ mint: 1 }, ''); pushed = true; } catch (e) { pushed = false; }
    if (M.draft.struck) M.floor().then(() => { if (M.on && M.step === 'raise') { if (!M.draft.target) M.draft.target = targets()[0] || 0; form(); } }); else prep();
    requestAnimationFrame(frame); if (window.innerWidth >= 900 && !M.draft.struck) setTimeout(() => { const i = q('#mnName'); if (i && M.on) i.focus({ preventScroll: true }); }, 400); };
  M.close = () => { if (!M.on) return; M.on = false; delete app.dataset.mint; root.classList.remove('on'); if (tossing) { try { tossing.cancel(); } catch (e) {} tossing = null; } const a = document.activeElement; if (a && root.contains(a)) a.blur();
    setTimeout(() => { if (!M.on) { root.hidden = true; root.style.height = ''; root.style.top = ''; const c = q('.mnCoin'); if (c) c.textContent = ''; } }, 320); if (pushed) { pushed = false; if (mine()) { backing++; try { history.back(); } catch (e) { backing--; } } } };
  /* THE BROWSER'S BACK SHUTS THE MINT, AND THE MINT NEVER LEAVES THE PAGE. Opening takes one step in the browser's history, so Back shuts it; shutting it any other way takes that
     step back. Only ever its own step: it goes back only while the step the browser stands on is the mint's (the check shut it and opened it again inside a frame, the first
     going-back landed after the second opening, and the next one walked out of the page altogether), and its own going-back shuts nothing */
  const mine = () => { try { return !!(history.state && history.state.mint); } catch (e) { return false; } };
  M.reset = () => { const D = M.draft; if (D && D.url) { try { URL.revokeObjectURL(D.url); } catch (e) {} } M.draft = fresh(); M.err = ''; M.last = ''; if (M.on) paint(); };
  Object.defineProperty(M, 'phase', { get: () => S.phase });
  window.addEventListener('popstate', () => { if (backing > 0) { backing--; return; } if (M.on && pushed && !mine()) { pushed = false; M.close(); } });
  /* every key belongs to the mint while it is open: a space would pump BUY on the pier behind it, an arrow would fly to the next island */
  window.addEventListener('keydown', (e) => { if (!M.on || (root && root.contains(e.target))) return; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); M.close(); } }, true);
  /* (THE MINT'S KEYS ARE MARKED data-mnk, AND NOTHING ELSE IS. (Not data-mint either: that is the mark the app itself wears while the mint is open, so for the twenty minutes the keys were called that, every press inside the open mint found the app as its key and was stopped: the chips and RAISE IT did nothing. The mint's own check said so in the same minute; it was run and not waited for.) They were marked data-mk, which is the creator's own mark for its keys (43-maker.js: keep, dice, undo, name,
     x), and this listener stands before every other on the page and stops what it takes: from the hour the mint went into the page nobody could press PLAY AS, the die or
     undo in the creator, so nobody new could get in at all. Zac, 26 Nov 2026, three hours later: "i cant click the play as rabit button to start the game". test/creator.mjs
     presses that key now; no check did. The law this broke is written at the foot of 00-head.html: grep a name before you use it) */
  document.addEventListener('click', (e) => { const t = e.target.closest && e.target.closest('[data-mnk]'); if (!t) { if (M.on && pick(e)) e.stopPropagation(); else if (M.on && e.target.closest && e.target.closest('#mnRaise')) raise(); return; }
    e.stopPropagation(); const k = t.dataset.mnk; if (k === 'open') { e.preventDefault(); return M.open(); } if (k === 'close') { haptic('tick'); return M.close(); } if (k === 'again') { haptic('tick'); M.reset(); return prep(); } }, true);
  document.addEventListener('keydown', (e) => { const t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t && t.id === 'mintKey') { e.preventDefault(); M.open(); } });
  /* A PHONE'S KEYBOARD MUST NOT HIDE THE FIELD BEING TYPED IN: the glass is the size of what is left above the keyboard, and the stage is drawn up until the field stands clear of it */
  const lift = () => { if (!M.on || !root) return; const vv = window.visualViewport, a = document.activeElement, st = q('.mnStage'); if (!vv || !st) return; const typing = !!(a && root.contains(a) && a.matches('input:not([type=file])')) && vv.height < window.innerHeight - 80;
    if (!typing) { st.style.translate = ''; return; } st.style.translate = ''; const r = a.getBoundingClientRect(), over = r.bottom + 14 - (vv.offsetTop + vv.height); st.style.translate = over > 0 ? `0 ${-Math.round(over)}px` : ''; };
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', lift); window.visualViewport.addEventListener('scroll', lift); } document.addEventListener('focusin', () => setTimeout(lift, 60)); document.addEventListener('focusout', () => setTimeout(lift, 60));
  window.addEventListener('resize', () => { if (M.on && root && S.phase !== 'wind' && S.phase !== 'top') { size(); if (M.draft.struck && coinOn()) COIN.mount(q('.mnCoin'), facts(), Dpx); } place(); });

  // ── the way in: on the Flap sea only, a blank coin with a plus at the head of the row of coins ─────────────────────────────
  /* (a wide window: it is the first thing in the row itself, 40-shell.js paintRail. A phone: the row is the dial, whose picked coin stands at its start and whose every key the
     dial's own hand counts and snaps to, so the blank stands at the row's far end, over it, where a thumb finds the last thing in a list: an i of this block's, placed on the
     dial's own line each time the dial is drawn, and gone whenever the dial is) */
  const place = () => { if (!FLAP) return; const cap = document.getElementById('cap'), dial = document.getElementById('dial'); if (!cap || !dial) return; let k = document.getElementById('mintKey');
    if (!k) { k = document.createElement('span'); k.id = 'mintKey'; k.className = 'mintKey'; k.setAttribute('role', 'button'); k.tabIndex = 0; k.dataset.mnk = 'open'; k.setAttribute('aria-label', T('mnNew')); k.innerHTML = blankKey(30) + `<b>${T('mnNewWord')}</b>`; cap.appendChild(k); app.dataset.mintkey = '1'; }      /* (data-mintkey: the dial ends 60 px sooner, so its own fade is done before this key begins. Without it the key stood on the third coin of the row, "new" on its name) */
    if (dial.hidden) return; const top = Math.round(dial.offsetTop + (dial.classList.contains('bare') ? 0 : 11)); if (k._top !== top) { k._top = top; k.style.top = top + 'px'; } };      // (11: the dial's own headroom over its coins, so the blank's top is level with theirs)
  if (FLAP && typeof BUS !== 'undefined') { BUS.on('ready', () => { place(); setInterval(place, 618); }); BUS.on('arrive', () => setTimeout(place, 60)); }
  if (typeof BUS !== 'undefined' && flagIn('mint')) BUS.on('ready', () => setTimeout(() => M.open(), 618));
  if (typeof BUS !== 'undefined') BUS.on('ready', () => setTimeout(() => { if (window.__fuwari) window.__fuwari.MINT = M; }, 0));      // the test door is hung just after the page says it is ready (90-boot.js): the mint goes on it then
  return M;
})();
