// FUWARI · the order of the Launches sea, asked of the real BNB Testnet (read only).   node test/flap-order.mjs      exit code 1 if it is not as it should be
// The sea you land on at /flap is its first island. Rounds still raising come first, newest first; then the coins launched through the house's own Launcher Factory, newest launch first
// (27 Nov 2026, Zac, of his own launch standing eighteenth: "i feel like the hodl coin should be what u land on on hodlisland.com/flap"); then every other Flap launch by its day's trading.
// What a coin's caption says of its place among the trending ("#18 trending") stays what its trading says, whatever place it is shown in.
import { feed } from '../api/_flap.mjs';
const j = await feed(), rows = j.isles || [], kind = (r) => (r.pre ? 0 : r.ours ? 1 : 2), bad = [], say = (ok, line) => { if (!ok) bad.push(line); console.log((ok ? '  ok   ' : '  BAD  ') + line); };
console.log(rows.map((r, i) => `${i + 1}. ${r.ticker}${r.pre ? ' (raising)' : r.ours ? ' (ours)' : ''}`).slice(0, 8).join(' · '));
say(rows.length > 0, `the sea has islands (${rows.length})`);
say(rows.every((r, i) => !i || kind(rows[i - 1]) <= kind(r)), 'raising rounds stand first, then our own launches, then the rest');
const mine = rows.filter((r) => r.ours && !r.pre); say(mine.every((r, i) => !i || mine[i - 1].ours.launchedAt >= r.ours.launchedAt), `our own launches are newest first (${mine.map((r) => r.ticker).join(', ') || 'none on the sea now'})`);
say(rows.every((r, i) => r.rank === i + 1), 'each island\'s place in the row is its rank');
const rest = rows.filter((r) => !r.ours && !r.pre); say(rest.every((r, i) => !i || rest[i - 1].trend < r.trend), 'the rest keep the order of their trading');
say(mine.every((r) => r.trend >= 1 && (rows.length < 3 || mine.length !== 1 || r.trend === rows.filter((x) => !x.pre).slice().sort((p, q) => p.trend - q.trend).indexOf(r) + 1)), `and a coin of ours keeps the trending place its own trading gives it (${mine.map((r) => r.ticker + ' #' + r.trend).join(', ')})`);
console.log(bad.length ? `\nTHE LAUNCHES SEA IS NOT IN ORDER: ${bad.length}` : '\nthe Launches sea is in order'); process.exit(bad.length ? 1 : 0);
