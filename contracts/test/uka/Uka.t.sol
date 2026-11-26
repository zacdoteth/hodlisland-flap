// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/token/ERC20/IERC20.sol";

import {UkaLauncher, UkaConfig} from "src/uka/UkaLauncher.sol";
import {UkaLauncherFactory} from "src/uka/UkaLauncherFactory.sol";
import {LauncherFactoryBase} from "src/flap/LauncherFactoryBase.sol";
import {LauncherBase} from "src/flap/LauncherBase.sol";
import {MockPortal} from "test/uka/MockPortal.sol";

/// @notice The mechanism, with no chain: catch, roost, fly against a Portal stand-in.
///         What is proven here: the numbers of the five-row table, that the dawn split pays out everything that
///         was left behind, that splitting a stake across wallets changes nothing, and that the contract can
///         always pay. What is NOT proven here is the live Portal; that is `Uka.fork.t.sol`.
contract UkaTest is Test {
    MockPortal internal portal;
    UkaLauncherFactory internal factory;
    address internal guardian = address(uint160(0x6A4D));
    address internal creator = address(uint160(0xC0DE0001));
    uint256 internal saltCounter;

    uint256 internal constant TARGET = 10 ether;
    uint256 internal constant SALE = 1 days;
    uint256 internal constant ROOST = 1000;

    function setUp() public {
        portal = new MockPortal();
        factory = new UkaLauncherFactory(address(portal), guardian);
        portal.setLauncherFactoryMultiplier(address(factory), 10_000, true);
        vm.deal(creator, 10 ether);
    }

    // ═════════════════════════════════════════════════════════════════════════
    // Helpers
    // ═════════════════════════════════════════════════════════════════════════

    function _config(uint256 target, uint256 roost, uint256 cap) internal returns (UkaConfig memory c) {
        c.name = "Uka Example";
        c.symbol = "UKAX";
        c.meta = "bafkreig4y5nwb4izyilbbmiydumvkld446d4k7j4ohg3x3q2lfel3fo4yq";
        c.salt = keccak256(abi.encode("uka", ++saltCounter));
        c.targetRaise = target;
        c.saleDuration = SALE;
        c.roostDuration = roost;
        c.walletCap = cap;
    }

    function _hatch(uint256 target, uint256 roost, uint256 cap) internal returns (UkaLauncher) {
        bytes memory data = abi.encode(_config(target, roost, cap));
        uint256 fee = portal.SALT_LOCK_FEE();
        vm.prank(creator);
        return UkaLauncher(payable(portal.newLauncher{value: fee}(address(factory), data)));
    }

    function _who(uint256 i) internal pure returns (address) {
        return address(uint160(0xB0B00000 + i));
    }

    function _catch(UkaLauncher l, address who, uint256 amount) internal {
        vm.deal(who, who.balance + amount);
        vm.prank(who);
        l.contribute{value: amount}();
    }

    function _fly(UkaLauncher l, address who) internal returns (uint256) {
        vm.prank(who);
        return l.fly();
    }

    function _has(string memory haystack, string memory needle) internal pure returns (bool) {
        bytes memory h = bytes(haystack);
        bytes memory n = bytes(needle);
        if (n.length == 0 || n.length > h.length) return false;
        for (uint256 i; i <= h.length - n.length; ++i) {
            bool matched = true;
            for (uint256 j; j < n.length; ++j) {
                if (h[i + j] != n[j]) {
                    matched = false;
                    break;
                }
            }
            if (matched) return true;
        }
        return false;
    }

    // ═════════════════════════════════════════════════════════════════════════
    // The mechanism
    // ═════════════════════════════════════════════════════════════════════════

    /// Five equal wallets. Four leave at 0%, 25%, 50% and 75% of the roost, one waits for dawn.
    /// They keep 38.20%, 53.65%, 69.10%, 84.55% and 254.50% of a share, and nothing is left in the contract.
    function test_theFiveRows() public {
        UkaLauncher l = _hatch(TARGET, ROOST, 0);
        for (uint256 i; i < 5; ++i) {
            _catch(l, _who(i), 2 ether);
        }
        assertTrue(l.launched(), "the catch that met the target launched the token");
        IERC20 token = IERC20(l.token());
        uint256 t0 = l.launchedAt();
        uint256 share = l.ROOST_TOKEN() / 5;
        assertEq(share, 123_600 ether);
        assertEq(l.shareOf(_who(0)), share);
        assertEq(l.dawnAt(), t0 + ROOST);

        assertEq(_fly(l, _who(0)), share * 3820 / 10_000, "left at once: 38.20%");
        vm.warp(t0 + 250);
        assertEq(l.unlockedBps(), 5365);
        assertEq(_fly(l, _who(1)), share * 5365 / 10_000, "left at 25% of the roost: 53.65%");
        vm.warp(t0 + 500);
        assertEq(_fly(l, _who(2)), share * 6910 / 10_000, "left at 50%: 69.10%");
        vm.warp(t0 + 750);
        assertEq(_fly(l, _who(3)), share * 8455 / 10_000, "left at 75%: 84.55%");

        assertEq(l.flyAtDawn(_who(4)), share * 25_450 / 10_000, "the preview already shows what dawn will pay");
        vm.warp(t0 + ROOST);
        assertEq(l.unlockedBps(), 10_000);
        assertEq(_fly(l, _who(4)), share * 25_450 / 10_000, "waited for dawn: 254.50%");

        assertEq(token.balanceOf(_who(0)), 47_215.2 ether);
        assertEq(token.balanceOf(_who(4)), 314_562 ether);
        assertEq(token.balanceOf(address(l)), 0, "everything that was held has been paid out");
    }

    /// What is left behind is split by contribution among those still roosting at dawn.
    function test_dawnSplitsByContribution() public {
        UkaLauncher l = _hatch(TARGET, ROOST, 0);
        address a = _who(1);
        address b = _who(2);
        address c = _who(3);
        _catch(l, a, 2 ether);
        _catch(l, b, 3 ether);
        _catch(l, c, 5 ether);
        IERC20 token = IERC20(l.token());

        uint256 before_ = l.flyAtDawn(a);
        uint256 got = _fly(l, b); // b leaves at once
        assertEq(got, l.shareOf(b) * 3820 / 10_000);
        assertEq(l.leftBehind(), l.shareOf(b) - got);
        assertEq(l.roosting(), 7 ether, "b's 3 BNB no longer roosts");
        assertGt(l.flyAtDawn(a), before_, "someone leaving early raises what dawn pays the rest");

        vm.warp(l.dawnAt() + 1 hours); // dawn has no deadline: late is the same as on time
        uint256 left = l.leftBehind();
        assertEq(_fly(l, a), l.shareOf(a) + left * 2 / 7, "a: own share plus 2/7 of what was left");
        assertTrue(l.dawnSealed());
        assertEq(_fly(l, c), l.shareOf(c) + left * 5 / 7, "c: own share plus 5/7 of what was left");
        assertLe(token.balanceOf(address(l)), 2, "at most a wei of rounding per dawn flyer stays behind");
    }

    function test_previewsMatchWhatFlyPays() public {
        UkaLauncher l = _hatch(TARGET, ROOST, 0);
        _catch(l, _who(1), 4 ether);
        _catch(l, _who(2), 6 ether);
        assertEq(l.flyNow(_who(3)), 0, "a stranger has nothing to fly");

        vm.warp(l.launchedAt() + 333);
        uint256 preview = l.flyNow(_who(1));
        assertEq(_fly(l, _who(1)), preview);
        assertEq(l.flyNow(_who(1)), 0, "flown accounts preview zero");

        vm.warp(l.dawnAt());
        preview = l.flyNow(_who(2));
        assertEq(preview, l.flyAtDawn(_who(2)));
        assertEq(_fly(l, _who(2)), preview);
    }

    /// One wallet or twelve: the same stake, leaving at the same moment, receives the same tokens.
    /// This is the property the "forfeits pay at dawn" rule exists for.
    struct Split {
        UkaLauncher one; // the stake in one wallet
        UkaLauncher many; // the same stake cut into k wallets
        uint256 k;
        uint256 stake;
        uint256 t0;
        uint256 whenWhale; // >= ROOST means dawn
        uint256 whenOther;
        uint256 oneWallet;
        uint256 manyWallets;
        uint256 otherOne;
        uint256 otherMany;
    }

    address internal constant WHALE = address(uint160(0xB0B01000));
    address internal constant OTHER = address(uint160(0xB0B02000));

    function testFuzz_splittingAStakeChangesNothing(uint256 stake, uint8 pieces, uint16 exitAt, uint16 otherExitAt)
        public
    {
        Split memory s;
        s.stake = bound(stake, 0.01 ether, 9.99 ether);
        s.k = bound(pieces, 2, 12);
        s.whenWhale = bound(exitAt, 0, ROOST + 200);
        s.whenOther = bound(otherExitAt, 0, ROOST + 200);
        s.one = _hatch(TARGET, ROOST, 0);
        s.many = _hatch(TARGET, ROOST, 0);

        // One other holder in both worlds, so there is always someone to pay or be paid.
        _catch(s.one, WHALE, s.stake);
        _catch(s.one, OTHER, TARGET - s.stake);
        uint256 piece = s.stake / s.k;
        for (uint256 i; i < s.k; ++i) {
            _catch(s.many, _who(3000 + i), i == s.k - 1 ? s.stake - piece * (s.k - 1) : piece);
        }
        _catch(s.many, OTHER, TARGET - s.stake);
        assertEq(s.one.launchedAt(), s.many.launchedAt());
        s.t0 = s.one.launchedAt();

        // Play both worlds in the same order of time.
        if (s.whenOther < s.whenWhale) _otherFlies(s);
        _whaleFlies(s);
        if (s.whenOther >= s.whenWhale) _otherFlies(s);

        // Rounding only: each wallet can lose under a wei on its share and under a wei on its dawn bonus.
        assertApproxEqAbs(s.manyWallets, s.oneWallet, 4 * s.k, "splitting changed what the stake receives");
        assertApproxEqAbs(s.otherMany, s.otherOne, 4 * s.k, "splitting changed what the other holder receives");
        assertLe(s.manyWallets, s.oneWallet + 1, "splitting never pays more than a wei extra");
    }

    function _otherFlies(Split memory s) internal {
        vm.warp(s.t0 + s.whenOther);
        s.otherOne = _fly(s.one, OTHER);
        s.otherMany = _fly(s.many, OTHER);
    }

    function _whaleFlies(Split memory s) internal {
        vm.warp(s.t0 + s.whenWhale);
        s.oneWallet = _fly(s.one, WHALE);
        for (uint256 i; i < s.k; ++i) {
            s.manyWallets += _fly(s.many, _who(3000 + i));
        }
    }

    /// Any crowd, any order of leaving: the contract can always pay, never pays out more than it was handed,
    /// and if anyone waits for dawn, all but a few wei of the 61.8% ends up with contributors.
    struct Crowd {
        UkaLauncher l;
        IERC20 token;
        uint256 n;
        uint256 t0;
        uint256 held;
        uint256 paid;
        uint256 dawnFlyers;
        uint256[] when;
        bool[] done;
    }

    function testFuzz_alwaysSolvent(uint256 seed, uint8 crowd) public {
        Crowd memory c;
        c.n = bound(crowd, 2, 24);
        c.l = _hatch(TARGET, ROOST, 0);
        c.when = new uint256[](c.n);
        c.done = new bool[](c.n);
        uint256 left = TARGET;
        for (uint256 i; i < c.n; ++i) {
            seed = uint256(keccak256(abi.encode(seed, i)));
            uint256 amount = i == c.n - 1 ? left : bound(seed, 1, left - (c.n - 1 - i));
            left -= amount;
            _catch(c.l, _who(i), amount);
            // about a third wait for dawn; the rest leave somewhere in the night
            c.when[i] = (seed >> 128) % 3 == 0 ? ROOST + (seed >> 200) % 500 : (seed >> 64) % ROOST;
        }
        assertTrue(c.l.launched());
        c.token = IERC20(c.l.token());
        c.t0 = c.l.launchedAt();
        c.held = c.l.ROOST_TOKEN();
        assertEq(c.token.balanceOf(address(c.l)), c.held);

        for (uint256 round; round < c.n; ++round) {
            _nextFlies(c);
        }

        assertLe(c.paid, c.held, "paid out more than it was handed");
        assertEq(c.token.balanceOf(address(c.l)), c.held - c.paid, "the books and the balance agree");
        if (c.dawnFlyers > 0) {
            assertLe(c.held - c.paid, 2 * c.n, "only rounding stays behind once someone has seen dawn");
        }
    }

    /// @dev The account with the earliest remaining exit time flies.
    function _nextFlies(Crowd memory c) internal {
        uint256 pick = type(uint256).max;
        for (uint256 i; i < c.n; ++i) {
            if (!c.done[i] && (pick == type(uint256).max || c.when[i] < c.when[pick])) pick = i;
        }
        c.done[pick] = true;
        address who = _who(pick);
        vm.warp(c.t0 + c.when[pick]);
        uint256 preview = c.l.flyNow(who);
        uint256 got = _fly(c.l, who);
        assertEq(got, preview, "the preview is what fly pays");
        assertGe(got, c.l.shareOf(who) * 3820 / 10_000, "nobody receives less than the floor");
        c.paid += got;
        if (c.when[pick] >= ROOST) ++c.dawnFlyers;
    }

    // ═════════════════════════════════════════════════════════════════════════
    // The round
    // ═════════════════════════════════════════════════════════════════════════

    function test_onlyTheRemainderIsTaken_theRestComesBack() public {
        UkaLauncher l = _hatch(TARGET, ROOST, 0);
        _catch(l, _who(1), 7 ether);
        assertEq(l.remaining(), 3 ether);

        address last = _who(2);
        vm.deal(last, 5 ether);
        vm.prank(last);
        l.contribute{value: 5 ether}(); // 2 BNB too many
        assertTrue(l.launched());
        assertEq(l.contributions(last), 3 ether);
        assertEq(last.balance, 2 ether, "the extra came straight back");
        assertEq(address(l).balance, 0, "the whole raise went to the pool");
        assertEq(address(portal).balance, TARGET + portal.SALT_LOCK_FEE());

        vm.deal(last, 1 ether);
        vm.prank(last);
        vm.expectRevert(UkaLauncher.SaleClosed.selector);
        l.contribute{value: 1 ether}();
    }

    function test_walletCap() public {
        UkaLauncher l = _hatch(TARGET, ROOST, 4 ether);
        address a = _who(1);
        vm.deal(a, 10 ether);
        vm.prank(a);
        l.contribute{value: 6 ether}();
        assertEq(l.contributions(a), 4 ether, "capped");
        assertEq(a.balance, 6 ether);
        vm.prank(a);
        vm.expectRevert(UkaLauncher.ZeroContribution.selector);
        l.contribute{value: 1 ether}();
    }

    function test_refundWhenTheTargetIsMissed() public {
        UkaLauncher l = _hatch(TARGET, ROOST, 0);
        address a = _who(1);
        _catch(l, a, 3 ether);

        vm.prank(a);
        vm.expectRevert(UkaLauncher.RefundUnavailable.selector);
        l.refund(); // the window is still open

        vm.warp(block.timestamp + SALE);
        vm.deal(_who(2), 1 ether);
        vm.prank(_who(2));
        vm.expectRevert(UkaLauncher.SaleClosed.selector);
        l.contribute{value: 1 ether}();

        vm.prank(a);
        l.refund();
        assertEq(a.balance, 3 ether, "everything came back");
        assertEq(l.raised(), 0);
        vm.prank(a);
        vm.expectRevert(UkaLauncher.NothingToRefund.selector);
        l.refund();
        vm.prank(a);
        vm.expectRevert(UkaLauncher.NotLaunched.selector);
        l.fly();
    }

    function test_oneFlightEach_andNoneForStrangers() public {
        UkaLauncher l = _hatch(TARGET, ROOST, 0);
        _catch(l, _who(1), 10 ether);
        _fly(l, _who(1));
        vm.prank(_who(1));
        vm.expectRevert(UkaLauncher.AlreadyFlown.selector);
        l.fly();
        vm.prank(_who(2));
        vm.expectRevert(UkaLauncher.NothingToFly.selector);
        l.fly();
        vm.prank(_who(1));
        vm.expectRevert(UkaLauncher.RefundUnavailable.selector);
        l.refund();
    }

    // ═════════════════════════════════════════════════════════════════════════
    // The Portal-facing surface
    // ═════════════════════════════════════════════════════════════════════════

    function test_anUnopenedFactoryCannotHatch() public {
        UkaLauncherFactory closed = new UkaLauncherFactory(address(portal), guardian);
        bytes memory data = abi.encode(_config(TARGET, ROOST, 0));
        vm.prank(creator);
        vm.expectRevert(MockPortal.FactoryDisabled.selector);
        portal.newLauncher{value: 0.001 ether}(address(closed), data);
    }

    function test_onlyThePortalReachesTheFactoryAndTheCallback() public {
        bytes memory data = abi.encode(_config(TARGET, ROOST, 0));
        vm.expectRevert(abi.encodeWithSelector(LauncherFactoryBase.NotHub.selector, address(this)));
        factory.newLauncher(creator, data);

        UkaLauncher l = _hatch(TARGET, ROOST, 0);
        uint256 reserve = l.ROOST_TOKEN(); // read first: expectRevert applies to the very next call
        vm.expectRevert(abi.encodeWithSelector(LauncherBase.NotHub.selector, address(this)));
        l.initializeDistribution(address(1), reserve, "", bytes32(0));
        vm.prank(address(portal));
        vm.expectRevert(UkaLauncher.UnauthorizedDistribution.selector);
        l.initializeDistribution(address(1), reserve, "", bytes32(0));

        assertEq(portal.getLauncher(address(l)).launcherFactory, address(factory));
        assertEq(l.creator(), creator);
        assertEq(portal.saltLocker(l.launchSalt()), address(l), "the Launcher locked its own salt");
    }

    function test_factoryRejectsWhatIsOutOfBounds() public {
        uint256 fee = portal.SALT_LOCK_FEE();
        UkaConfig memory c = _config(TARGET, ROOST, 0);

        c.targetRaise = 0.009 ether;
        _expectHatchRevert(c, fee, abi.encodeWithSelector(UkaLauncherFactory.TargetOutOfRange.selector, 0.009 ether));
        c.targetRaise = TARGET;
        c.roostDuration = 59;
        _expectHatchRevert(c, fee, abi.encodeWithSelector(UkaLauncherFactory.RoostDurationOutOfRange.selector, 59));
        c.roostDuration = ROOST;
        c.saleDuration = 31 days;
        _expectHatchRevert(c, fee, abi.encodeWithSelector(UkaLauncherFactory.SaleDurationOutOfRange.selector, 31 days));
        c.saleDuration = SALE;
        c.walletCap = TARGET + 1;
        _expectHatchRevert(c, fee, abi.encodeWithSelector(UkaLauncherFactory.WalletCapOutOfRange.selector, TARGET + 1));
        c.walletCap = 0;
        c.symbol = "";
        _expectHatchRevert(c, fee, abi.encodeWithSelector(UkaLauncherFactory.EmptyField.selector));
        c.symbol = "UKAX";

        // trailing bytes are not ignored
        bytes memory padded = abi.encodePacked(abi.encode(c), uint256(1));
        vm.prank(creator);
        vm.expectRevert(UkaLauncherFactory.InvalidData.selector);
        portal.newLauncher{value: fee}(address(factory), padded);

        // the wrong fee never reaches the salt lock
        vm.prank(creator);
        vm.expectRevert(UkaLauncher.InvalidConfig.selector);
        portal.newLauncher{value: fee + 1}(address(factory), abi.encode(c));
    }

    function _expectHatchRevert(UkaConfig memory c, uint256 fee, bytes memory err) internal {
        vm.prank(creator);
        vm.expectRevert(err);
        portal.newLauncher{value: fee}(address(factory), abi.encode(c));
    }

    function test_onlyTheGuardianUpgrades() public {
        address impl = address(new UkaLauncher());
        vm.expectRevert(abi.encodeWithSelector(LauncherFactoryBase.NotGuardian.selector, address(this)));
        factory.upgradeVaultImplementation(impl);
        vm.prank(guardian);
        factory.upgradeVaultImplementation(impl);
        assertEq(factory.beaconImplementation(), impl);
        assertEq(factory.factorySpecVersion(), "lf-v1");
        assertEq(factory.launcherDataSchema().fields.length, 8);
    }

    function test_descriptionIsTheV1JsonAndFitsThePortalsRead() public {
        UkaLauncher l = _hatch(TARGET, ROOST, 0);
        string memory d = l.description();
        assertLt(bytes(d).length, 4096, "the Portal reads at most 4096 bytes");
        assertTrue(_has(d, '{"v":1,"name":"Uka Example","symbol":"UKAX"'));
        assertTrue(_has(d, '"quoteToken":"0x0000000000000000000000000000000000000000"'));
        assertTrue(_has(d, '"targetRaise":"10000000000000000000"'));
        assertTrue(_has(d, '"poolTokenRatio":"382000000000000000"'), "38.2% of the supply seeds the pool");
        vm.parseJson(d); // reverts if it is not valid JSON
    }
}
