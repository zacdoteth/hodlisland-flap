# hodl island on Flap Pool Launch

BNB Chain hackathon, Bangkok, 25 to 27 November 2026. Flap track.

**In one line.** Every coin is an island, every holder hangs from a balloon, and height is price ÷ average buy. For the hackathon the island learned to be born: a coin is struck in a mint, raised through a Launcher on Flap Pool Launch, and its launch and its unlock are things you watch happen to the people on it.

Live: **https://hodlisland.com/flap** (BNB Testnet, test BNB, nothing here is real money).

**The film (2 min 25 s):** [watch or download](https://github.com/zacdoteth/hodlisland-flap/releases/download/film/hodl-island-film.mp4)

**A complete launch made from this app on BNB Testnet, 27 Nov 2026: $HODL.** [The round is made](https://testnet.bscscan.com/tx/0xe15f5b937275a5bd9851215ffbcf36bc6c2a2b0beb2c1c7858ec9d2400f3598b) through `Portal.newLauncher`, and [the buy-in that fills it launches the token](https://testnet.bscscan.com/tx/0x992185419de08c679c34ecff0c0cef8df7558ec1131956b8287616e8af449900) in the same transaction, and [the claim at the end of the unlock](https://testnet.bscscan.com/tx/0xd10323d4f07647b87f36887ea1428541f5ada8a25547f56bd96641de2be24bb3) hands over the whole share. Launcher [`0xc10302d6…30f9`](https://testnet.bscscan.com/address/0xc10302d6c3c08cb20320e6eb4a29caee46bd30f9), token [`0x6d2a218e…7777`](https://testnet.bscscan.com/address/0x6d2a218eab55f9ea0092293bff14f569d1b47777).

| | |
|---|---|
| ![The Launches sea, with the New coin key ringed](docs/2-start-here-new-coin.jpg) | ![The mint: a blank on the anvil under the die](docs/3-the-mint.jpg) |
| Where it starts: **New coin**, the first key of the row | The mint: name a coin, hold to strike it |
| ![The new island's mast and lamp breaking the surface](docs/4-the-island-rises.jpg) | ![The buy desk on a raising island, in tBNB](docs/5-the-buy-that-fills-the-round.jpg) |
| Raised: its island comes up out of the sea | The same BUY desk and pump as any coin, counting in tBNB |
| ![Everyone who bought in, rising as their share unlocks](docs/6-the-unlock-as-a-height.jpg) | ![The claim card: now, or wait](docs/7-the-claim.jpg) |
| The unlock as a height: from 0.618× under the line to 1.618× | One card: claim now, or wait |

These are stills from the film. Its launch scenes were filmed on a copy of BNB Testnet (the real Portal, our factory) and say so on the screen; the $HODL launch linked above is the real one.

## Against the Flap track's three criteria

**1. The mechanism: paper hands pay diamond hands, twice.**

- Buyers fund a round together. Nothing launches until the target is met; if the deadline passes first, everyone takes their BNB back.
- The buy-in that fills the round launches a Flap **tax token** in the same transaction (`Portal.launchTaxTokenV2`, 3% on a buy and 5% on a sale, for 30 days). The whole raise and 38.2% of the supply seed the pool; the other 61.8% is held by the Launcher for the buyers.
- **Tokens.** A share unlocks in a straight line, from 38.2% at the launch to all of it at the end. Claim before the end and you receive `share × unlocked`; the rest of your share is left behind. Claim at the end and you receive your whole share, plus your part of everything the early leavers left.
- **BNB.** 38.2% of the trading tax is sent to the Launcher as BNB (the other 61.8% deepens the pool). Everyone who waited to the end splits it by what they put in, for as long as the tax keeps arriving. Whoever claimed early has no part in it. So every time a paper hand sells, part of the tax on that sale is paid to the people who held.
- Two choices that make it hold. The BNB goes through Flap's MARKETING slot to the Launcher itself, not the DIVIDEND slot, because the dividend tracker would pay nothing to the 61.8% still waiting in the Launcher. And what early leavers forfeit is paid at the end, not as it happens, so that one stake split across many wallets earns exactly what it would have as one.
- The app shows all of it as one height: a buyer hangs at 0.618× of what they paid at the launch, under the water line, and rises every second to 1.618×.

**2. A complete launch, and the source.** $HODL is a tax token launched on BNB Testnet from this app on 27 Nov 2026 (its three transactions are linked below). The Launcher, the Launcher Factory and their tests are here in full, under [`contracts/`](contracts); the page's own launch code is under [`app/`](app).

**3. Launcher UI and Vault UI.**

| | Where |
|---|---|
| **Launcher UI**: make a round, buy in, the launch, claim, take back, and trade the launched coin | **https://hodlisland.com/flap**: the mint (New coin), the BUY desk on a raising island, the claim card; and after the launch BUY and SELL trade the coin's own pool from the player's wallet, at the same desk, in tBNB and in the coin |
| **Vault UI**: the BNB the trading tax pays those who waited (what has arrived, your part, Collect) | **https://hodlisland.com/flap**: the gold **vault** key on the rail of any island launched through our factory (the page lands on $HODL). One card: what the tax has paid in, where the tax goes, the tax that is still on its way (the coins of tax not yet sold, and the BNB waiting at the coin's tax processor, with **BRING IT IN**, which sends the processor's open `dispatch()`), your wallet's part read from the Launcher (`bnbAtDawn`, `collectable`, `collected`), and COLLECT, which sends `collect()`. Code: [`app/excerpts/the-vault.js`](app/excerpts/the-vault.js), [`app/src/48-launch.js`](app/src/48-launch.js) |

## See it in two minutes

1. Open https://hodlisland.com/flap. Every coin launched on Flap's Pool Launch on BNB Testnet is an island, read from the chain itself.
2. Press **New coin**, the first chip of the row (the gold "new" at the end of the row on a phone). That is the mint: name a coin, hold the gold key to strike it, choose the round, press RAISE IT. One transaction from your own wallet, `Portal.newLauncher(factory, config)`.
3. The struck coin leaves the anvil for the sea, and the sea answers: the new island comes up out of the water, mast first with the coin on its top. It says how its round stands, and its flag flies as far up its mast as the round is full.
4. Press **BUY**. It is the same desk and the same pump as on any coin, counting in tBNB: 10%, 25%, 50% or MAX of what your wallet can put in. Slide. While your wallet and the chain do their part, your animal keeps pumping.
5. The buy-in that fills the round launches the coin in the same transaction. The flag reaches the top, fireworks go up in the coin's colours, and everyone who bought in leaves the dock for where the chain says they are: **0.618× of what they paid, under the water line**, rising every second as their share unlocks, through the line at 61.8% unlocked, to **1.618×** when all of it is out.
6. BUY has become **CLAIM**. It opens one card: what a claim is worth now, what waiting is worth, CLAIM NOW or WAIT.

A wallet on BNB Testnet is needed for steps 2, 4 and 6. Looking needs nothing.

## What is in this repository

| Path | What it is |
|---|---|
| [`contracts/src/uka/`](contracts/src/uka) | The Launcher and the Launcher Factory, written for this hackathon |
| [`contracts/test/uka/`](contracts/test/uka) | Their tests: unit tests, and runs against the real Portal on forks of BNB Chain and BNB Testnet |
| [`contracts/src/flap/`](contracts/src/flap) | Flap's own base contracts and interfaces, as their docs give them, which the Launcher builds on |
| [`contracts/UKA.md`](contracts/UKA.md) | The mechanism, in full |
| [`app/src/48-launch.js`](app/src/48-launch.js) | Everything the page does on the chain: the wallet, the search for a salt whose address ends `7777`, `Portal.newLauncher`, and the Launcher's `contribute()`, `fly()`, `refund()` |
| [`app/src/47-mint.js`](app/src/47-mint.js) | The mint: name a coin, hold to strike it, choose its round, raise it |
| [`app/api/_flap.mjs`](app/api/_flap.mjs) | The reading of the chain: the Portal's launch log, each pool's reserves and trades, each coin's transfers, and each of our Launchers' state, answered in the shapes the app's islands are made of |
| [`app/excerpts/buy-desk-and-claim.js`](app/excerpts/buy-desk-and-claim.js) | The buy desk on an island that is still raising, the same desk on a launched coin (a buy from its pool, and the sale back to it, with a keypad for any amount), and the claim card |
| [`app/excerpts/launch-verbs.js`](app/excerpts/launch-verbs.js) | The buy-in, the wait on the planks, the lift-off at the launch, the height while a share unlocks, the claim |
| [`app/excerpts/the-island-rises.js`](app/excerpts/the-island-rises.js) | A raised coin's island coming up out of the sea |
| [`app/excerpts/the-vault.js`](app/excerpts/the-vault.js) | The vault: what the trading tax has paid the holders, the tax still on its way and the key that brings it in, a wallet's part, COLLECT |
| [`checks/`](checks) | The checks each of those was built against |
| [`HISTORY.md`](HISTORY.md) | What was committed on the hackathon's day, and when |

## What is not here, and why

The island itself: the sea, the sky, the cast and their balloons, the light, the fish. That is a procedural 3D engine the studio has been growing for more than a year, it is the studio's own, and it is not part of this entry. The live build is the whole app, and anyone can use it. This repository is every line that bears on what the Flap track asks for: the Launcher Factory, the launch on BNB Testnet, and the custom launch interface.

Two consequences, said plainly. The files in `app/excerpts/` are parts of larger files and do not run alone. The checks in `checks/` drive the whole app in a browser, so they run in the private repository and are here to be read.

## The mechanism (the Launcher)

- Buyers fund a round together. Nothing launches until the target is met; if the deadline passes first, everyone takes their BNB back.
- The buy-in that reaches the target launches the token through the Portal: the whole raise and **38.2%** of the supply seed the pool; the other **61.8%** is held by the Launcher for the buyers, by what each put in.
- A share unlocks evenly, 38.2% of it at the launch and all of it at the end of the unlock. A claim is made once. Made early, it takes what has unlocked and leaves the rest to those who wait.
- A round may cap what one wallet puts in.

That is why a buyer is worth 0.618 of what they paid at the launch and 1.618 at the end, and why the app can show the whole thing as a height with no figure nudged: it draws `1.618 × unlocked × price ÷ opening price`, from the Launcher's own two clocks.

## How it uses Flap Pool Launch

| What | How |
|---|---|
| Create a launch | `Portal.newLauncher(factory, abi.encode(config))` from the player's wallet, with the salt-lock fee. [`app/src/48-launch.js`](app/src/48-launch.js) |
| The coin's address before it exists | The Portal clones its token with CREATE2 and takes only addresses ending `7777`. The page searches for the salt (a fifth of a second of hashing, its own keccak) and names the island by that address from its first second |
| The coin's picture | Pinned through Flap's own upload gateway, as their form pins one |
| Every Flap launch as an island | [`app/api/_flap.mjs`](app/api/_flap.mjs) reads the Portal's launch log, each pool's reserves and trades and each coin's transfers; a BNB is counted at the Portal's own figure |
| Our rounds | The same file reads each Launcher's state and log: a round still raising is an island priced at what its pool will open at; after the launch, every buyer hangs at what the Launcher would hand them that second |
| Buy in, claim, take back | The Launcher's own `contribute()`, `fly()`, `refund()`, one transaction each from the player's wallet |
| Trade a launched coin | The pair the launch made is an ordinary V2 pair against WBNB, so the page trades it through that pair's own router (its `factory()` is the pair's and its `WETH()` is the pair's other side, both read from the chain and compared): `swapExactETHForTokensSupportingFeeOnTransferTokens` to buy, and the coin's `approve` for the amount sold and then `swapExactTokensForETHSupportingFeeOnTransferTokens` to sell. `getAmountsOut` is asked first, and the least the trade may hand over is 85% of it on a buy and 75% on a sale (the tax, and the coin's own sale of its collected tax, fit inside) |
| The tax's road to the vault | Found by trying it against the real contracts: a trade's tax is taken in the coin and stands in the coin's own account; the next sale turns it into BNB at the coin's tax processor (`taxProcessor()`); there it waits (`marketQuoteBalance()`) until `dispatch()` is called, which anyone may; only then is it in the Launcher (`revenue()`). [`app/api/_flap.mjs`](app/api/_flap.mjs) reads all three, the vault's card says them, and its key sends `dispatch()` |

No key is in the page, and nothing is signed in it. The wallet in the browser signs, and it is asked once for each thing.

## On BNB Testnet

| | |
|---|---|
| Flap Portal | [`0x000042108465206185A077Edc3F3fd2b49060000`](https://testnet.bscscan.com/address/0x000042108465206185A077Edc3F3fd2b49060000) |
| Launcher Factory, the one the mint strikes through | [`0x95d1Da5d8A6d6e952cF972751D8DEEA192FC9444`](https://testnet.bscscan.com/address/0x95d1Da5d8A6d6e952cF972751D8DEEA192FC9444) |
| Launcher Factory, the earlier build (its rounds are still read) | [`0xeDCA25A043a10A1aC19D230C73Fb1EA3Dfe6DEfe`](https://testnet.bscscan.com/address/0xeDCA25A043a10A1aC19D230C73Fb1EA3Dfe6DEfe) |
| A round opened through the earlier factory (it closed unfilled) | ZAC, Launcher `0x5227d90dD4e0526aFd0FF181A765Bc5614AE249b` |
| **A complete launch made from this app**, 27 Nov 2026 | **$HODL**. Launcher [`0xc10302d6c3c08cb20320e6eb4a29caee46bd30f9`](https://testnet.bscscan.com/address/0xc10302d6c3c08cb20320e6eb4a29caee46bd30f9), token [`0x6d2a218eab55f9ea0092293bff14f569d1b47777`](https://testnet.bscscan.com/address/0x6d2a218eab55f9ea0092293bff14f569d1b47777), pool `0x0507e17ace545bc32d2f4c26ce42c7bd654b40dc` |
| 1. The round is made | `Portal.newLauncher`, 0.005 tBNB, 498,121 gas: [`0xe15f5b93…f3598b`](https://testnet.bscscan.com/tx/0xe15f5b937275a5bd9851215ffbcf36bc6c2a2b0beb2c1c7858ec9d2400f3598b) |
| 2. The buy-in that fills it launches it | `contribute()`, 2.81 tBNB, 4,373,690 gas, the token launched in this same transaction: [`0x99218541…449900`](https://testnet.bscscan.com/tx/0x992185419de08c679c34ecff0c0cef8df7558ec1131956b8287616e8af449900) |
| 3. The claim at the end of the unlock | `fly()`, 256,037 gas, all 618,000 tokens of the share to the buyer: [`0xd10323d4…e24bb3`](https://testnet.bscscan.com/tx/0xd10323d4f07647b87f36887ea1428541f5ada8a25547f56bd96641de2be24bb3) |

## What is new, and what was here before

**Here before the hackathon** (the app's repository began on 10 November 2026, on art that is older): the sea of islands on five chains with play money, the balloons and their heights, the buy desk and its pump, selling, the Map, the Board, the Passport, the share cards.

**Made for the hackathon**, on 26 and 27 November (see [`HISTORY.md`](HISTORY.md)):

- The Launcher, the Launcher Factory and their tests.
- The Launches sea: Flap's testnet launches as islands, read from the chain.
- The mint, and what it does on the chain.
- Buying in to a round at the ordinary desk and pump, with the player's own wallet.
- The launch as a moment, the unlock as a height, and the claim.
- The flag that climbs its mast as a round fills.

## How it was checked

- [`checks/buyin.mjs`](checks/buyin.mjs): ten cases of the buy-in with a stand-in wallet that keeps what it was asked: the transaction's address, selector and wei; the keys under a huge wallet, a small one, a capped round; a wallet that has not connected; no wallet at all.
- [`checks/roost.mjs`](checks/roost.mjs): the launch, the height each second against `1.618 × unlocked`, the crossing of the line, the claim's transaction, coming back, and a coin of a million tokens read through the door real coins come in by.
- [`checks/mint-check.js`](checks/mint-check.js): the strike and the raise, by real presses.
- [`checks/vault.mjs`](checks/vault.mjs): the vault's key only on our own launches, its card, a wallet's part, `collect()` with no value to the Launcher, the unlock not yet over, a wallet that was never in the round, tax on its way and `dispatch()` to the processor, no wallet at all. [`checks/flap-order.mjs`](checks/flap-order.mjs): the Launches sea's order, asked of the real testnet.
- [`checks/born.js`](checks/born.js): the island set down under the water, held a beat, raised without ever sinking back, at rest inside six seconds. [`checks/coin-move.js`](checks/coin-move.js): the struck coin drawn on the anvil whatever page it was last on.
- The whole journey, on a copy of BNB Testnet with the real Portal and the factory above: the mint (418,436 gas), a buy-in of the whole round and the launch in that same transaction (4.54M gas), the height read against the Launcher's own figure three times on the way up (0.648 against its 0.648, 0.810 against 0.808, 1.041 against 1.045), a claim past the line (258,260 gas); and again with the whole unlock waited out and the claim made at the end (all 618,000 tokens of the share handed over).
- After the launch, on a copy of BNB Testnet with the real $HODL pool, Launcher and Flap's own tax processor, as the wallet that launched it and as a wallet that was never in the round: found hanging at 1.618× after the claim; a buy of 0.162 tBNB for 20,159 coins through the router (256,329 gas), up to 1.77× at once; a first buy by the other wallet (0.099 tBNB, handed its balloon and lifted); a quarter sold (162,880 coins for 1.0007 tBNB); 1,500 typed on the keypad and sold; the other wallet's whole holding sold, with the approval first (49,195 and 641,767 gas, the coin selling its collected tax in that same transaction); then 0.01308 tBNB waiting at the processor, BRING IT IN (`dispatch()`, 155,074 gas), and the vault at 0.0181 tBNB.
- **Made for real on BNB Testnet on 27 Nov 2026**, from the live site with the demo wallet: the mint's transaction, the buy-in that filled the round and launched $HODL in the same transaction, and the claim at the end of the unlock (the three links in the table above).
- Asked of the real testnet with nothing sent: the mint's own transaction through the factory above would go through (446,294 gas).

## What is not done

- What a wallet holds after the launch is known to the page from the device it claimed or bought on (the round it was in, each buy and sale made there). The same wallet in another browser starts on the planks until it buys there; the office's own figure for a wallet's cost counts its pool trades and not what it claimed.
- A very small amount of collected tax did not convert at the next sale in rehearsal (100 coins stayed through one sale; 8,244 converted at the next): the coin's own threshold, which the page does not read.
- A capped round was checked with a stand-in wallet, not on the copy of the chain.
- **The first real trade of $HODL's pool was made on BNB Testnet on 27 Nov 2026** from the live app: a buy of 0.281 tBNB for 34,664 coins through the pair's router, 3% of them taken as tax into the coin's own account, the price up 21% ([`0xadf4ee1a…ccd1fe`](https://testnet.bscscan.com/tx/0xadf4ee1ae73993a9413755657124cc4c133f5878c6e2bc077a36775544ccd1fe)). The buyer hung at 1.06×. Not yet made on the testnet itself as this is written: a sale (which is what turns the collected tax into BNB), the dispatch and COLLECT. Each was made against the real $HODL contracts on a copy of the chain, with the figures above.
- The sea is read from a public node, which keeps about three days of logs (the office reads back 540,000 blocks). A launch older than that leaves the Launches sea, and a round that missed its target leaves it six hours after it closed. An archive node or an indexer behind the office would keep them; the launch's own transactions are on the chain either way.

## Rights

The contracts carry their own MIT headers. Everything else here is shown for the hackathon's judges to read: all rights reserved, and no licence is granted.
