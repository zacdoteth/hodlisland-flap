// FUWARI · THE MINT's check: a steps script for the harness lens, run in the page itself with real pointer events on the real keys.
//
//   node test/shot.mjs fuwari.html out.png --w 402 --h 716 --dpr 2 --gpu --touch --flags nointro.mint=mock --wait 8000 --steps "$(cat test/mint-check.js)" --quiet
//   and on a laptop's short window:   … --w 1280 --h 720 --dpr 1 --gpu --flags nointro.mint=mock …   (no --touch)
//
// It answers with one line of JSON: every rule by name, true or false, and `bad`, the names that failed. What it holds the mint to:
//   the ticker is made from the name      as it is typed, until the player edits the ticker; then it is theirs
//   a press too short strikes nothing     under a third of a second (0.382 s): the die only shakes
//   a thumb slid off strikes nothing      held long enough, then let go outside the key
//   a held press strikes                  the coin is struck, its name is lettered, and the glass moves on to the raise
//   the draft survives closing            close and open again: the struck coin and the raise are there
//   the raise walks its steps in order    wallet, picture, salt, sign, sent, mined (against the stand-in, ?mint=mock), then the mint is shut and the draft is gone
//   a cap on each wallet                  three chips (no cap, a quarter, a tenth of the round), no cap unless the player says; what is chosen is what is sent
//   no shake when motion is calm          with the app's calm setting the glass does not shake at the strike
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), out = {}, q = (s) => document.querySelector(s);
  const MINT = window.__fuwari && window.__fuwari.MINT; if (!MINT) return JSON.stringify({ bad: ['there is no mint'] });
  const until = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await wait(60); } return f(); };
  const pt = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));
  const type = (el, v) => { el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
  const hold = async (ms, off) => { const k = q('#mnStrike'), r = k.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; pt(k, 'pointerdown', x, y); await wait(ms); if (off) { pt(k, 'pointermove', x, r.top - 90); await wait(40); pt(k, 'pointerup', x, r.top - 90); } else pt(k, 'pointerup', x, y); };
  // the ticker is made from the name
  out.tickerOneWord = MINT.tickerOf('KabalKult') === 'KABALKUL'; out.tickerJoined = MINT.tickerOf('Sweet Jar') === 'SWEETJAR'; out.tickerFirstWord = MINT.tickerOf('Uniform Launch') === 'UNIFORM'; out.tickerInitials = MINT.tickerOf('a very longwordindeed b c') === 'AVLBC'; out.tickerEmpty = MINT.tickerOf('  !!  ') === '';
  MINT.reset(); MINT.open(); await until(() => q('#mint.on'), 3000);
  out.opens = !!q('#mint.on') && MINT.on === true && MINT.step === 'name'; out.keyWaitsForAName = q('#mnStrike').disabled === true;
  type(q('#mnName'), 'Sweet Jar'); await wait(80); out.tickerFollowsTheName = q('#mnTick').value === 'SWEETJAR';
  type(q('#mnTick'), 'jar'); await wait(40); type(q('#mnName'), 'Sweet Jar Two'); await wait(80); out.anEditedTickerIsKept = q('#mnTick').value === 'JAR';
  out.keyIsReady = !!(await until(() => !q('#mnStrike').disabled, 6000));
  // a press too short, then a thumb slid off: neither strikes
  await hold(150); await wait(700); out.aShortPressStrikesNothing = MINT.step === 'name' && !MINT.draft.struck && MINT.last === 'short';
  await hold(800, true); await wait(700); out.aSlidOffThumbStrikesNothing = MINT.step === 'name' && !MINT.draft.struck && MINT.last === 'off';
  // a held press strikes
  const t0 = performance.now(); await hold(800); out.struck = !!(await until(() => MINT.draft.struck, 1500)); out.struckWithin = Math.round(performance.now() - t0);
  out.shookTheGlass = MINT.shook === true; out.theCoinStands = !!(await until(() => q('#mint .mnCoin canvas, #mint .mnCoin .mnFlat'), 1500));
  out.nameIsLettered = !!(await until(() => q('#mint .mnName.on') && /Sweet Jar Two/.test(q('#mint .mnName').textContent), 2500)); out.movesOnToTheRaise = !!(await until(() => MINT.step === 'raise', 4000));
  out.timings = MINT.timings;
  // the draft survives closing
  MINT.close(); await until(() => !q('#mint.on'), 2000); out.closes = MINT.on === false; MINT.open(); await until(() => q('#mint.on'), 2000); await wait(500);
  out.theDraftSurvives = MINT.step === 'raise' && MINT.draft.struck === true && MINT.draft.name === 'Sweet Jar Two' && !!q('#mnRaise');
  // the raise walks its steps in order, then the mint is shut and the draft gone
  const floor = await MINT.floor(); out.floorIsKnown = !!(floor && floor.min > 0); out.threeTargets = !!(await until(() => document.querySelectorAll('#mint [data-k=target] button[data-v]').length === 3, 2000));
  // a cap on what one wallet may put in: three chips, none chosen for the player but "no cap"; a tenth of the round is sent as a tenth of the round
  { const fp = q('#mint .mnFine'), key = q('#mnRaise'); out.finePrintEnds = fp ? Math.round(fp.getBoundingClientRect().bottom) : -1; out.theFinePrintIsOnTheGlass = !!fp && fp.getBoundingClientRect().bottom <= innerHeight + 0.5 && key.getBoundingClientRect().bottom < fp.getBoundingClientRect().top + 4; }      /* (at 1280 x 720, a laptop's short window, its last line ran 20 px off the foot of the glass: run this check there too) */
  { const cs = [...document.querySelectorAll('#mint [data-k=cap] button[data-v]')]; out.capChips = cs.length === 3 && cs[0].getAttribute('aria-pressed') === 'true' && +cs[0].dataset.v === 0; const tenth = cs.find((b) => +b.dataset.v === 0.1); if (tenth) tenth.click(); await wait(80); out.capTaken = MINT.draft.cap === 0.1; }
  q('#mnRaise').click(); out.steps = await until(() => (MINT.on ? null : MINT.log.join(',')), 9000) || MINT.log.join(','); out.stepsInOrder = out.steps === 'wallet,picture,salt,sign,sent,mined';
  out.capSent = !!MINT.sent && Math.abs(MINT.sent.walletCap - MINT.sent.target * 0.1) < 1e-9 && MINT.sent.target > 0;
  out.shutAfterwards = MINT.on === false; out.theDraftIsGone = !MINT.draft || !MINT.draft.struck;
  // no shake when motion is calm
  document.getElementById('app').dataset.calm = '1'; MINT.reset(); MINT.open(); await until(() => q('#mint.on'), 2000); type(q('#mnName'), 'Calm'); await until(() => !q('#mnStrike').disabled, 6000); await hold(800); await until(() => MINT.draft.struck, 1500);
  out.noShakeWhenCalm = MINT.draft.struck === true && MINT.shook === false; MINT.close(); delete document.getElementById('app').dataset.calm; MINT.reset();
  out.bad = Object.keys(out).filter((k) => out[k] === false); return JSON.stringify(out);
})()
