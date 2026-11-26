// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console2} from "forge-std/Script.sol";
import {ClonesUpgradeable} from "@openzeppelin-contracts-upgradeable/proxy/ClonesUpgradeable.sol";
import {IPortal} from "src/flap/IPortal.sol";
import {LaunchVaultAddresses} from "src/flap/LaunchVaultAddresses.sol";
import {UkaConfig} from "src/uka/UkaLauncher.sol";

/// @notice Hatch one launch through an OPENED UkaLauncherFactory: mine the vanity salt, then call
///         `Portal.newLauncher`. Everything comes from the environment, so nothing about a launch is in git.
///
///   UKA_FACTORY=0x...  UKA_NAME="Imo"  UKA_SYMBOL=IMO  UKA_META=<metadata uri>
///   UKA_TARGET_WEI=...  UKA_SALE_SECONDS=...  UKA_ROOST_SECONDS=...  UKA_CAP_WEI=0
///   forge script script/HatchUka.s.sol --rpc-url $BSC_TESTNET_RPC_URL --account uka-demo --broadcast
contract HatchUka is Script {
    /// @dev The tax token implementation the Portal clones; the same on BNB Chain and BNB Testnet.
    address internal constant TOKEN_IMPL = 0x7777c57ff7dc441c1715b2e36fa581c48B782222;

    function run() external returns (address launcher) {
        address hub = LaunchVaultAddresses.hub();
        address factory = vm.envAddress("UKA_FACTORY");

        UkaConfig memory c;
        c.name = vm.envString("UKA_NAME");
        c.symbol = vm.envString("UKA_SYMBOL");
        c.meta = vm.envOr("UKA_META", string(""));
        c.targetRaise = vm.envUint("UKA_TARGET_WEI");
        c.saleDuration = vm.envUint("UKA_SALE_SECONDS");
        c.roostDuration = vm.envUint("UKA_ROOST_SECONDS");
        c.walletCap = vm.envOr("UKA_CAP_WEI", uint256(0));
        c.salt = _mineSalt(hub, keccak256(abi.encode(factory, c.name, c.symbol, block.timestamp)));

        (bool enabled, uint16 multiplierBps) = IPortal(hub).launcherFactoryMultiplier(factory);
        require(enabled, "Flap has not opened this factory on this chain yet");
        uint256 fee = IPortal(hub).SALT_LOCK_FEE();

        vm.startBroadcast();
        launcher = IPortal(hub).newLauncher{value: fee}(factory, abi.encode(c));
        vm.stopBroadcast();

        console2.log("launcher (the meadow)", launcher);
        console2.log("token will be        ", ClonesUpgradeable.predictDeterministicAddress(TOKEN_IMPL, c.salt, hub));
        console2.log("factory multiplier   ", multiplierBps);
        console2.log("salt lock fee (wei)  ", fee);
    }

    /// @dev A salt whose predicted token address ends in 0x7777, which the Portal requires of every launch.
    ///      Hashed in scratch space so the search does not grow memory.
    function _mineSalt(address hub, bytes32 seed) internal pure returns (bytes32 salt) {
        for (uint256 i;; ++i) {
            assembly ("memory-safe") {
                mstore(0x00, seed)
                mstore(0x20, i)
                salt := keccak256(0x00, 0x40)
            }
            if (uint16(uint160(ClonesUpgradeable.predictDeterministicAddress(TOKEN_IMPL, salt, hub))) == 0x7777) {
                return salt;
            }
        }
    }
}
