// FUWARI · a coin that has just been struck and raised: its island comes up out of the sea. Run through the harness:
//   node test/shot.mjs fuwari.html - --w 1440 --h 900 --dpr 1 --gpu --flags nointro --wait 8000 --steps "$(cat test/born.js)" --quiet
// It answers with one line of JSON whose "bad" is the list of what is not as it should be (an empty list is a pass). The process ends 0 either way: read the line.
// What it holds: asked to bear an island, the world sets it down under the water (deeper than its lighthouse is tall), holds it there a beat, raises it without ever letting it sink
// back, has it at rest inside six seconds and lets go of it; whoever stands on its planks rides up with it; with motion calmed it is simply set down; and ?born=0 never sinks it.
(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)), F = window.__fuwari, W = F.WORLD, b = W.cur, out = {}, off = /[?&.]born=0/.test(location.search + '.' + (new URLSearchParams(location.search).get('flags') || ''));
  out.theWorldCanBearAnIsland = typeof W.bear === 'function'; if (!out.theWorldCanBearAnIsland) return JSON.stringify({ ...out, bad: ['theWorldCanBearAnIsland'] });
  W.bear(b.id); await wait(260); const full = b.sink, tall = b.anchors ? b.anchors.lightTop : 0; out.setDownAt = +full.toFixed(2); out.lighthouseTop = +tall.toFixed(2);
  if (off) { out.withTheFlagItNeverSinks = full === 0 && !W.born; out.bad = Object.keys(out).filter((k) => out[k] === false); return JSON.stringify(out); }
  out.itIsSetDownUnderTheWater = full > tall + 2;
  const trace = []; for (let i = 0; i < 60; i++) { await wait(100); trace.push(+b.sink.toFixed(3)); }
  out.itIsHeldUnderABeat = trace[3] > full * 0.97; out.itNeverSinksBack = trace.every((v, i) => !i || v <= trace[i - 1] + 1e-6);
  out.midway = trace[25]; out.itIsRisingMidway = trace[25] > 0.05 && trace[25] < full * 0.9;
  out.atRestInsideSixSeconds = trace[trace.length - 1] === 0; out.theWorldLetsGoOfIt = !W.born;
  out.whoeverIsOnThePlanksRides = Math.abs(F.HERO.group.position.y - b.group.position.y) < 1e-6 && b.group.position.y === 0;
  // held: whoever asked is still showing something over the sea (the mint, shutting). It stays under until it is given the word, and then comes up
  W.bear(b.id, true); await wait(1600); out.heldItStaysUnder = b.sink > tall + 2 && !!W.born; if (W.born) W.born.held = false; await wait(700); const h1 = b.sink; await wait(4600); out.givenTheWordItRises = h1 > 1 && b.sink === 0 && !W.born;
  const app = document.getElementById('app'); app.dataset.calm = '1'; W.bear(b.id); await wait(300); out.calmedItIsSimplySetDown = b.sink === 0 && !W.born; delete app.dataset.calm;
  out.bad = Object.keys(out).filter((k) => out[k] === false); return JSON.stringify(out); })()
