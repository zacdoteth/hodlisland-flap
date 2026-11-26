// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {Test, console2} from "forge-std/Test.sol";
import {IERC20} from "@openzeppelin/token/ERC20/IERC20.sol";
import {ERC20} from "@openzeppelin/token/ERC20/ERC20.sol";
import {ClonesUpgradeable} from "@openzeppelin-contracts-upgradeable/proxy/ClonesUpgradeable.sol";

import {IPortal, IPortalTypes} from "src/flap/IPortal.sol";
import {IDividend} from "src/flap/IDividend.sol";
import {Distribution, DistributionTarget} from "src/flap/Distribution.sol";
import {UkaLauncher, UkaConfig} from "src/uka/UkaLauncher.sol";
import {UkaLauncherFactory} from "src/uka/UkaLauncherFactory.sol";
import {ForkAddresses} from "test/ForkAddresses.sol";

interface IRouterLike {
    function swapExactETHForTokensSupportingFeeOnTransferTokens(uint256, address[] calldata, address, uint256)
        external
        payable;
    function swapExactTokensForETHSupportingFeeOnTransferTokens(uint256, uint256, address[] calldata, address, uint256)
        external;
}

interface ITaxTokenLike {
    function taxProcessor() external view returns (address);
    function dividendContract() external view returns (address);
}

interface ITaxProcessorLike {
    function dispatch() external;
    function feeQuoteBalance() external view returns (uint256);
    function marketQuoteBalance() external view returns (uint256);
    function pendingDividendQuoteTokenBalance() external view returns (uint256);
    function lpQuoteBalance() external view returns (uint256);
}

interface IPortalLens {
    function launchQuoteConfig(uint8 kind, address quoteToken) external view returns (bool enabled, uint256 priceUsd);
}

/// @dev A stand-in for a tokenized stock: any ERC-20 that is not the launch's quote token.
contract MockStock is ERC20 {
    constructor() ERC20("Mock Stock", "mSTK") {
        _mint(msg.sender, 1_000_000 ether);
    }
}

/// @notice The BNB payout against the LIVE Pool Launch Portal on BNB Testnet, exactly as the chain stands: no
///         account is impersonated and nothing is switched on. Three things are shown, because all three were
///         guesses before they were run:
///
///           1. The trading tax's 38.2% really arrives at the Launcher as plain BNB, and whoever held to the
///              unlock is paid all of it. Whoever claimed early is paid none.
///           2. Flap's own holder dividend would have paid the wrong people: the tracker excludes a contract that
///              holds a launch's reserve, so everyone still waiting earns nothing from it.
///           3. A holder payout in any token but BNB (a tokenized stock, say) is refused by the Portal today.
///              When Flap opens that, this test fails, which is the signal to build it.
///
///   BSC_TESTNET_RPC_URL=... forge test --match-path "test/uka/Uka.Payout.fork.t.sol" -vv
contract UkaPayoutForkTest is Test {
    uint256 internal constant CREATION_FLOOR_USD = 750 ether;
    uint256 internal constant ROOST = 1 hours;

    IPortal internal portal;
    ForkAddresses.Addrs internal a;

    address internal creator = address(uint160(0xC0DE0001));
    address internal alice = address(uint160(0xC0DE0002));
    address internal bob = address(uint160(0xC0DE0003));
    address internal trader = address(uint160(0xC0DE0004));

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
        vm.deal(trader, 1000 ether);
    }

    // ═════════════════════════════════════════════════════════════════════════
    // Helpers
    // ═════════════════════════════════════════════════════════════════════════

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

    /// @dev The Portal's creation floor for a launch that puts `poolBps` of its supply into the pool, in BNB.
    function _floorWei(uint256 poolBps) internal view returns (uint256) {
        (bool enabled, uint256 priceUsd) = IPortalLens(a.portal).launchQuoteConfig(0, address(0));
        require(enabled && priceUsd != 0, "native quote is not enabled on this Portal");
        return ((CREATION_FLOOR_USD * 10_000 / poolBps) * 1 ether + priceUsd - 1) / priceUsd;
    }

    function _path(address from, address to) internal pure returns (address[] memory p) {
        p = new address[](2);
        p[0] = from;
        p[1] = to;
    }

    /// @dev Trade until the token's tax has been turned into BNB in its processor, then dispatch it to the fee
    ///      slots. `dispatch()` is open to anyone; on a live chain Flap's keeper calls it.
    function _tradeAndDispatch(address token) internal {
        address proc = ITaxTokenLike(token).taxProcessor();
        ITaxProcessorLike p = ITaxProcessorLike(proc);
        IRouterLike router = IRouterLike(a.v2Router);
        // What the processor is already holding for the holders' slot (dust from an earlier dispatch, usually).
        uint256 held = p.marketQuoteBalance() + p.pendingDividendQuoteTokenBalance();
        vm.startPrank(trader);
        router.swapExactETHForTokensSupportingFeeOnTransferTokens{value: 3 ether}(
            0, _path(a.wbnb, token), trader, block.timestamp + 600
        );
        for (uint256 i; i < 40; ++i) {
            if (p.marketQuoteBalance() + p.pendingDividendQuoteTokenBalance() > held) break;
            uint256 sellAmt = IERC20(token).balanceOf(trader) * 30 / 100;
            IERC20(token).approve(a.v2Router, sellAmt);
            uint256 before_ = trader.balance;
            router.swapExactTokensForETHSupportingFeeOnTransferTokens(
                sellAmt, 0, _path(token, a.wbnb), trader, block.timestamp + 600
            );
            router.swapExactETHForTokensSupportingFeeOnTransferTokens{value: (trader.balance - before_) * 90 / 100}(
                0, _path(a.wbnb, token), trader, block.timestamp + 600
            );
        }
        vm.stopPrank();
        require(p.marketQuoteBalance() + p.pendingDividendQuoteTokenBalance() > held, "no tax was collected");
        p.dispatch();
    }

    /// @dev A launch that pays 38.2% of its tax to holders in `payoutToken` (0 = BNB) through Flap's own dividend
    ///      tracker. The whole supply goes into the pool unless the caller says otherwise.
    function _dividendParams(address payoutToken, bytes32 seed)
        internal
        view
        returns (IPortalTypes.CreateTaxTokenParams memory p)
    {
        p.name = "Uka Probe";
        p.symbol = "UKAQ";
        p.totalSupply = 1_000_000 ether;
        p.salt = _mineSalt(seed);
        p.poolQuote = _floorWei(10_000);
        p.poolToken = p.totalSupply;
        p.buyTaxRate = 300;
        p.sellTaxRate = 500;
        p.taxDuration = 30 days;
        p.antiFarmerDuration = 1 days;
        p.feeConfigs = new IPortalTypes.FeeConfig[](2);
        p.feeConfigs[0] = IPortalTypes.FeeConfig({
            feeType: IPortalTypes.FeeSlotType.DIVIDEND,
            bps: 3820,
            configData: abi.encode(
                IPortalTypes.FeeConfigDividend({dividendToken: payoutToken, minimumShareBalance: 100 ether})
            )
        });
        p.feeConfigs[1] = IPortalTypes.FeeConfig({feeType: IPortalTypes.FeeSlotType.LP_BPS, bps: 6180, configData: ""});
        p.exemptAddrs = new address[](0);
    }

    /// @dev That launch, made straight on the Portal by a plain wallet.
    function _launchWithHolderDividend(address payoutToken, bytes32 seed) internal returns (address token) {
        IPortalTypes.CreateTaxTokenParams memory p = _dividendParams(payoutToken, seed);
        Distribution memory none;
        IPortalTypes.CreatorBuyParams memory noBuy;
        vm.prank(bob);
        (token,) = portal.launchTaxTokenV2{value: p.poolQuote}(p, none, noBuy);
    }

    // ═════════════════════════════════════════════════════════════════════════
    // 1. The payout, on the live Portal
    // ═════════════════════════════════════════════════════════════════════════

    function test_payout_theTaxSliceReachesThoseWhoHeld() public {
        uint256 target = _floorWei(3_820);
        UkaLauncherFactory factory = new UkaLauncherFactory(a.portal, a.guardian);
        UkaConfig memory c;
        c.name = "Uka Payout";
        c.symbol = "UKAP";
        c.salt = _mineSalt("uka-payout");
        c.targetRaise = target;
        c.saleDuration = 1 days;
        c.roostDuration = ROOST;
        uint256 fee = portal.SALT_LOCK_FEE();
        vm.prank(creator);
        UkaLauncher launcher = UkaLauncher(payable(portal.newLauncher{value: fee}(address(factory), abi.encode(c))));

        vm.prank(alice);
        launcher.contribute{value: target / 2}();
        vm.prank(bob);
        launcher.contribute{value: target - target / 2}();
        assertTrue(launcher.launched(), "the launch with a tax slice addressed to the Launcher is accepted");
        address token = launcher.token();
        assertEq(address(launcher).balance, 0, "the whole raise went to the pool");
        assertEq(launcher.revenue(), 0);

        // Alice loses her nerve at once. Bob holds.
        vm.prank(alice);
        launcher.fly();

        // People trade. The tax is turned into BNB and dispatched to the fee slots.
        vm.warp(block.timestamp + 601);
        _tradeAndDispatch(token);

        uint256 arrived = launcher.revenue();
        console2.log("BNB that reached the Launcher (wei)  ", arrived);
        assertGt(arrived, 0, "38.2% of the trading tax arrived as BNB");
        assertEq(address(launcher).balance, arrived, "as plain BNB, not wrapped");
        assertEq(launcher.bnbAtDawn(bob), arrived, "the only one still holding is owed all of it");
        assertEq(launcher.bnbAtDawn(alice), 0, "the early claim gave it up");
        assertEq(launcher.collectable(bob), 0, "and nothing can be collected until the unlock is over");

        // The unlock ends. One press pays Bob his tokens, what Alice forfeited, and the BNB.
        vm.warp(launcher.dawnAt());
        uint256 bnbBefore = bob.balance;
        vm.prank(bob);
        uint256 tokens = launcher.fly();
        assertEq(IERC20(token).balanceOf(bob), tokens);
        assertEq(bob.balance - bnbBefore, arrived, "the BNB came with the claim");
        assertEq(address(launcher).balance, 0);
        console2.log("paid to the holder with the claim    ", bob.balance - bnbBefore);

        // The tax runs for thirty days. What arrives later is still his.
        _tradeAndDispatch(token);
        uint256 later = launcher.collectable(bob);
        assertGt(later, 0, "more tax arrived after the unlock");
        bnbBefore = bob.balance;
        vm.prank(bob);
        launcher.collect();
        assertEq(bob.balance - bnbBefore, later);
        console2.log("collected from later trades          ", later);

        vm.prank(alice);
        vm.expectRevert(UkaLauncher.NothingToCollect.selector);
        launcher.collect();
    }

    // ═════════════════════════════════════════════════════════════════════════
    // 2 and 3. Why it is not Flap's own holder dividend, and why it is not a stock (yet)
    // ═════════════════════════════════════════════════════════════════════════

    /// The Launcher holds its launch's reserve as the launch's "strategy". Here this test contract stands in that
    /// exact position on a launch that pays holders through Flap's dividend tracker, and asks the tracker what it
    /// makes of a contract holding 61.8% of the supply.
    function test_payout_flapsHolderDividendSkipsTheSupplyThatIsWaiting() public {
        IPortalTypes.CreateTaxTokenParams memory p = _dividendParams(address(0), "uka-dividend-reserve");
        p.poolQuote = _floorWei(3_820);
        p.poolToken = p.totalSupply * 3_820 / 10_000;
        Distribution memory dist = Distribution({
            target: DistributionTarget.EXPLICIT,
            strategy: address(this),
            amount: uint128(p.totalSupply - p.poolToken),
            configData: ""
        });
        IPortalTypes.CreatorBuyParams memory noBuy;
        vm.deal(address(this), p.poolQuote);
        (address token,) = portal.launchTaxTokenV2{value: p.poolQuote}(p, dist, noBuy);
        assertEq(IERC20(token).balanceOf(address(this)), p.totalSupply - p.poolToken, "this contract holds the 61.8%");

        IDividend tracker = IDividend(ITaxTokenLike(token).dividendContract());
        assertTrue(tracker.excludedFromDividends(address(this)), "the tracker excludes whoever holds the reserve");
        (uint256 share,,) = tracker.userInfo(address(this));
        assertEq(share, 0, "so the 61.8% that is waiting counts for nothing");

        // And the tax goes to whoever is holding the token in a wallet: here, the trader who has been selling it.
        vm.warp(block.timestamp + 601);
        _tradeAndDispatch(token);
        assertEq(tracker.withdrawableDividendOf(address(this)), 0, "nothing for the supply that waited");
        assertGt(tracker.withdrawableDividendOf(trader), 0, "all of it for a wallet that traded");
        console2.log("Flap dividend, to the waiting 61.8%  ", tracker.withdrawableDividendOf(address(this)));
        console2.log("Flap dividend, to the trader's wallet", tracker.withdrawableDividendOf(trader));
    }

    /// @dev The Portal hands this contract the reserve, as it hands it to the Launcher.
    function initializeDistribution(address token, uint256 amount, bytes calldata, bytes32) external {
        require(msg.sender == a.portal, "only the Portal");
        IERC20(token).transferFrom(msg.sender, address(this), amount);
    }

    function test_payout_aHolderPayoutInAnotherTokenIsRefusedToday() public {
        // The control: the same launch paying holders in BNB is accepted.
        address ok = _launchWithHolderDividend(address(0), "uka-dividend-bnb");
        address tracker = ITaxTokenLike(ok).dividendContract();
        assertEq(IDividend(tracker).dividendToken(), a.wbnb, "a BNB dividend is paid in wrapped BNB");
        console2.log("holder dividend in BNB               : ACCEPTED");

        // The same launch paying holders in any other token.
        MockStock stock = new MockStock();
        try this.launchWithStock(address(stock)) {
            console2.log("holder dividend in another token     : ACCEPTED");
            revert("Flap now accepts a non-BNB holder payout: stock dividends can be built");
        } catch (bytes memory reason) {
            console2.log("holder dividend in another token     : REFUSED");
            console2.logBytes(reason);
            // The Portal's error carries the token that was asked for and the one it insists on: wrapped BNB.
            assertEq(bytes4(reason), bytes4(0x44fe7793), "refused for being a token other than the quote");
        }
    }

    function launchWithStock(address stock) external {
        _launchWithHolderDividend(stock, "uka-dividend-stock");
    }
}
