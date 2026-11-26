// FUWARI · the struck coin goes where it is asked for, and is drawn there. Run through the harness on the WebGPU road (the road a phone and Chrome take; on WebGL2 the coin is played from pictures):
//   node test/shot.mjs fuwari.html - --w 1440 --h 900 --dpr 2 --webgpu --flags nointro.mint=mock --wait 9000 --steps "$(cat test/coin-move.js)" --quiet
// It answers with one line of JSON whose "bad" is the list of what is not as it should be (an empty list is a pass). The process ends 0 either way: read the line.
//
// Found 27 Nov 2026 (Zac, of the mint on the live site: "the coin disappears after the strike immediately"). The live coin is one canvas that moves between the chart page and the mint. It is a
// different size in each, and a canvas that has been drawn on by the device and is then given another size drew nothing from then on: whoever had opened a coin's chart before minting struck a coin
// and saw an empty anvil. The mint's own check never met it, because it never opened a chart first.
(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)), q = (s) => document.querySelector(s), F = window.__fuwari, M = F.MINT, bad = [], out = { road: F.STAGE.path };
  const until = async (f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = f(); if (v) return v; await wait(60); } return f(); };
  /* is a coin drawn in the middle of its canvas (the coin's own question, asked from outside) */
  const look = (c) => { const t = document.createElement('canvas'); t.width = t.height = 8; const g = t.getContext('2d', { willReadFrequently: true }), w = c.width; g.drawImage(c, w * 0.4, w * 0.4, w * 0.2, w * 0.2, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let a = 0; for (let k = 3; k < d.length; k += 4) a = Math.max(a, d[k]); return a; };
  /* (a canvas the device draws on can only be read in the frame it was drawn in, so it is looked at from inside six frames running, after the page's own drawing; at rest the coin is drawn every other frame) */
  const drawn = async (host) => { const c = host && host.querySelector('canvas.coinC'); if (!c) return { canvas: false }; let a = 0; for (let i = 0; i < 6; i++) a = Math.max(a, await new Promise((r) => requestAnimationFrame(() => r(look(c))))); return { canvas: true, px: c.width, alpha: a }; };
  // 1. a coin's chart page: the live coin stands at its head
  F.SHEETS.open('chart'); await wait(3500); const onSheet = [...document.querySelectorAll('canvas.coinC')].map((c) => c.parentNode)[0] || null; out.sheet = await drawn(onSheet); F.SHEETS.close(); await wait(1000);
  if (out.road === 'webgpu' && !(out.sheet.canvas && out.sheet.alpha > 40)) bad.push('the chart page has no live coin to begin with (' + JSON.stringify(out.sheet) + '): this check cannot say anything');
  // 2. then the mint: name, strike
  M.reset(); M.open(); await until(() => q('#mint.on'), 3000); const n = q('#mnName'); n.focus(); n.value = 'Evening Star'; n.dispatchEvent(new Event('input', { bubbles: true })); await until(() => !q('#mnStrike').disabled, 8000);
  const k = q('#mnStrike'), r = k.getBoundingClientRect(), pt = (type) => k.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'mouse', isPrimary: true, bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, buttons: type === 'pointerup' ? 0 : 1 })); pt('pointerdown'); await wait(900); pt('pointerup');
  await until(() => M.step === 'raise', 6000); await wait(2600); out.mint = await drawn(q('#mint .mnCoin')); out.flat = !!q('#mint .mnCoin .mnFlat');
  if (!(out.flat || (out.mint.canvas && out.mint.alpha > 40))) bad.push('the struck coin is not drawn on the anvil after a chart page has been open (' + JSON.stringify(out.mint) + ')');
  // 3. and back on a chart page it is drawn again
  M.close(); await wait(700); F.SHEETS.open('chart'); await wait(3500); const again = [...document.querySelectorAll('#sheet canvas.coinC, #shPerch canvas.coinC')].map((c) => c.parentNode)[0] || ([...document.querySelectorAll('canvas.coinC')].map((c) => c.parentNode).find((p) => !p.closest('#mint')) || null); out.sheetAgain = await drawn(again); F.SHEETS.close();
  if (out.road === 'webgpu' && !(out.sheetAgain.canvas && out.sheetAgain.alpha > 40) && F.COIN !== undefined) bad.push('back on the chart page the coin is not drawn (' + JSON.stringify(out.sheetAgain) + ')');
  return JSON.stringify({ ...out, bad }); })()
