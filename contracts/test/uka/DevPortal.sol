// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {IPortalTypes} from "src/flap/IPortal.sol";
import {Distribution} from "src/flap/Distribution.sol";
import {IStrategy} from "src/flap/IStrategy.sol";
import {ILauncherFactory, ILauncherDescription, LauncherRecord} from "src/flap/ILauncher.sol";
import {MockToken} from "test/uka/MockPortal.sol";

/// @notice The Portal stand-in the PRACTICE MEADOW runs on (`npm run meadow`): a local chain with no network, where
///         the launch page can be played end to end in a minute and the night can be skipped.
///
///         It is `MockPortal` plus the three things a page needs and a unit test does not:
///           - the reads the page asks the live Portal (`version`, `featureFlags`, `launchQuoteConfig`);
///           - the liquidity floor, with the live Portal's numbers ($750 at a full pool, BNB at $700), so the
///             hatch form's floor guard behaves here as it does on BNB Testnet;
///           - `FlapNewLauncherCreated`, carrying the Launcher's own description;
///           - `trade`, a stand-in for a trade on the pool, so a practice session can show the trading tax being
///             paid to the holders. There is no pool here, so nothing else about a trade is imitated.
///
///         It is not the Portal and nothing here is deployed to a real chain. The token it mints is a plain
///         ERC20 at an ordinary address (no 7777), and the "pool" is an address that only holds the pool side.
///         `Uka.fork.t.sol` and `Uka.Preflight.fork.t.sol` are what run against the real thing.
contract DevPortal {
    uint256 public constant SALT_LOCK_FEE = 0.005 ether;
    uint256 internal constant QUOTE_PRICE_USD = 700 ether;
    uint256 internal constant CREATION_FLOOR_USD = 750 ether;

    mapping(bytes32 salt => address locker) public saltLocker;
    mapping(address factory => bool) public factoryEnabled;
    mapping(address factory => uint16) public factoryMultiplier;
    mapping(address launcher => address factory) public factoryOf;
    mapping(address launcher => bool) public hasLaunched;
    /// @notice The address a launch named in its MARKETING fee slot, and that slot's share of the tax, by token.
    mapping(address token => address recipient) public taxRecipientOf;
    mapping(address token => uint16 bps) public taxRecipientBps;
    /// @dev One rate for the stand-in, between the 3% a buy pays and the 5% a sell pays.
    uint256 internal constant TRADE_TAX_BPS = 400;

    event DevTrade(address indexed token, address indexed trader, uint256 volume, uint256 toRecipient);
    event FlapNewLauncherCreated(address launcher, address launcherFactory, address creator, string description);
    event FlapLauncherFactoryMultiplierSet(address factory, uint16 multiplierBps, bool enabled);

    error FactoryDisabled();
    error BadSaltFee();
    error SaltTaken();
    error NotARecordedLauncher();
    error LauncherAlreadyLaunched();
    error FlapSaltLockedByAnotherUser();
    error WrongLaunchValue();
    error FeeBpsMustSumTo10000();
    error SupplyNotFullyPlaced();
    error ReserveNotPulled();
    error LaunchLiquidityTooLow(uint256 quoteUsdWad, uint256 requiredUsdWad);
    error NoTaxRecipient();
    error BnbTransferFailed();

    function version() external pure returns (string memory) {
        return "dev";
    }

    function featureFlags() external pure returns (uint256) {
        return 0;
    }

    function launchQuoteConfig(uint8, address quoteToken) external pure returns (bool enabled, uint256 quotePriceUsd) {
        return (quoteToken == address(0), QUOTE_PRICE_USD);
    }

    function setLauncherFactoryMultiplier(address factory, uint16 multiplierBps, bool enabled) external {
        factoryEnabled[factory] = enabled;
        factoryMultiplier[factory] = multiplierBps;
        emit FlapLauncherFactoryMultiplierSet(factory, multiplierBps, enabled);
    }

    function launcherFactoryMultiplier(address factory) external view returns (bool enabled, uint16 multiplierBps) {
        enabled = factoryEnabled[factory];
        multiplierBps = enabled ? factoryMultiplier[factory] : 10_000;
    }

    function lockSalt(bytes32 salt, uint8) external payable {
        if (msg.value != SALT_LOCK_FEE) revert BadSaltFee();
        if (saltLocker[salt] != address(0)) revert SaltTaken();
        saltLocker[salt] = msg.sender;
    }

    function newLauncher(address factory, bytes calldata data) external payable returns (address launcher) {
        if (!factoryEnabled[factory]) revert FactoryDisabled();
        launcher = ILauncherFactory(factory).newLauncher{value: msg.value}(msg.sender, data);
        factoryOf[launcher] = factory;

        string memory description;
        try ILauncherDescription(launcher).description() returns (string memory d) {
            description = d;
        } catch {}
        emit FlapNewLauncherCreated(launcher, factory, msg.sender, description);
    }

    function getLauncher(address launcher) external view returns (LauncherRecord memory record) {
        record.launcherFactory = factoryOf[launcher];
    }

    function launchTaxTokenV2(
        IPortalTypes.CreateTaxTokenParams calldata p,
        Distribution calldata d,
        IPortalTypes.CreatorBuyParams calldata
    ) external payable returns (address token, address pool) {
        _checkLaunch(p, d);

        hasLaunched[msg.sender] = true;
        MockToken t = new MockToken(p.name, p.symbol, p.totalSupply);
        token = address(t);
        pool = address(uint160(uint256(keccak256(abi.encode(token, "pool")))));
        t.transfer(pool, p.poolToken);

        t.approve(d.strategy, d.amount);
        IStrategy(d.strategy).initializeDistribution(token, d.amount, d.configData, p.salt);
        if (t.allowance(address(this), d.strategy) != 0) revert ReserveNotPulled();

        for (uint256 i; i < p.feeConfigs.length; ++i) {
            if (p.feeConfigs[i].feeType == IPortalTypes.FeeSlotType.MARKETING) {
                taxRecipientOf[token] = abi.decode(p.feeConfigs[i].configData, (address));
                taxRecipientBps[token] = p.feeConfigs[i].bps;
            }
        }
    }

    /// @notice PRACTICE ONLY. A stand-in for one trade of `msg.value` BNB on the pool. The trading tax is worked out,
    ///         the launch's MARKETING slice of it is sent to the address the launch named (for UKA, the Launcher,
    ///         which pays it to the holders), and all the rest goes straight back to the trader. No token moves and
    ///         no price changes. On a real chain the tax processor does this; `Uka.Payout.fork.t.sol` runs that.
    function trade(address token) external payable {
        address to = taxRecipientOf[token];
        if (to == address(0)) revert NoTaxRecipient();
        uint256 slice = (((msg.value * TRADE_TAX_BPS) / 10_000) * taxRecipientBps[token]) / 10_000;
        (bool ok,) = to.call{value: slice}("");
        if (!ok) revert BnbTransferFailed();
        (ok,) = msg.sender.call{value: msg.value - slice}("");
        if (!ok) revert BnbTransferFailed();
        emit DevTrade(token, msg.sender, msg.value, slice);
    }

    /// @dev Every rule a launch has to pass, in the order the live Portal's errors suggest.
    function _checkLaunch(IPortalTypes.CreateTaxTokenParams calldata p, Distribution calldata d) internal view {
        address factory = factoryOf[msg.sender];
        if (factory == address(0)) revert NotARecordedLauncher();
        if (hasLaunched[msg.sender]) revert LauncherAlreadyLaunched();
        if (saltLocker[p.salt] != msg.sender) revert FlapSaltLockedByAnotherUser();
        if (msg.value != p.poolQuote + p.creatorBuyQuote) revert WrongLaunchValue();
        uint256 bps;
        for (uint256 i; i < p.feeConfigs.length; ++i) {
            bps += p.feeConfigs[i].bps;
        }
        if (bps != 10_000) revert FeeBpsMustSumTo10000();
        if (p.poolToken + d.amount != p.totalSupply) revert SupplyNotFullyPlaced();

        // The floor, as the live Portal states it: the seeded quote must be worth $750 x multiplier x supply / pool.
        uint256 multiplierBps = factoryEnabled[factory] ? factoryMultiplier[factory] : 10_000;
        uint256 quoteUsd = (p.poolQuote * QUOTE_PRICE_USD) / 1 ether;
        uint256 requiredUsd = (((CREATION_FLOOR_USD * multiplierBps) / 10_000) * p.totalSupply) / p.poolToken;
        if (quoteUsd < requiredUsd) revert LaunchLiquidityTooLow(quoteUsd, requiredUsd);
    }
}
