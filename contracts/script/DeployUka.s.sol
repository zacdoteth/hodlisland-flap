// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Script, console2} from "forge-std/Script.sol";
import {UkaLauncherFactory} from "src/uka/UkaLauncherFactory.sol";
import {LaunchVaultAddresses} from "src/flap/LaunchVaultAddresses.sol";

/// @notice Deploy the UKA Launcher factory. The Portal and the Guardian come from Flap's own chain registry, so
///         the same script is right on BNB Testnet (97) and BNB Chain (56) and reverts anywhere else.
///
///   forge script script/DeployUka.s.sol --rpc-url $BSC_TESTNET_RPC_URL --account uka-demo --broadcast
///
///   The factory can create nothing until Flap opens it:
///   Portal.setLauncherFactoryMultiplier(factory, multiplier, true)   (Flap's admin only)
contract DeployUka is Script {
    function run() external returns (UkaLauncherFactory factory) {
        address hub = LaunchVaultAddresses.hub();
        address guardian = LaunchVaultAddresses.guardian();

        vm.startBroadcast();
        factory = new UkaLauncherFactory(hub, guardian);
        vm.stopBroadcast();

        console2.log("chain id          ", block.chainid);
        console2.log("Portal (hub)      ", hub);
        console2.log("Guardian          ", guardian);
        console2.log("UkaLauncherFactory", address(factory));
        console2.log("beacon            ", factory.beacon());
        console2.log("implementation    ", factory.beaconImplementation());
        console2.log("Give Flap the factory address and ask them to open it on this chain.");
    }
}
