// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import {LibClone} from "solady/utils/LibClone.sol";
import {UpgradeableBeacon} from "solady/utils/UpgradeableBeacon.sol";
import {LauncherFactoryBase} from "src/flap/LauncherFactoryBase.sol";
import {LauncherDataSchema, FieldDescriptor} from "src/flap/IVaultSchemas.sol";
import {UkaLauncher, UkaConfig} from "./UkaLauncher.sol";

/// @title UkaLauncherFactory
/// @notice Launcher factory for `UkaLauncher`: one launch ("one species") per call.
///
///         What it does, following Flap's reference factories:
///           1. accepts calls only from the Portal (`onlyHub`, applied by the base);
///           2. decodes its own `data` layout (`UkaConfig`), rejects anything out of bounds, and deploys one
///              Launcher per call as an ERC1967 beacon proxy at an address fixed by `(beacon, config.salt)`;
///           3. hands the Launcher the salt-lock fee, so the Launcher locks the salt itself;
///           4. exposes a Guardian-only upgrade path for the Launcher implementation.
///
///         Nothing is defaulted. A config outside the bounds below is rejected, never corrected.
///         There is no owner, pause, fee withdrawal or allowlist. The factory computes no multiplier: Flap
///         enables it on the Portal with `setLauncherFactoryMultiplier(factory, multiplier, enabled)`.
contract UkaLauncherFactory is LauncherFactoryBase {
    /// @notice The Pool Launch Portal this factory deploys Launchers for.
    address public immutable hub;
    /// @notice The only account allowed to upgrade the Launcher implementation.
    address public immutable guardian;
    /// @notice The solady `UpgradeableBeacon` every Launcher proxy points at.
    address public immutable beacon;

    uint256 public constant MIN_TARGET = 0.01 ether;
    uint256 public constant MAX_TARGET = 10_000 ether;
    uint256 public constant MAX_SALE_DURATION = 30 days;
    uint256 public constant MIN_ROOST_DURATION = 1 minutes;
    uint256 public constant MAX_ROOST_DURATION = 30 days;

    event UkaLauncherCreated(
        address indexed factory, address indexed launcher, address indexed creator, bytes32 launchSalt
    );
    event FlapLauncherImplementationUpgraded(address implementation);

    error ZeroAddress();
    error InvalidData();
    error EmptyField();
    error TargetOutOfRange(uint256 got);
    error SaleDurationOutOfRange(uint256 got);
    error RoostDurationOutOfRange(uint256 got);
    error WalletCapOutOfRange(uint256 got);

    constructor(address hub_, address guardian_) {
        if (hub_ == address(0) || guardian_ == address(0)) revert ZeroAddress();
        hub = hub_;
        guardian = guardian_;
        beacon = address(new UpgradeableBeacon(address(this), address(new UkaLauncher())));
    }

    function _getHub() internal view override returns (address) {
        return hub;
    }

    function _getGuardian() internal view override returns (address) {
        return guardian;
    }

    /// @inheritdoc LauncherFactoryBase
    /// @dev `msg.value` (the salt-lock fee) is forwarded to the Launcher, which pays the Portal itself so the
    ///      lock is recorded against the Launcher and not against this factory.
    function _newLauncher(address creator, bytes calldata data) internal override returns (address launcher) {
        // `abi.decode` ignores trailing bytes, so insist on the exact canonical encoding.
        UkaConfig memory c = abi.decode(data, (UkaConfig));
        if (keccak256(abi.encode(c)) != keccak256(data)) revert InvalidData();

        if (bytes(c.name).length == 0 || bytes(c.symbol).length == 0 || c.salt == bytes32(0)) revert EmptyField();
        if (c.targetRaise < MIN_TARGET || c.targetRaise > MAX_TARGET) revert TargetOutOfRange(c.targetRaise);
        if (c.saleDuration == 0 || c.saleDuration > MAX_SALE_DURATION) revert SaleDurationOutOfRange(c.saleDuration);
        if (c.roostDuration < MIN_ROOST_DURATION || c.roostDuration > MAX_ROOST_DURATION) {
            revert RoostDurationOutOfRange(c.roostDuration);
        }
        // A cap above the target is the same as no cap; say so with 0 instead.
        if (c.walletCap > c.targetRaise) revert WalletCapOutOfRange(c.walletCap);

        launcher = LibClone.deployDeterministicERC1967BeaconProxy(beacon, c.salt);
        UkaLauncher(payable(launcher)).initialize{value: msg.value}(hub, creator, c);

        emit UkaLauncherCreated(address(this), launcher, creator, c.salt);
    }

    /// @inheritdoc LauncherFactoryBase
    /// @dev Retargets the beacon. Existing Launchers keep their address and storage; only the code they run
    ///      changes.
    function upgradeVaultImplementation(address newImplementation) external override onlyGuardian {
        UpgradeableBeacon(beacon).upgradeTo(newImplementation);
        emit FlapLauncherImplementationUpgraded(newImplementation);
    }

    /// @notice The implementation every Launcher of this factory currently delegates to.
    function beaconImplementation() external view returns (address) {
        return UpgradeableBeacon(beacon).implementation();
    }

    /// @inheritdoc LauncherFactoryBase
    function launcherDataSchema() external pure override returns (LauncherDataSchema memory schema) {
        schema.description =
            "UKA: paper hands pay diamond hands. BNB is collected until the target is met. The raise and 38.2% of the supply then seed the pool; the other 61.8% is held for the buyers. Each share unlocks in a straight line, starting at 38.2%. Claim early and you receive what has unlocked; the rest is split among everyone who holds to the end, and so is 38.2% of the trading tax, paid in BNB. If the target is missed, contributions are refunded.";
        schema.isArray = false;

        FieldDescriptor[] memory f = new FieldDescriptor[](8);
        f[0] = FieldDescriptor("name", "string", "Token name", 0);
        f[1] = FieldDescriptor("symbol", "string", "Token symbol", 0);
        f[2] = FieldDescriptor("meta", "string", "Metadata URI", 0);
        f[3] = FieldDescriptor("salt", "bytes32", "CREATE2 salt; vanity-mined so the token address ends in 0x7777", 0);
        f[4] = FieldDescriptor(
            "targetRaise", "uint256", "BNB target that must be reached before the launch (0.01 to 10000)", 18
        );
        f[5] = FieldDescriptor("saleDuration", "uint256", "Contribution window in seconds (max 30 days)", 0);
        f[6] = FieldDescriptor(
            "roostDuration",
            "uint256",
            "Seconds from the launch to dawn; shares unlock over it (1 minute to 30 days)",
            0
        );
        f[7] = FieldDescriptor("walletCap", "uint256", "Most BNB one wallet may contribute; 0 for no cap", 18);
        schema.fields = f;
    }
}
