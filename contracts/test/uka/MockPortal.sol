// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {ERC20} from "@openzeppelin/token/ERC20/ERC20.sol";
import {IPortalTypes} from "src/flap/IPortal.sol";
import {Distribution} from "src/flap/Distribution.sol";
import {IStrategy} from "src/flap/IStrategy.sol";
import {ILauncherFactory, LauncherRecord} from "src/flap/ILauncher.sol";

contract MockToken is ERC20 {
    constructor(string memory n, string memory s, uint256 supply) ERC20(n, s) {
        _mint(msg.sender, supply);
    }
}

/// @notice A stand-in for the Direct Launch Portal, for tests that need no chain. It enforces the rules a
///         Launcher author can get wrong, as the README and the live fork tests state them:
///           - only an enabled factory can create Launchers, and the Portal records launcher -> factory;
///           - the Launcher itself must have locked the salt, with exactly the fee;
///           - the launch value must equal `poolQuote + creatorBuyQuote`;
///           - fee slots sum to 10000 bps;
///           - a Launcher launches once;
///           - the whole reserve it was approved for must be pulled in `initializeDistribution`.
///         It also remembers which address a launch named in its MARKETING fee slot, and `payTax` sends BNB
///         there the way the live tax processor's `dispatch()` does (`Uka.Payout.fork.t.sol` shows the real one).
///         It is not the Portal. The fork tests in `Uka.fork.t.sol` are what prove the real thing.
contract MockPortal {
    uint256 public constant SALT_LOCK_FEE = 0.001 ether;

    mapping(bytes32 salt => address locker) public saltLocker;
    mapping(address factory => bool) public factoryEnabled;
    mapping(address launcher => address factory) public factoryOf;
    mapping(address launcher => bool) public hasLaunched;
    /// @notice Where a launch asked for its MARKETING slice of the tax to be sent, and how much of the tax that is.
    mapping(address launcher => address recipient) public taxRecipientOf;
    mapping(address launcher => uint16 bps) public taxRecipientBps;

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
    error NoTaxRecipient();
    error TaxRecipientRefusedBnb();

    function setLauncherFactoryMultiplier(address factory, uint16, bool enabled) external {
        factoryEnabled[factory] = enabled;
    }

    function launcherFactoryMultiplier(address factory) external view returns (bool enabled, uint16 multiplierBps) {
        return (factoryEnabled[factory], 10_000);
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
    }

    function getLauncher(address launcher) external view returns (LauncherRecord memory record) {
        record.launcherFactory = factoryOf[launcher];
    }

    function launchTaxTokenV2(
        IPortalTypes.CreateTaxTokenParams calldata p,
        Distribution calldata d,
        IPortalTypes.CreatorBuyParams calldata
    ) external payable returns (address token, address pool) {
        if (factoryOf[msg.sender] == address(0)) revert NotARecordedLauncher();
        if (hasLaunched[msg.sender]) revert LauncherAlreadyLaunched();
        if (saltLocker[p.salt] != msg.sender) revert FlapSaltLockedByAnotherUser();
        if (msg.value != p.poolQuote + p.creatorBuyQuote) revert WrongLaunchValue();
        uint256 bps;
        for (uint256 i; i < p.feeConfigs.length; ++i) {
            bps += p.feeConfigs[i].bps;
            if (p.feeConfigs[i].feeType == IPortalTypes.FeeSlotType.MARKETING) {
                taxRecipientOf[msg.sender] = abi.decode(p.feeConfigs[i].configData, (address));
                taxRecipientBps[msg.sender] = p.feeConfigs[i].bps;
            }
        }
        if (bps != 10_000) revert FeeBpsMustSumTo10000();
        if (p.poolToken + d.amount != p.totalSupply) revert SupplyNotFullyPlaced();

        hasLaunched[msg.sender] = true;
        MockToken t = new MockToken(p.name, p.symbol, p.totalSupply);
        token = address(t);
        pool = address(uint160(uint256(keccak256(abi.encode(token, "pool")))));
        t.transfer(pool, p.poolToken);

        t.approve(d.strategy, d.amount);
        IStrategy(d.strategy).initializeDistribution(token, d.amount, d.configData, p.salt);
        if (t.allowance(address(this), d.strategy) != 0) revert ReserveNotPulled();
    }

    /// @notice A trade's tax slice arriving: native BNB sent to the address the launch named in its MARKETING slot.
    function payTax(address launcher) external payable {
        address to = taxRecipientOf[launcher];
        if (to == address(0)) revert NoTaxRecipient();
        (bool ok,) = to.call{value: msg.value}("");
        if (!ok) revert TaxRecipientRefusedBnb();
    }
}
