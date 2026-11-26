// EXCERPT of the app's src/24-world.js (lines 67 to 80 at commit 3c32944): a coin that has just been raised has its island come up out of the sea.
// The rest of that file is the world's own and stays in the private engine, so this does not run alone.

  /* THE ISLAND IS RAISED (27 Nov 2026, Zac, of launching a coin: "should we make launching a new coin feel like you threw a seed or something into the water which grows into a new island?!", and then
     "we need a 9/10+ level"). The key in the mint already says it: RAISE IT. When the chain has the coin, the struck coin leaves the anvil for the sea (47-mint.js), and the sea answers: the island
     is set down under the water, a gold ring spreads where it will stand, and after a beat it comes up, mast first with the coin on its top, to rest in a little under three and a half seconds.
     It is the sinking a rugged coin's island already does (b.sink, which the reef, the shallows and whoever stands on the planks already follow), run the other way; nothing new is drawn. It is
     never left under: twenty seconds after it was asked for it is at rest whatever happened. With motion calmed it is simply set down. ?born=0 is the island that was just there. test/born.js */
  const BORN = String(flagVal('born', '')) !== '0', bornAt = new THREE.Vector3();
  W.bear = (id, held) => { const a = document.getElementById('app'), calm = (a && a.dataset.calm !== undefined) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); W.born = BORN && !calm && id ? { id, at: performance.now(), t0: 0, rang: false, held: !!held } : null; };
  const bornStep = () => { const B = W.born; if (!B) return; const now = performance.now(), b = W.cur;
    if (now - B.at > 20000) { W.born = null; if (b && b.id === B.id) b.sink = 0; return; } if (!b || b.id !== B.id) return;
    const full = (b.anchors ? b.anchors.lightTop : 9) + 3.5; if (!b.ready || !b.anchors) { b.sink = full; return; }      // it waits under the water until its set is built
    if (B.held && now - B.at < 8000) { b.sink = full; return; }      // whoever asked is still showing something over the sea (the mint, shutting): it waits under for the word, eight seconds at most
    if (!B.t0) B.t0 = now; const t = (now - B.t0) / 1000, k = clamp((t - 0.9) / 3.4, 0, 1), e = 1 - Math.pow(1 - k, 3); b.sink = full * (1 - e);
    if (!B.rang && t > 0.3) { B.rang = true; try { bornAt.set(b.group.position.x + ISLE_C.x, 0.12, b.group.position.z + ISLE_C.y); if (typeof SPARKS !== 'undefined' && SPARKS.ring) SPARKS.ring(bornAt, ['#ffc94a', '#fff3df']); if (typeof VOICE !== 'undefined' && VOICE.coin) VOICE.coin(1); } catch (x) {} }
    if (k >= 1) { b.sink = 0; W.born = null; if (typeof BUS !== 'undefined') BUS.emit('born', B.id); } };
