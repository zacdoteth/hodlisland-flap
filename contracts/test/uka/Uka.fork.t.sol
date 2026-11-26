// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Vm} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/token/ERC20/IERC20.sol";

import {UkaLauncher, UkaConfig} from "src/uka/UkaLauncher.sol";
import {UkaLauncherFactory} from "src/uka/UkaLauncherFactory.sol";
import {ILauncherDescription} from "src/flap/ILauncher.sol";
import {ForkBase} from "test/ForkBase.sol";

/// @notice MODE: a Launcher on its own, no Vault, against the LIVE Portal. Written in the shape of Flap's own
///         `MintLauncher.fork.t.sol`, so the two can be read side by side.
///
///   What Flap does for you: open the LauncherFactory (`setLauncherFactoryMultiplier`). What the test then runs:
///   `Portal.newLauncher` -> catch (contributions) -> the launch -> roost -> an early flight and a dawn flight ->
///   trading and tax on the real pool.
///
///   This is the test that proves the things the stand-in in `Uka.t.sol` cannot: that the live Portal accepts a
///   38.2% pool side, this Launcher's salt lock, and a tax split that sends 38.2% of the tax to the Launcher as
///   BNB for the holders (the rest deepens the pool), and that the BNB really arrives and is really paid.
abstract contract UkaFork is ForkBase {
    uint256 internal constant ROOST = 1 hours;

    function _ukaConfig(bytes32 seed) internal returns (UkaConfig memory c) {
        c.name = "Uka Example";
        c.symbol = "UKAX";
        c.meta = "bafkreig4y5nwb4izyilbbmiydumvkld446d4k7j4ohg3x3q2lfel3fo4yq";
        c.salt = _mineSalt(seed);
        c.targetRaise = 10 ether;
        c.saleDuration = 1 days;
        c.roostDuration = ROOST;
        c.walletCap = 0;
    }

    /// A new factory starts closed. Whether a closed factory can still create a Launcher is Flap's gate, and it
    /// differs by chain: BNB Chain refuses, BNB Testnet lets it through (26 Nov 2026). `Uka.Preflight.fork.t.sol`
    /// prints what the testnet does on the day, with nothing switched by the test.
    function test_01_uka_aNewFactoryStartsClosed_andMainnetRefusesIt() public {
        UkaLauncherFactory factory = new UkaLauncherFactory(portalAddr, guardian);
        bytes memory data = abi.encode(_ukaConfig("uka-unopened"));
        uint256 fee = portal.SALT_LOCK_FEE();

        (bool enabled,) = portal.launcherFactoryMultiplier(address(factory));
        assertFalse(enabled, "a new factory starts closed");

        vm.prank(creator);
        if (block.chainid == 56) {
            // Before Flap opens the factory the Portal refuses to call it.
            vm.expectRevert();
            portal.newLauncher{value: fee}(address(factory), data);
        } else {
            address launcher = portal.newLauncher{value: fee}(address(factory), data);
            assertEq(portal.getLauncher(launcher).launcherFactory, address(factory), "the testnet records it anyway");
        }
    }

    function test_02_uka_fullJourney() public {
        UkaLauncherFactory factory = new UkaLauncherFactory(portalAddr, guardian);
        _openLauncherFactory(address(factory));
        assertTrue(_paused(), "the Portal is paused, and an opened Launcher factory is what lets its launch through");

        UkaConfig memory c = _ukaConfig("uka-journey");
        vm.recordLogs();
        address launcherAddr = _newLauncher(address(factory), abi.encode(c));
        Vm.Log[] memory creation = vm.getRecordedLogs();
        UkaLauncher launcher = UkaLauncher(payable(launcherAddr));

        assertEq(portal.getLauncher(launcherAddr).launcherFactory, address(factory), "Portal recorded the Launcher");
        assertEq(launcher.creator(), creator, "creator is the wallet that called the Portal");
        assertFalse(launcher.launched());

        // Display-only surface: the v1 JSON, mirrored into the creation event, with OUR pool ratio.
        string memory d = ILauncherDescription(launcherAddr).description();
        assertEq(_launcherDescriptionFromLogs(creation, launcherAddr), d, "the event carries the Launcher's own JSON");
        _assertContains(d, '{"v":1,"name":"Uka Example","symbol":"UKAX"', "v1 JSON");
        _assertContains(d, '"poolTokenRatio":"382000000000000000"', "38.2% of the supply seeds the pool");

        // CATCH
        vm.recordLogs();
        vm.prank(alice);
        launcher.contribute{value: 4 ether}();
        assertFalse(launcher.launched(), "target not met yet");
        vm.prank(bob);
        launcher.contribute{value: 6 ether}();
        Vm.Log[] memory logs = vm.getRecordedLogs();

        assertTrue(launcher.launched(), "the contribution that met the target launched the token");
        address token = launcher.token();
        assertTrue(token.code.length > 0, "token deployed");
        assertEq(uint16(uint160(token)), 0x7777, "vanity suffix");
        assertEq(_launchedCreator(logs, token), creator, "creator extension shows the user, not the Launcher");
        assertEq(IERC20(token).balanceOf(launcherAddr), launcher.ROOST_TOKEN(), "61.8% of the supply roosts here");
        assertEq(launcher.dawnAt(), block.timestamp + ROOST);

        // ROOST, then an early flight: alice leaves a quarter of the way through the night.
        vm.warp(block.timestamp + ROOST / 4);
        uint256 aliceShare = launcher.shareOf(alice);
        assertEq(launcher.unlockedBps(), 5365, "38.20% + a quarter of the remaining 61.80%");
        vm.prank(alice);
        launcher.fly();
        assertEq(IERC20(token).balanceOf(alice), aliceShare * 5365 / 10_000, "alice keeps 53.65% of her share");
        uint256 left = aliceShare - aliceShare * 5365 / 10_000;
        assertEq(launcher.leftBehind(), left, "the rest stays for those who wait");

        // FLY at dawn: bob waited, so he receives his whole share and everything alice left.
        vm.warp(launcher.dawnAt());
        vm.prank(bob);
        launcher.fly();
        assertEq(IERC20(token).balanceOf(bob), launcher.shareOf(bob) + left, "bob: his share plus what was left");
        assertLe(IERC20(token).balanceOf(launcherAddr), 1, "nothing but rounding stays in the Launcher");

        vm.prank(bob);
        vm.expectRevert(UkaLauncher.AlreadyFlown.selector);
        launcher.fly();

        // Trading works on the real pool, and tax flows without reverting.
        assertEq(launcher.revenue(), 0, "no trade yet, no tax yet");
        _generateTaxAndDispatch(token);

        // BNB: 38.2% of that tax arrived here, and all of it belongs to the one who waited for dawn.
        uint256 arrived = launcher.revenue();
        assertGt(arrived, 0, "the Launcher's slice of the tax arrived");
        assertEq(launcherAddr.balance, arrived, "as plain BNB");
        assertEq(launcher.collectable(bob), arrived, "bob held: all of it is his");
        assertEq(launcher.collectable(alice), 0, "alice claimed early: none of it is hers");
        uint256 bobBefore = bob.balance;
        vm.prank(bob);
        launcher.collect();
        assertEq(bob.balance - bobBefore, arrived, "paid in BNB");
        vm.prank(alice);
        vm.expectRevert(UkaLauncher.NothingToCollect.selector);
        launcher.collect();
    }

    function test_03_uka_refundWhenTheTargetIsMissed() public {
        UkaLauncherFactory factory = new UkaLauncherFactory(portalAddr, guardian);
        _openLauncherFactory(address(factory));
        UkaLauncher launcher =
            UkaLauncher(payable(_newLauncher(address(factory), abi.encode(_ukaConfig("uka-refund")))));

        vm.prank(alice);
        launcher.contribute{value: 3 ether}();
        vm.warp(block.timestamp + 1 days + 1);
        vm.prank(alice);
        launcher.refund();
        assertEq(alice.balance, 30 ether, "alice got everything back");
        assertFalse(launcher.launched());
    }

    function test_04_uka_aLauncherLaunchesOnlyOnce_andReturnsTheExtra() public {
        UkaLauncherFactory factory = new UkaLauncherFactory(portalAddr, guardian);
        _openLauncherFactory(address(factory));
        UkaLauncher launcher =
            UkaLauncher(payable(_newLauncher(address(factory), abi.encode(_ukaConfig("uka-once")))));

        vm.prank(alice);
        launcher.contribute{value: 12 ether}(); // 2 BNB more than the target
        assertTrue(launcher.launched());
        assertEq(alice.balance, 20 ether, "only the target was taken");

        vm.prank(bob);
        vm.expectRevert(UkaLauncher.SaleClosed.selector);
        launcher.contribute{value: 1 ether}();
    }
}
