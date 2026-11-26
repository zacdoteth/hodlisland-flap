// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/token/ERC20/IERC20.sol";

import {UkaLauncher, UkaConfig} from "src/uka/UkaLauncher.sol";
import {UkaLauncherFactory} from "src/uka/UkaLauncherFactory.sol";
import {MockPortal} from "test/uka/MockPortal.sol";

/// @dev A holder that is a contract and cannot be sent BNB.
contract Stubborn {
    function join(UkaLauncher l) external payable {
        l.contribute{value: msg.value}();
    }

    function claim(UkaLauncher l) external returns (uint256) {
        return l.fly();
    }
}

/// @dev A holder that, every time it is paid, tries to be paid again.
contract Greedy {
    UkaLauncher internal l;
    uint256 public tries;

    function join(UkaLauncher l_) external payable {
        l = l_;
        l_.contribute{value: msg.value}();
    }

    function claim() external {
        l.fly();
    }

    function collect() external {
        l.collect();
    }

    receive() external payable {
        if (tries++ < 4) {
            try l.collect() {} catch {}
            try l.fly() {} catch {}
        }
    }
}

/// @notice The BNB side of the mechanism, with no chain.
///
///         38.2% of the trading tax is sent to the Launcher as BNB. Everyone who holds to the unlock ("dawn")
///         splits all of it by contribution, for as long as it keeps arriving. Whoever claimed early gets none.
///
///         What is proven here: who is paid and how much, that an early claim forfeits it, that it can always be
///         paid and never more than arrived, that splitting a stake across wallets changes nothing, and that
///         nothing about BNB can stop a holder from receiving their tokens.
///         What is NOT proven here is that the live Portal really sends that slice: `Uka.Payout.fork.t.sol`.
contract UkaPayoutTest is Test {
    MockPortal internal portal;
    UkaLauncherFactory internal factory;
    address internal guardian = address(uint160(0x6A4D));
    address internal creator = address(uint160(0xC0DE0001));
    uint256 internal saltCounter;

    uint256 internal constant TARGET = 10 ether;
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

    function _hatch() internal returns (UkaLauncher) {
        UkaConfig memory c;
        c.name = "Uka Payout";
        c.symbol = "UKAP";
        c.salt = keccak256(abi.encode("uka-payout", ++saltCounter));
        c.targetRaise = TARGET;
        c.saleDuration = 1 days;
        c.roostDuration = ROOST;
        uint256 fee = portal.SALT_LOCK_FEE();
        vm.prank(creator);
        return UkaLauncher(payable(portal.newLauncher{value: fee}(address(factory), abi.encode(c))));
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

    /// @dev A trade's tax slice arrives at the Launcher, the way the tax processor sends it.
    function _tax(UkaLauncher l, uint256 amount) internal {
        vm.deal(address(this), amount);
        portal.payTax{value: amount}(address(l));
    }

    function _collect(UkaLauncher l, address who) internal returns (uint256) {
        vm.prank(who);
        return l.collect();
    }

    /// @dev a, b and c put in 2, 3 and 5 BNB: the round is full and the token is launched.
    function _abc() internal returns (UkaLauncher l, address a, address b, address c) {
        l = _hatch();
        (a, b, c) = (_who(1), _who(2), _who(3));
        _catch(l, a, 2 ether);
        _catch(l, b, 3 ether);
        _catch(l, c, 5 ether);
        assertTrue(l.launched());
    }

    // ═════════════════════════════════════════════════════════════════════════
    // Where the tax goes
    // ═════════════════════════════════════════════════════════════════════════

    function test_theLaunchSends382PercentOfTheTaxToTheLauncher() public {
        (UkaLauncher l,,,) = _abc();
        assertEq(portal.taxRecipientOf(address(l)), address(l), "the Launcher names itself, and nobody else");
        assertEq(portal.taxRecipientBps(address(l)), 3820, "38.2% of the tax");
    }

    function test_revenueIsEveryWeiOfTaxThatArrived() public {
        (UkaLauncher l,,,) = _abc();
        assertEq(l.revenue(), 0);
        _tax(l, 0.3 ether);
        _tax(l, 0.2 ether);
        assertEq(l.revenue(), 0.5 ether);
    }

    function test_presaleMoneyIsNeverRevenue() public {
        UkaLauncher l = _hatch();
        _catch(l, _who(1), 4 ether);
        assertEq(address(l).balance, 4 ether, "the round's BNB is held here until it fills");
        assertEq(l.revenue(), 0, "and none of it is anybody's payout");
    }

    // ═════════════════════════════════════════════════════════════════════════
    // Who is paid
    // ═════════════════════════════════════════════════════════════════════════

    /// a claims early; b and c hold. One BNB of tax arrives. b and c split all of it, 3 to 5.
    function test_thoseWhoHoldSplitTheBnbByContribution() public {
        (UkaLauncher l, address a, address b, address c) = _abc();
        uint256 t0 = l.launchedAt();
        _tax(l, 0.4 ether);
        vm.warp(t0 + 300);
        _fly(l, a);
        _tax(l, 0.6 ether);

        vm.warp(t0 + ROOST);
        assertEq(l.collectable(b), 1 ether * 3 / 8);
        assertEq(l.collectable(c), 1 ether * 5 / 8);

        uint256 before_ = b.balance;
        assertEq(_collect(l, b), 0.375 ether);
        assertEq(b.balance - before_, 0.375 ether, "it arrives as BNB");
        assertEq(_collect(l, c), 0.625 ether);
        assertEq(address(l).balance, 0, "all of it went to the two who held");
    }

    function test_anEarlyClaimForfeitsTheBnbToo() public {
        (UkaLauncher l, address a,,) = _abc();
        uint256 t0 = l.launchedAt();
        _tax(l, 1 ether);
        vm.warp(t0 + 300);
        uint256 before_ = a.balance;
        _fly(l, a);
        assertEq(a.balance, before_, "an early claim is paid in tokens only");
        assertTrue(l.flewEarly(a));

        vm.warp(t0 + ROOST);
        _tax(l, 1 ether);
        assertEq(l.collectable(a), 0);
        vm.prank(a);
        vm.expectRevert(UkaLauncher.NothingToCollect.selector);
        l.collect();
    }

    function test_nothingCanBeCollectedBeforeTheUnlock() public {
        (UkaLauncher l,, address b,) = _abc();
        _tax(l, 1 ether);
        vm.warp(l.launchedAt() + ROOST - 1);
        assertEq(l.collectable(b), 0, "the split is not final until nobody can leave early any more");
        vm.prank(b);
        vm.expectRevert(UkaLauncher.NotDawnYet.selector);
        l.collect();
    }

    /// While the unlock runs, the page can already show a holder what the unlock would pay them in BNB.
    function test_thePreviewShowsWhatHoldingWouldPay() public {
        (UkaLauncher l, address a, address b,) = _abc();
        _tax(l, 1 ether);
        assertEq(l.bnbAtDawn(b), 0.3 ether, "3 of 10 while everyone is still in");
        vm.warp(l.launchedAt() + 300);
        _fly(l, a);
        assertEq(l.bnbAtDawn(b), 0.375 ether, "3 of 8 once a has left: an early claim raises it");
        assertEq(l.bnbAtDawn(a), 0);
    }

    function test_claimingAtTheUnlockPaysTheBnbInTheSamePress() public {
        (UkaLauncher l,, address b,) = _abc();
        _tax(l, 1 ether);
        vm.warp(l.launchedAt() + ROOST);
        uint256 before_ = b.balance;
        uint256 tokens = _fly(l, b);
        assertEq(IERC20(l.token()).balanceOf(b), tokens);
        assertEq(b.balance - before_, 0.3 ether, "tokens and BNB, one transaction");
        assertEq(l.collectable(b), 0);
        assertEq(l.collected(b), 0.3 ether);
    }

    /// The tax runs for thirty days. Whoever held keeps being paid from it after they have claimed their tokens.
    function test_bnbThatArrivesLaterIsStillTheirs() public {
        (UkaLauncher l,, address b, address c) = _abc();
        _tax(l, 1 ether);
        vm.warp(l.launchedAt() + ROOST);
        _fly(l, b);
        _fly(l, c);

        vm.warp(block.timestamp + 5 days);
        _tax(l, 2 ether);
        assertEq(l.collectable(b), 0.6 ether);
        assertEq(_collect(l, b), 0.6 ether);
        assertEq(l.collected(b), 0.9 ether, "3 of 10 of all 3 BNB");
        assertEq(_collect(l, c), 1 ether);
        assertEq(l.collected(c), 1.5 ether);
    }

    function test_collectingFirstAndClaimingLaterPaysOnce() public {
        (UkaLauncher l,, address b,) = _abc();
        _tax(l, 1 ether);
        vm.warp(l.launchedAt() + ROOST);
        assertEq(_collect(l, b), 0.3 ether);
        uint256 before_ = b.balance;
        _fly(l, b);
        assertEq(b.balance, before_, "the claim finds nothing more to pay");
        assertEq(l.collected(b), 0.3 ether);
    }

    function test_strangersCollectNothing() public {
        (UkaLauncher l,,,) = _abc();
        _tax(l, 1 ether);
        vm.warp(l.launchedAt() + ROOST);
        assertEq(l.collectable(_who(99)), 0);
        vm.prank(_who(99));
        vm.expectRevert(UkaLauncher.NothingToCollect.selector);
        l.collect();
    }

    function test_noPayoutFromARoundThatNeverLaunched() public {
        UkaLauncher l = _hatch();
        _catch(l, _who(1), 4 ether);
        vm.warp(block.timestamp + 2 days);
        vm.prank(_who(1));
        vm.expectRevert(UkaLauncher.NotLaunched.selector);
        l.collect();
        vm.prank(_who(1));
        l.refund();
        assertEq(_who(1).balance, 4 ether, "the refund is whole");
    }

    // ═════════════════════════════════════════════════════════════════════════
    // Nothing about BNB may cost a holder their tokens
    // ═════════════════════════════════════════════════════════════════════════

    function test_aHolderThatCannotBePaidBnbStillReceivesItsTokens() public {
        UkaLauncher l = _hatch();
        Stubborn s = new Stubborn();
        vm.deal(address(this), 4 ether);
        s.join{value: 4 ether}(l);
        _catch(l, _who(1), 6 ether);
        _tax(l, 1 ether);
        vm.warp(l.launchedAt() + ROOST);

        uint256 tokens = s.claim(l);
        assertEq(IERC20(l.token()).balanceOf(address(s)), tokens, "the tokens arrive");
        assertGt(tokens, 0);
        assertEq(l.collected(address(s)), 0, "the BNB that could not be delivered is not marked as paid");
        assertEq(l.collectable(address(s)), 0.4 ether, "it is still owed");
    }

    function test_beingPaidAgainFromInsideAPayoutGainsNothing() public {
        UkaLauncher l = _hatch();
        Greedy g = new Greedy();
        vm.deal(address(this), 4 ether);
        g.join{value: 4 ether}(l);
        _catch(l, _who(1), 6 ether);
        _tax(l, 1 ether);
        vm.warp(l.launchedAt() + ROOST);

        g.collect();
        assertGt(g.tries(), 0, "it did try");
        assertEq(address(g).balance, 0.4 ether, "4 of 10, once");
        assertEq(_collect(l, _who(1)), 0.6 ether, "and the other holder's part is all still there");
    }

    // ═════════════════════════════════════════════════════════════════════════
    // Properties
    // ═════════════════════════════════════════════════════════════════════════

    address internal constant WHALE = address(uint160(0xB0B01000));
    address internal constant OTHER = address(uint160(0xB0B02000));

    /// One stake in one wallet, or the same stake cut into pieces: the same BNB, to a wei per piece.
    function testFuzz_splittingAStakeChangesNothingInBnb(uint256 stake, uint8 pieces, uint256 tax) public {
        stake = bound(stake, 0.01 ether, 9.99 ether);
        uint256 k = bound(pieces, 2, 12);
        tax = bound(tax, 1, 100 ether);
        UkaLauncher one = _hatch();
        UkaLauncher many = _hatch();
        _catch(one, WHALE, stake);
        _catch(one, OTHER, TARGET - stake);
        uint256 piece = stake / k;
        for (uint256 i; i < k; ++i) {
            _catch(many, _who(3000 + i), i == k - 1 ? stake - piece * (k - 1) : piece);
        }
        _catch(many, OTHER, TARGET - stake);
        _tax(one, tax);
        _tax(many, tax);
        vm.warp(one.launchedAt() + ROOST);

        uint256 whole = one.collectable(WHALE);
        uint256 inPieces;
        for (uint256 i; i < k; ++i) {
            inPieces += many.collectable(_who(3000 + i));
        }
        assertLe(inPieces, whole, "splitting never pays more");
        assertApproxEqAbs(inPieces, whole, k, "splitting changed what the stake is paid");
    }

    struct Crowd {
        UkaLauncher l;
        uint256 n;
        uint256 t0;
        uint256 arrived;
        uint256 paid;
        uint256[] stake;
        bool[] early;
    }

    /// Any crowd, any order of leaving, tax arriving at any time: everyone who held is paid exactly their part of
    /// everything that arrived, nobody who left early is paid, and the contract never pays more than it was sent.
    function testFuzz_bnbIsAlwaysPaidAndNeverOverpaid(uint256 seed, uint8 crowd) public {
        Crowd memory c;
        c.n = bound(crowd, 2, 16);
        c.l = _hatch();
        c.stake = new uint256[](c.n);
        c.early = new bool[](c.n);
        uint256 left = TARGET;
        for (uint256 i; i < c.n; ++i) {
            seed = uint256(keccak256(abi.encode(seed, i)));
            c.stake[i] = i == c.n - 1 ? left : bound(seed, 1, left - (c.n - 1 - i));
            left -= c.stake[i];
            _catch(c.l, _who(i), c.stake[i]);
            c.early[i] = (seed >> 128) % 3 != 0; // about two in three leave early
        }
        c.t0 = c.l.launchedAt();

        // The unlock: tax arrives now and then, and the early ones leave one by one.
        for (uint256 i; i < c.n; ++i) {
            seed = uint256(keccak256(abi.encode(seed, "night", i)));
            vm.warp(c.t0 + (ROOST - 1) * (i + 1) / c.n);
            if (seed % 2 == 0) _arrive(c, bound(seed >> 8, 1, 3 ether));
            if (c.early[i]) {
                uint256 before_ = _who(i).balance;
                _fly(c.l, _who(i));
                assertEq(_who(i).balance, before_, "an early claim is never paid BNB");
            }
        }

        // The unlock is over. Holders claim and collect in a scrambled order while tax keeps arriving.
        vm.warp(c.t0 + ROOST);
        uint256 holding;
        for (uint256 i; i < c.n; ++i) {
            if (!c.early[i]) holding += c.stake[i];
        }
        for (uint256 round; round < 3; ++round) {
            _arrive(c, bound(uint256(keccak256(abi.encode(seed, "day", round))), 1, 5 ether));
            for (uint256 j; j < c.n; ++j) {
                uint256 i = (j + round + seed % c.n) % c.n; // a rotation: everyone exactly once a round
                if (c.early[i]) continue;
                uint256 before_ = _who(i).balance;
                if (round == 0 && (seed >> j) % 2 == 0) _fly(c.l, _who(i));
                else if (c.l.collectable(_who(i)) > 0) _collect(c.l, _who(i));
                c.paid += _who(i).balance - before_;
                assertEq(c.l.collected(_who(i)), c.arrived * c.stake[i] / holding, "exactly their part of all that arrived");
            }
        }

        assertLe(c.paid, c.arrived, "paid out more BNB than was sent");
        assertEq(address(c.l).balance, c.arrived - c.paid, "the books and the balance agree");
        if (holding > 0) assertLt(c.arrived - c.paid, c.n, "only rounding stays behind when anyone held");
        for (uint256 i; i < c.n; ++i) {
            if (c.early[i]) assertEq(c.l.collectable(_who(i)), 0);
        }
    }

    function _arrive(Crowd memory c, uint256 amount) internal {
        _tax(c.l, amount);
        c.arrived += amount;
        assertEq(c.l.revenue(), c.arrived);
    }
}
