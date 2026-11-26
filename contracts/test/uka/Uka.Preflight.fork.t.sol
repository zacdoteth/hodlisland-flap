// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/token/ERC20/IERC20.sol";
import {ClonesUpgradeable} from "@openzeppelin-contracts-upgradeable/proxy/ClonesUpgradeable.sol";

import {IPortal} from "src/flap/IPortal.sol";
import {UkaLauncher, UkaConfig} from "src/uka/UkaLauncher.sol";
import {UkaLauncherFactory} from "src/uka/UkaLauncherFactory.sol";
import {ForkAddresses} from "test/ForkAddresses.sol";

/// @dev The two Portal reads the preflight needs that the example's `IPortal` subset leaves out.
interface IPortalLens {
    function version() external view returns (string memory);
    function launchQuoteConfig(uint8 kind, address quoteToken)
        external
        view
        returns (bool enabled, uint256 quotePriceUsd);
}

/// @notice PREFLIGHT. BNB Testnet exactly as it stands: nobody is pranked, nothing is opened, nothing is paused.
///
///         `Uka.fork.t.sol` stands in for Flap: it opens the factory as Flap's admin and pauses creation first.
///         This file asks the other question, the one that matters the night before a demo: what can a builder
///         do today with no help at all? It prints the Portal's live settings, the smallest target the
///         liquidity floor lets through for a 38.2% pool, and then tries the whole journey from an UNOPENED
///         factory. Nothing here is asserted about Flap's gate, because the gate is Flap's to change: the test
///         reports what it finds, and only fails if a launch the Portal accepted then pays the wrong amounts.
///
///   BSC_TESTNET_RPC_URL=... forge test --match-path "test/uka/Uka.Preflight.fork.t.sol" -vv
contract UkaPreflightForkTest is Test {
    uint256 internal constant CREATION_FLOOR_USD = 750 ether; // Flap's creation floor at a 100% pool, in USD wad
    uint256 internal constant ROOST = 1 hours;

    IPortal internal portal;
    ForkAddresses.Addrs internal a;

    address internal creator = address(uint160(0xC0DE0001));
    address internal alice = address(uint160(0xC0DE0002));
    address internal bob = address(uint160(0xC0DE0003));

    function setUp() public {
        a = ForkAddresses.bscTest();
        string memory rpcUrl = vm.envOr(a.rpcEnv, string(""));
        if (bytes(rpcUrl).length == 0) {
            vm.skip(true);
            return;
        }
        vm.createSelectFork(rpcUrl);
        require(block.chainid == a.chainId, "the RPC is not BNB Testnet");
        portal = IPortal(a.portal);
        vm.deal(creator, 10 ether);
        vm.deal(alice, 100 ether);
        vm.deal(bob, 100 ether);
    }

    /// @dev The smallest `targetRaise` the Portal's creation floor accepts for UKA's 38.2% pool at 1x.
    function _floorWei() internal view returns (uint256 floorWei, uint256 priceUsd) {
        bool quoteEnabled;
        (quoteEnabled, priceUsd) = IPortalLens(a.portal).launchQuoteConfig(0, address(0));
        require(quoteEnabled && priceUsd != 0, "native quote is not enabled on this Portal");
        uint256 floorUsd = (CREATION_FLOOR_USD * 10_000) / 3_820; // totalSupply / poolToken
        floorWei = (floorUsd * 1 ether + priceUsd - 1) / priceUsd; // round up
    }

    function _mineSalt(bytes32 seed) internal view returns (bytes32 salt) {
        for (uint256 i;; ++i) {
            assembly ("memory-safe") {
                mstore(0x00, seed)
                mstore(0x20, i)
                salt := keccak256(0x00, 0x40)
            }
            if (uint16(uint160(ClonesUpgradeable.predictDeterministicAddress(a.tokenImpl, salt, a.portal))) == 0x7777) {
                return salt;
            }
        }
    }

    function _config(bytes32 seed, uint256 target) internal view returns (UkaConfig memory c) {
        c.name = "Uka Preflight";
        c.symbol = "UKAP";
        c.meta = "";
        c.salt = _mineSalt(seed);
        c.targetRaise = target;
        c.saleDuration = 1 days;
        c.roostDuration = ROOST;
        c.walletCap = 0;
    }

    function test_preflight_testnetAsItStands() public {
        (uint256 floorWei, uint256 priceUsd) = _floorWei();
        uint256 fee = portal.SALT_LOCK_FEE();

        console2.log("Portal version          ", IPortalLens(a.portal).version());
        console2.log("creation paused         ", portal.featureFlags() & 1 != 0);
        console2.log("salt lock fee (wei)     ", fee);
        console2.log("Portal BNB price (USD)  ", priceUsd / 1 ether);
        console2.log("UKA floor target (wei)  ", floorWei);

        UkaLauncherFactory factory = new UkaLauncherFactory(a.portal, a.guardian);
        (bool enabled, uint16 multiplierBps) = portal.launcherFactoryMultiplier(address(factory));
        console2.log("factory enabled by Flap ", enabled);
        console2.log("factory multiplier bps  ", multiplierBps);

        // 1. Can an unopened factory create a Launcher at all?
        bytes memory data = abi.encode(_config("uka-preflight-floor", floorWei));
        vm.prank(creator);
        try portal.newLauncher{value: fee}(address(factory), data) returns (address launcherAddr) {
            console2.log("newLauncher, unopened   : ACCEPTED");
            _journeyAtTheFloor(UkaLauncher(payable(launcherAddr)), floorWei);
        } catch {
            console2.log("newLauncher, unopened   : REFUSED (ask Flap to open the factory)");
            return;
        }

        // 2. One wei under the floor: the launch itself must be what refuses, inside the last contribution.
        UkaConfig memory under = _config("uka-preflight-under", floorWei - 1);
        vm.prank(creator);
        UkaLauncher low = UkaLauncher(payable(portal.newLauncher{value: fee}(address(factory), abi.encode(under))));
        vm.prank(alice);
        try low.contribute{value: floorWei - 1}() {
            console2.log("one wei under the floor : LAUNCHED (the floor formula here is too strict)");
        } catch {
            console2.log("one wei under the floor : REFUSED, as the formula says");
            assertFalse(low.launched());
            assertEq(low.raised(), 0, "a refused launch leaves no contribution behind");
        }
    }

    function _journeyAtTheFloor(UkaLauncher launcher, uint256 target) internal {
        uint256 half = target / 2;
        vm.prank(alice);
        launcher.contribute{value: half}();
        vm.prank(bob);
        try launcher.contribute{value: target - half}() {
            console2.log("launch at the floor     : LAUNCHED");
        } catch (bytes memory reason) {
            console2.log("launch at the floor     : REFUSED");
            console2.logBytes(reason);
            return;
        }

        address token = launcher.token();
        console2.log("token                   ", token);
        assertEq(uint16(uint160(token)), 0x7777, "vanity suffix");
        assertEq(IERC20(token).balanceOf(address(launcher)), launcher.ROOST_TOKEN(), "61.8% roosts in the Launcher");

        // Alice flies at once and keeps the floor; Bob waits for dawn and receives everything she left.
        uint256 aliceShare = launcher.shareOf(alice);
        vm.prank(alice);
        launcher.fly();
        assertEq(IERC20(token).balanceOf(alice), (aliceShare * 3_820) / 10_000, "an instant exit keeps 38.2%");

        vm.warp(launcher.dawnAt());
        vm.prank(bob);
        launcher.fly();
        assertEq(
            IERC20(token).balanceOf(bob),
            launcher.shareOf(bob) + (aliceShare - (aliceShare * 3_820) / 10_000),
            "dawn pays the whole share plus what was left"
        );
        console2.log("early flight + dawn     : PAID AS WRITTEN");
    }
}
