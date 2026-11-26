# UKA: catch, roost, fly

A Launcher for Flap Pool Launch. Contributors fund a launch together; their tokens then unlock over a "roost",
and when each one claims is their own choice:

| When you fly | What you receive |
|---|---|
| At once | 38.2% of your share (1/phi^2) |
| Part way through the roost | 38.2% plus a straight-line part of the other 61.8% |
| At dawn or later | 100% of your share, plus your part of everything the early flyers left behind |

Early flyers pay the people who wait. Nobody decides that for you.

## What makes the mechanism distinctive

**Forfeits are paid at dawn, not as they happen.** Paying them out continuously looks the same but can be gamed:
split one stake across a hundred wallets, exit with ninety-nine, and collect your own forfeits back with the last.
Here an early exit pays exactly `share * unlocked`, and the dawn payment is `share + leftBehind * contribution /
roosting`. Both are linear in the stake, so one wallet or a hundred receive the same tokens.
`testFuzz_splittingAStakeChangesNothing` checks it on random stakes, splits and exit times.

**The roost is counted in BNB, not in tokens.** `roosting` carries no rounding dust, so the dawn split always pays
out all of `leftBehind`, down to a wei per flyer. `testFuzz_alwaysSolvent` checks that any crowd leaving in any
order can be paid, and that the books equal the balance.

**38.2% is one number used three times:** the instant-exit floor, the pool's share of the supply, and the burned
share of the trading tax (the other 61.8% of the tax goes to liquidity).

## Files

```
src/uka/UkaLauncher.sol          the mechanism. Everything before the roost follows Flap's MintLauncher reference.
src/uka/UkaLauncherFactory.sol   the Launcher factory Flap opens. Guardian-only upgrades, strict bounds, no owner.
test/uka/Uka.t.sol               14 tests with no chain: the five-row table, the two fuzz properties, every revert.
test/uka/MockPortal.sol          the Portal stand-in those tests use.
test/uka/Uka.fork.t.sol          the same journey against the LIVE Portal, in the shape of Flap's own fork tests.
test/uka/Uka.BSCTest.fork.t.sol  ... on BNB Testnet        test/uka/Uka.BSC.fork.t.sol  ... on BNB Chain
script/DeployUka.s.sol           deploy the factory
script/HatchUka.s.sol            mine the 0x7777 salt and create one launch
```

## Run it

```bash
# 0. once
curl -L https://foundry.paradigm.xyz | bash && foundryup
git clone https://github.com/flap-sh/FlapPoolLaunchVaultExample uka-chain && cd uka-chain
git checkout 29334f6 && git submodule update --init --recursive
unzip -o ../uka-contracts.zip          # adds src/uka, test/uka, script, UKA.md

# 1. the mechanism, no chain, a few seconds
forge test --match-path "test/uka/Uka.t.sol" -vv

# 2. against the live Portal on BNB Testnet. Use a provider key: the public node rate limits.
cp .env.example .env                    # then set BSC_TESTNET_RPC_URL
set -a && . ./.env && set +a
forge test --match-path "test/uka/Uka.BSCTest.fork.t.sol" -vv

# 3. a fresh demo wallet, never a personal one. The key goes into an encrypted keystore, not into a file.
cast wallet new                         # prints an address and a private key
cast wallet import uka-demo --interactive
# fund the address with test BNB

# 4. deploy the factory
forge script script/DeployUka.s.sol --rpc-url $BSC_TESTNET_RPC_URL --account uka-demo --broadcast

# 5. Flap opens it (their admin only). Check:
cast call 0x000042108465206185A077Edc3F3fd2b49060000 "launcherFactoryMultiplier(address)(bool,uint16)" <FACTORY> \
  --rpc-url $BSC_TESTNET_RPC_URL

# 6. hatch a launch: 10 minute roost, target in wei
UKA_FACTORY=<FACTORY> UKA_NAME="Imo" UKA_SYMBOL=IMO UKA_TARGET_WEI=<TARGET> UKA_SALE_SECONDS=86400 \
UKA_ROOST_SECONDS=600 forge script script/HatchUka.s.sol --rpc-url $BSC_TESTNET_RPC_URL --account uka-demo --broadcast

# 7. catch, roost, fly
cast send <LAUNCHER> "contribute()" --value 0.01ether --rpc-url $BSC_TESTNET_RPC_URL --account uka-demo
cast call <LAUNCHER> "flyNow(address)(uint256)" <YOU> --rpc-url $BSC_TESTNET_RPC_URL
cast call <LAUNCHER> "flyAtDawn(address)(uint256)" <YOU> --rpc-url $BSC_TESTNET_RPC_URL
cast send <LAUNCHER> "fly()" --rpc-url $BSC_TESTNET_RPC_URL --account uka-demo
```

## What the UI reads and sends

Reads, no arguments: `targetRaise()` `raised()` `remaining()` `saleDeadline()` `launched()` `launchedAt()` `dawnAt()`
`unlockedBps()` `roosting()` `leftBehind()` `token()` `walletCap()`.
Reads, one account: `contributions(a)` `shareOf(a)` `flown(a)` `flyNow(a)` `flyAtDawn(a)`.
Sends, no arguments: `contribute()` (payable; takes what fits and returns the rest) · `fly()` · `refund()`.

## Not proven yet

The 14 tests run against a stand-in. Three things only the live Portal can confirm, and step 2 is the test for them:

1. **The liquidity floor.** The Portal requires the seeded BNB to reach a USD floor that grows as the pool's share
   of the supply shrinks. Ours is 38.2% against the reference's 50%, so our floor is about 1.31 times higher. If
   the launch reverts `LaunchLiquidityTooLow`, the target is too small for the factory's multiplier.
2. **The tax split.** Burn 38.2% + liquidity 61.8%, with no dividend and no marketing slot. Flap's examples always
   carry a third slot. If the Portal refuses ours, `_feeConfigs()` in `UkaLauncher.sol` is the only place to change.
3. **Who opens the factory.** `Portal.newLauncher` reverts for a factory Flap has not opened, on testnet too.

If nobody at all waits for dawn, what was left behind stays locked in the Launcher. It is out of circulation, not
lost to anyone who was owed it.
