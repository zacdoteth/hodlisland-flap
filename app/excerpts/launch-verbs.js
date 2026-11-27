// EXCERPT of the app's src/30-verbs.js (lines 164 to 256 at commit 9d0c406): the buy-in, the wait on the planks, the lift-off at the launch, the height while a
// share unlocks, the claim, and after it: what the wallet holds as a height, the buy from the pool and the sale back to it. The rest of that file is the game's own
// verbs and stays in the private engine, so this does not run alone.

  /* THE BUY-IN IS A BUY (26 Nov 2026, the BNB Bangkok hackathon; Zac, of the sheet a raising island's BUY first opened: "should the buy in look more like our normal buy on the
     bottom right with the calculator and show your character pumping the balloon?!"). Yes: buying in to a round is the same verb, so it is the same key, the same desk and the
     same pump, and only two things are different because they are true. What is spent is test BNB from the player's own wallet, so the desk counts in tBNB and the wallet is
     asked once, for the one transaction (LAUNCH.buyIn, 48-launch.js); and a round has no price yet, so nothing can lift: the balloon comes to him filled and he stands on the
     planks with it tied, "moored", until the round launches. The wait for the wallet and for the chain is not a spinner: he keeps pumping, a stroke a breath, for as long as
     it takes, and the BUY key says where the transaction is. A wallet that says no lets the air out, as CANCEL does. What this device has put in is kept by launcher in the
     store (raises), so he is found with his balloon when the island is come back to; it is the device's memory and no more, and the chain is the truth of it.
     share: the buyers of a round share 61.8% of the supply between them, by what each put in. ?buyin=sheet is the sheet, ?buyin=pad the launch page */
  V.moorOf = (b) => { const f = b && b.facts, p = f && f.pre, r = p && p.launcher && STORE.s.raises ? STORE.s.raises[String(p.launcher).toLowerCase()] : null; return r && r.t > 0 ? { t: r.t, part: r.t / Math.max(p.target || 0, 1e-9) } : null; };
  /* AFTER THE LAUNCH (26 Nov 2026, the BNB Bangkok hackathon). The house's launcher holds the buyers' coins, 61.8% of the supply, and unlocks them evenly: 38.2% of a share
     at the launch, all of it at "dawn". A claim can be made once, at any time: early, it takes only what has unlocked and leaves the rest to those who wait. The pool opens
     with the other 38.2% of the supply against the whole raise, so a share is worth 1.618 of what was paid for it when all of it is out, and 0.618 at the launch. Height is
     price ÷ average buy, and that is all this is: at the launch whoever bought in leaves the planks and hangs at 0.618×, UNDER the line, in a mask and snorkel like anyone
     at a loss; and with nothing but time passing they rise, through the line when 61.8% has unlocked, to 1.618× at dawn. Nothing is nudged: the height is 1.618 × the
     unlocked part × how the price has moved since the pool opened, read every frame from the launcher's own two clocks (so it is a climb and never a step). The
     launcher's own row for that wallet, when the office has read it, is marked as you (14-harbour.js), so the hero stands in its place. The balloon fills as the share unlocks. While they wait, BUY is CLAIM (the sheet,
     41-sheets.js): what a claim would hand them now, what waiting hands them, one gold key, one transaction from their own wallet. Claimed, the balloon is let go as in any
     sale: a parachute and confetti over the line, a swim and a wring under it. That is the launcher's whole lesson told with no words: paper hands get wet. */
  V.roostOf = (b) => { const f = b && b.facts, o = f && !f.pre && f.ours, r = o && o.launcher && STORE.s.raises ? STORE.s.raises[String(o.launcher).toLowerCase()] : null; return r && r.t > 0 && !r.flown ? { t: r.t, part: r.t / Math.max(o.target || 0, 1e-9), launcher: String(o.launcher).toLowerCase(), who: r.who || '' } : null; };
  V.roostM = (b) => { const o = b && b.facts && b.facts.ours; if (!o) return null; const now = Date.now(), px = b.price || b.facts.price || 0; if (!V._ru || V._ru.id !== b.id) V._ru = { id: b.id, u: o.unlocked, at: now, p0: 0 }; else if (V._ru.u !== o.unlocked) { V._ru.u = o.unlocked; V._ru.at = now; }
    const span = Math.max(1000, o.dawnAt - o.launchedAt), u = Math.min(1, V._ru.u + (V._ru.u < 1 ? (0.618 * (now - V._ru.at)) / span : 0));
    return { m: PHI * u * (o.open > 0 && px > 0 ? px / o.open : 1), u }; };      /* (o.open: the price the pool opened at, said by the office with the launch. It was first worked back from the launcher's own row for the wallet and the feed's last reading of the unlock, two readings seconds apart, and stood 4% high in rehearsal) */
  const roostRad = (part, u) => radiusIn(part) * (0.72 + 0.28 * u);
  /* WHAT YOUR WALLET HOLDS IS YOU (27 Nov 2026). Two faults found on the first real launch were one: after a launch the app knew a wallet
     only while the launcher held its coins. A claim is not a sale: the coins have moved from the launcher to the wallet, and whoever holds a coin hangs at price ÷ average
     buy. So claimed, they stay where they are, at the same height to the hair (1.618 × what had unlocked × how the price has moved is the very same figure), with the
     island's little show in the sky; and BUY on a launched coin of ours is a real buy from the pool with the same wallet (LAUNCH.swap, 48-launch.js), at the same desk in
     tBNB, which adds to what they hold and to what they paid. kept: what this device knows the wallet holds here and paid for it, in coins and in BNB: the round's part
     that was claimed, and every buy from the pool made here. It is the device's memory, as the round's is; the wallet's own row in the crowd is marked as you
     (14-harbour.js) so nobody is drawn twice. ?claimed=down is the parachute a claim had; ?swap=0 is the play-money desk on a launched coin */
  V.tokenOf = (b) => { const o = b && b.facts && b.facts.ours, m = /^flap_(0x[0-9a-f]{40})$/i.exec(String((b && b.id) || '')); return (o && o.token) || (m ? m[1] : null); };
  V.poolOf = (b) => { const f = b && b.facts, o = f && !f.pre && f.ours; return o && o.launcher && typeof LAUNCH !== 'undefined' && LAUNCH.swap && String(flagVal('swap', '')) !== '0' && V.tokenOf(b) ? o : null; };
  V.keptOf = (b) => { const f = b && b.facts, o = f && !f.pre && f.ours; if (!o || !o.launcher) return null; const r = STORE.s.raises ? STORE.s.raises[String(o.launcher).toLowerCase()] : null, sw = STORE.s.swaps ? STORE.s.swaps[b.id] : null; let tokens = 0, cost = 0;
    if (r && r.t > 0 && r.flown && !r.spent) { const span = Math.max(1000, o.dawnAt - o.launchedAt), u = clamp(0.382 + (0.618 * ((r.flownAt || o.dawnAt) - o.launchedAt)) / span, 0.382, 1); tokens += (r.t / Math.max(o.target || 0, 1e-9)) * 618000 * u; cost += r.t; }      /* (the round's part: what was put in, and the part of the share that had unlocked when the claim was made) */
    if (sw && sw.tokens > 0 && sw.bnb > 0) { tokens += sw.tokens; cost += sw.bnb; }
    if (!(tokens > 0) || !(cost > 0)) return null; { const sold = (sw && sw.sold) || 0, left = tokens - sold; if (!(left > tokens * 1e-6) || !(left > 0.5)) return null; cost *= left / tokens; tokens = left; }      /* (what was sold back to the pool is gone, and what is left cost what it cost: the average buy does not move with a sale) */
    const px = b.price || f.price || 0, sp = V._spot && V._spot.id === b.id && Date.now() - V._spot.at < 45000 ? V._spot : null, rel = sp ? sp.rel : o.open > 0 && px > 0 ? px / o.open : 1;      /* (sp: for three quarters of a minute after a buy made here, the price is the pool's own, asked through the wallet as the buy went in. The office keeps its reading of a pool for some seconds, and whoever has just bought should rise as the chain says, at once) */
    return { tokens, cost, m: (tokens * rel * ((o.target || 0) / 382000)) / cost, part: tokens / 618000 }; };      /* (the pool opened with 382,000 coins against the whole raise, so a coin was worth target ÷ 382,000 BNB then, and is worth that times how the price has moved) */
  V.swapOut = async (tokens, all) => { const b = cur(), o = V.poolOf(b); if (V.phase !== 'idle' || V.busy || !o || !V.kept || !LAUNCH.sell) return false; const token = V.tokenOf(b), m0 = H.m, u0 = H.u; let got;
    V.busy = true; V.phase = 'signing'; V.amount = 0; V.selling = tokens; V.step = 'wallet'; say('phase', V.phase);
    try { got = await LAUNCH.sell(token, tokens, all, (st) => { V.step = st; say('step', st); }); }
    catch (x) { V.busy = false; V.step = ''; V.selling = 0; say('refused', { wallet: (x && x.message) || '' }); if (V.phase === 'signing') { V.phase = 'idle'; say('phase', V.phase); } return false; }
    { const allS = STORE.s.swaps || {}, was = allS[b.id] || { bnb: 0, tokens: 0 }; STORE.set('swaps', { ...allS, [b.id]: { ...was, sold: (was.sold || 0) + got.tokens, back: Math.round(((was.back || 0) + got.bnb) * 1e9) / 1e9, at: Date.now(), who: got.from } }); STORE.set('me', got.from); }
    try { const q = await LAUNCH.outFor(token, 0.000001), n = q ? Number(q) / 1e18 : 0; if (n > 0 && o.target > 0) V._spot = { id: b.id, rel: (0.000001 * 0.9975) / n / (o.target / 382000), at: Date.now() }; } catch (x) {}
    V.busy = false; V.step = ''; V.selling = 0; const kp = all ? null : V.keptOf(b);
    if (!kp) { const key = String(o.launcher).toLowerCase(), rs = STORE.s.raises || {}, sw = { ...(STORE.s.swaps || {}) }; delete sw[b.id]; STORE.set('swaps', sw); if (rs[key] && rs[key].flown) STORE.set('raises', { ...rs, [key]: { ...rs[key], spent: true } }); }      /* (all of it sold: the device's sum for this coin is closed, so that a later buy begins a new average) */
    if (cur() !== b) { say('swappedOut', { id: b.id, tokens: got.tokens, bnb: got.bnb, all: !kp }); return true; }
    b.dirty = true; say('swappedOut', { id: b.id, tokens: got.tokens, bnb: got.bnb, all: !kp }); haptic('medium');
    if (!kp) { V.kept = H.kept = false; V.lastPop = null; V.ceremony({ m: m0 }, u0); return true; }      /* (nothing left: the balloon is let go, as in any sale) */
    V.phase = 'idle'; H.radT = radiusIn(kp.part); H.pulse = 1; say('phase', V.phase); return true; };
  V.swapIn = async (tbnb) => { const b = cur(), o = V.poolOf(b); if (V.phase !== 'typing' || V.busy || !o) return false; const token = V.tokenOf(b); let got;
    V.busy = true; V.phase = 'signing'; V.amount = tbnb; V.step = 'wallet'; H.pose.pedal = 0; say('phase', V.phase);
    try { got = await LAUNCH.swap(token, tbnb, (st) => { V.step = st; say('step', st); }); }
    catch (x) { V.busy = false; V.step = ''; say('refused', { wallet: (x && x.message) || '' }); if (cur() === b && V.phase === 'signing') V.cancel('refused'); return false; }
    { const all = STORE.s.swaps || {}, was = all[b.id] || { bnb: 0, tokens: 0 }; STORE.set('swaps', { ...all, [b.id]: { bnb: Math.round((was.bnb + tbnb) * 1e9) / 1e9, tokens: was.tokens + got.tokens, at: Date.now(), who: got.from } }); STORE.set('me', got.from); }
    try { const q = await LAUNCH.outFor(token, 0.000001), n = q ? Number(q) / 1e18 : 0; if (n > 0 && o.target > 0) V._spot = { id: b.id, rel: (0.000001 * 0.9975) / n / (o.target / 382000), at: Date.now() }; } catch (x) {}      /* (the pool's price now: what a millionth of a BNB would buy, less the pool's quarter of a hundredth, against the price it opened at) */
    V.busy = false; V.step = '';
    if (cur() !== b) { say('swapped', { id: b.id, tbnb, tokens: got.tokens }); return true; }
    const first = !V.kept && !H.holding, kp = V.keptOf(b); V.phase = 'idle'; V.amount = 0; V.shown = 0; V.kick = 0; H.poseT = {}; H.swell = 0; H.pose.pedal = 0; V.kept = H.kept = true; if (kp) H.radT = radiusIn(kp.part); H.pulse = 1; b.dirty = true;
    const glints = () => { if (cur() !== b || !H.balOn) return; const hu = b.facts.hue || [42, 30]; H.balloonAt(tmp); tmp.y -= H.rad * 0.9; SPARKS.ring(tmp, ['#' + hsl(hu[0], 0.9, 0.62).getHexString(), '#' + hsl(hu[1], 0.85, 0.66).getHexString(), '#fff3b0'], 18); SPARKS.star(H.balloonAt(tmp)); H.cheer(1.5); };
    if (first) { H.state = 'moored'; H.onPier = true; H.balOn = true;      /* (a first buy: the balloon leaves the nozzle for his hand, as in a round, and then it lifts him, as a launch does) */
      setTimeout(() => { if (cur() !== b || !V.kept || H.state !== 'moored' || V.phase !== 'idle') return; const k2 = V.keptOf(b); if (k2) { H.m = k2.m; H.u = Math.log10(Math.max(k2.m, 1e-9)); } H.onPier = false; H.state = 'aloft'; H.vy = H.lift = 6.5; H.stop = 0.16; H.pulse = 1; H.poseT = { squash: 1 }; setTimeout(() => { if (H.poseT && H.poseT.squash) H.poseT = { strain: 0.9 }; }, 160); setTimeout(() => { if (H.poseT && H.poseT.strain) H.poseT = {}; }, 520); glints(); }, 640); }
    else setTimeout(glints, 320);
    say('phase', V.phase); say('swapped', { id: b.id, tbnb, tokens: got.tokens }); haptic('medium'); return true; };
  V.liftOff = (b, ro) => { const rm = V.roostM(b) || { m: 0.618, u: 0.382 }; V.roost = H.roost = true; V._up = true; H.m = rm.m; H.u = Math.log10(Math.max(rm.m, 1e-9)); H.onPier = false; H.state = 'aloft'; H.vy = H.lift = 6.5; H.stop = 0.16; H.pulse = 1; H.radT = roostRad(ro.part, rm.u);
    H.poseT = { squash: 1 }; setTimeout(() => { if (H.poseT && H.poseT.squash) H.poseT = { strain: 0.9 }; }, 160); setTimeout(() => { if (H.poseT && H.poseT.strain) H.poseT = {}; }, 520);      /* (the crouch and the stretch of any lift-off) */
    { const hu = b.facts.hue || [42, 30]; H.balloonAt(tmp); tmp.y -= H.rad * 0.9; SPARKS.ring(tmp, ['#' + hsl(hu[0], 0.9, 0.62).getHexString(), '#' + hsl(hu[1], 0.85, 0.66).getHexString(), '#fff3b0'], 18); }
    say('roost', true); say('launchedIn', { id: b.id, m: rm.m }); haptic('medium'); };
  V.claim = async (step) => { const b = cur(), ro = b && V.roostOf(b); if (!ro || V.busy || V.phase !== 'idle' || typeof LAUNCH === 'undefined') return false; V.busy = true;
    try { await LAUNCH.claim(ro.launcher, step); } catch (x) { V.busy = false; throw x; }
    STORE.set('raises', { ...(STORE.s.raises || {}), [ro.launcher]: { ...(STORE.s.raises || {})[ro.launcher], flown: true, flownAt: Date.now(), flownM: H.m } }); V.busy = false;
    if (cur() !== b) return true; V.roost = H.roost = false; V.lastPop = null; say('roost', false);
    if (String(flagVal('claimed', '')) !== 'down' && V.keptOf(b)) { V.kept = H.kept = true; H.radT = radiusIn(V.keptOf(b).part); H.pulse = 1; H.cheer(2.2); SPARKS.star(H.balloonAt(tmp)); say('claimed', { id: b.id, m: H.m, kept: true }); b.dirty = true; haptic('medium'); return true; }      /* (claimed, they hold it: they stay where they hang. WHAT YOUR WALLET HOLDS IS YOU, above) */
    say('claimed', { id: b.id, m: H.m }); b.dirty = true; V.ceremony({ m: H.m }, H.u); return true; };
  /* A ROUND HAS ITS OWN SCALE (26 Nov 2026, Zac, an hour after the desk went up on his own raise: "whys the balloon sooo large lmaooo"). A balloon is its holder's share of the
     coin, on a scale made for coins that thousands hold, where 2% of the supply is a whale and fills the sky. In a round of 3 tBNB a buy-in of 0.1 IS 2% of the supply, so
     every buy-in was a whale's balloon, and under the desk's close lens it covered a third of the glass. In a round the balloon is your part of the ROUND, on a gentler
     curve: a hundredth of the round is a balloon like any small buy's (0.35), a third of it is a big one (0.59), and whoever fills a whole round alone holds the biggest (0.8),
     half the coin scale's biggest (1.6), so that even that one stands whole in the desk's lens. Still the law: a bigger part is a bigger balloon, always, and the same part
     is the same size for everyone */
  const radiusIn = (part) => clamp(0.3 + 0.5 * Math.sqrt(Math.max(part, 0)), 0.3, 0.8); V.radiusIn = radiusIn;
  V.buyIn = async (pre, tbnb, fill) => { const b = cur(); if (V.phase !== 'typing' || V.busy || !b || !pre || typeof LAUNCH === 'undefined') return false; const key = String(pre.launcher).toLowerCase(), was = V.moorOf(b);
    V.busy = true; V.phase = 'signing'; V.amount = tbnb; V.step = 'wallet'; H.pose.pedal = 0; say('phase', V.phase);
    try { await LAUNCH.buyIn(pre.launcher, tbnb, (st) => { V.step = st; say('step', st); }, fill); }
    catch (x) { V.busy = false; V.step = ''; say('refused', { wallet: (x && x.message) || '' }); if (cur() === b && V.phase === 'signing') V.cancel('refused'); return false; }
    STORE.set('raises', { ...(STORE.s.raises || {}), [key]: { t: Math.round(((was ? was.t : 0) + tbnb) * 1e9) / 1e9, at: Date.now(), id: b.id, who: (typeof LAUNCH !== 'undefined' && LAUNCH.me) || ((STORE.s.raises || {})[key] || {}).who || '' } }); V.busy = false; V.step = '';      /* (who: the wallet it was sent from, so that after the launch its own row in the launcher's book is known for you) */
    if (cur() !== b) { say('boughtIn', { launcher: key, tbnb, fill: !!fill, id: b.id }); return true; }      /* (he has flown on while the chain worked: the round has it, the device remembers it, and he is found with his balloon when he comes back) */
    V.phase = 'idle'; V.amount = 0; V.shown = 0; V.kick = 0; H.poseT = {}; H.swell = 0; H.pose.pedal = 0; const mo = V.moorOf(b);
    if (!H.holding) { H.state = 'moored'; H.onPier = true; H.balOn = true; } if (mo) H.radT = radiusIn(mo.part); H.pulse = 1;      /* (it leaves the nozzle for his hand: THE HAND-OFF, in HERO.update) */
    say('phase', V.phase); say('boughtIn', { launcher: key, tbnb, fill: !!fill, id: b.id }); haptic('medium');
    setTimeout(() => { if (cur() !== b || !H.balOn) return; const hu = b.facts.hue || [42, 30]; H.balloonAt(tmp); tmp.y -= H.rad * 0.9; SPARKS.ring(tmp, ['#' + hsl(hu[0], 0.9, 0.62).getHexString(), '#' + hsl(hu[1], 0.85, 0.66).getHexString(), '#fff3b0'], 18); SPARKS.star(H.balloonAt(tmp)); H.cheer(1.5); }, 520);      /* (the same ring of glints a buy gets, when the balloon has reached his hand, and the face of joy: the same for 0.01 and for the whole round) */
    return true; };
