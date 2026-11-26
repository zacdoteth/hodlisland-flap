// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import {IPortalTypes, IPortal} from "src/flap/IPortal.sol";

import {Initializable} from "@openzeppelin-contracts-upgradeable/proxy/utils/Initializable.sol";
import {LauncherBase} from "src/flap/LauncherBase.sol";
import {Distribution, DistributionTarget} from "src/flap/Distribution.sol";
import {IStrategy} from "src/flap/IStrategy.sol";
import {LaunchExtensionHelper} from "src/flap/LaunchExtensionHelper.sol";
import {SafeTransferLib} from "solady/utils/SafeTransferLib.sol";
import {LauncherDescription} from "src/flap/LauncherHelper.sol";

// Display copy for `description()`. Flap's schema carries a Chinese and an English slot; Chinese constants must
// be `unicode` literals. Nothing here may need JSON escaping (no quotes, no backslashes).
string constant UKA_TITLE_ZH = unicode"纸手付给钻石手";
string constant UKA_TITLE_EN = "UKA: paper hands pay diamond hands";
string constant UKA_SUMMARY_ZH =
    unicode"参与者共同出资建池。达到目标后代币发射：38.2% 的供应进入流动性池，61.8% 留给参与者。每个人的份额线性解锁，从 38.2% 开始。提前领取只能拿到已解锁的部分，放弃的部分全部分给持有到期满的人。持有到期满可拿到全部份额、提前领取者放弃的部分，以及交易税的 38.2%，以 BNB 支付。未达到目标时，出资可以退回。";
string constant UKA_SUMMARY_EN =
    "Buyers fund the pool together. When the target is met the token launches: 38.2% of the supply seeds the pool and 61.8% is held for the buyers. Each share unlocks in a straight line, starting at 38.2%. Claim early and you receive what has unlocked; the rest of your share is split among everyone who holds to the end. Hold to the end and you receive your full share, your part of what early claimers gave up, and your part of 38.2% of the trading tax, paid in BNB. If the target is missed, contributions are refunded.";

/// @notice Payload the creator passes to `Portal.newLauncher(factory, abi.encode(UkaConfig))`.
/// @param name          Token name.
/// @param symbol        Token symbol.
/// @param meta          Metadata URI, passed to the token unchanged.
/// @param salt          CREATE2 launch salt, mined so the predicted token address ends in `0x7777`.
/// @param targetRaise   BNB that must be raised before the launch runs. All of it becomes `poolQuote`.
/// @param saleDuration  Length of the contribution window in seconds, counted from creation.
/// @param roostDuration Length of the roost in seconds, counted from the launch. Shares unlock over it.
/// @param walletCap     Most BNB one wallet may contribute. `0` means no cap.
struct UkaConfig {
    string name;
    string symbol;
    string meta;
    bytes32 salt;
    uint256 targetRaise;
    uint256 saleDuration;
    uint256 roostDuration;
    uint256 walletCap;
}

/// @title UkaLauncher
/// @notice A contribution round whose claims are a choice in time: CATCH, ROOST, FLY.
///
///         CATCH.  Contributors send BNB until `targetRaise` is reached. The contribution that reaches it
///                 launches the token in the same transaction. 38.2% of the supply seeds the pool with the whole
///                 raise; 61.8% comes back to this contract and roosts here for the contributors.
///         ROOST.  From the launch, every contributor's share unlocks in a straight line over `roostDuration`,
///                 starting at 38.2% (1/phi^2) and reaching 100% at dawn.
///         FLY.    A contributor claims once, whenever they like.
///                 Before dawn they receive `share * unlocked` and the rest of their share is left behind.
///                 At dawn or later they receive their whole share, plus `contribution / roosting-at-dawn`
///                 of everything that was left behind.
///
///         So the people who leave early pay the people who stay, and nobody decides that for you.
///
///         BNB.    38.2% of the trading tax is sent to this contract as BNB (the launch's MARKETING fee slot names
///                 this contract as its recipient; the other 61.8% deepens the pool). Everyone who waits for dawn
///                 splits all of it by contribution, for as long as the tax keeps arriving. Whoever flew early
///                 has no part in it. So an early claim gives up the BNB as well as the tokens, and every time a
///                 paper hand sells, part of the tax on that sale is paid to the people who held.
///
///         Why this slot and not a holder dividend: Flap's dividend tracker pays wallets that hold the token and
///         excludes this contract, so the 61.8% waiting here would earn nothing and the wallets that had already
///         claimed would earn all of it. `test/uka/Uka.Payout.fork.t.sol` shows both on the live Portal.
///
///         Why forfeits are paid at dawn and not as they happen: paying them out continuously lets a holder split
///         one stake across wallets, exit with all but one, and collect their own forfeits back with the last.
///         Here an early exit pays exactly `share * unlocked`, which is linear in the share, and the dawn payment
///         is linear in the share too. One wallet or one hundred, the same stake receives the same tokens, to
///         within one wei per wallet of rounding. `test/uka/Uka.t.sol` fuzzes that property.
///
///         Everything before the roost follows Flap's `MintLauncher` reference: salt locked from this contract in
///         `initialize`, one launch, the exact value forwarded, the creator shown through the creator extension.
///
/// @dev Deployed by `UkaLauncherFactory` as an ERC1967 beacon proxy.
contract UkaLauncher is LauncherBase, Initializable, IStrategy {
    using SafeTransferLib for address;

    uint256 public constant BPS = 10_000;
    /// @notice 1/phi^2 in basis points: what an instant exit keeps, and the pool's share of the supply.
    uint256 public constant FLOOR_BPS = 3_820;
    /// @notice Supply the Portal mints: 1,000,000 tokens.
    uint256 public constant TOTAL_SUPPLY = 1_000_000 ether;
    /// @notice Pool side of the supply: 38.2%.
    uint256 public constant POOL_TOKEN = (TOTAL_SUPPLY * FLOOR_BPS) / BPS;
    /// @notice The other 61.8%, held here for contributors.
    uint256 public constant ROOST_TOKEN = TOTAL_SUPPLY - POOL_TOKEN;

    address public hub;
    address public creator;
    bytes32 public launchSalt;
    /// @notice BNB needed to launch; also the exact `poolQuote`.
    uint256 public targetRaise;
    /// @notice End of the contribution window.
    uint256 public saleDeadline;
    /// @notice Seconds from the launch to dawn.
    uint256 public roostDuration;
    /// @notice Most BNB one wallet may contribute; 0 = no cap.
    uint256 public walletCap;

    string public name;
    string public symbol;
    string public meta;

    /// @notice BNB raised so far, never above `targetRaise`.
    uint256 public raised;
    mapping(address account => uint256 amount) public contributions;

    /// @notice Set once the Portal launch succeeded.
    bool public launched;
    /// @dev True only while the Portal call is running. It authorizes the distribution callback and blocks
    ///      `contribute()` from re-entering.
    bool internal launching;
    bool internal distributionInitialized;

    address public token;
    /// @notice The DEX pool the Portal seeded.
    address public pool;
    /// @notice Timestamp of the launch: the start of the roost.
    uint256 public launchedAt;

    /// @notice True once an account has flown. One flight per account.
    mapping(address account => bool) public flown;
    /// @notice BNB contributed by accounts that have not flown early. Starts at `targetRaise`. Kept in BNB, not in
    ///         tokens, so it carries no rounding dust and the dawn split always pays out all of `leftBehind`.
    uint256 public roosting;
    /// @notice Tokens that early flyers left behind. Paid out at dawn to whoever is still roosting.
    uint256 public leftBehind;
    /// @notice True once the first dawn flight has frozen the two numbers below.
    bool public dawnSealed;
    /// @notice `roosting` as it stood at the first dawn flight.
    uint256 public dawnRoosting;
    /// @notice `leftBehind` as it stood at the first dawn flight.
    uint256 public dawnLeftBehind;

    /// @notice True for an account that flew before dawn. It keeps its tokens and has no part in the BNB.
    mapping(address account => bool) public flewEarly;
    /// @notice BNB an account has been paid so far.
    mapping(address account => uint256 amount) public collected;
    /// @notice BNB paid out to everyone so far.
    uint256 public totalCollected;

    event Contributed(address indexed account, uint256 amount);
    event Launched(address indexed token, address indexed pool, uint256 poolQuote, uint256 poolToken, uint256 dawnAt);
    event FlewEarly(address indexed account, uint256 received, uint256 leftBehind, uint256 unlockedBps);
    event Dawn(uint256 roosting, uint256 leftBehind);
    event FlewAtDawn(address indexed account, uint256 received, uint256 bonus);
    event Refunded(address indexed account, uint256 amount);
    event Collected(address indexed account, uint256 amount);

    error InvalidConfig();
    error SaleClosed();
    error ZeroContribution();
    error LaunchInProgress();
    error UnauthorizedDistribution();
    error NotLaunched();
    error AlreadyFlown();
    error NothingToFly();
    error RefundUnavailable();
    error NothingToRefund();
    error EthTransferFailed();
    error NotDawnYet();
    error NothingToCollect();

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    /// @notice Called once by the factory in the transaction that deploys the proxy.
    /// @dev `msg.value` is the salt-lock fee the factory forwarded from the Portal call. The Launcher pays it to
    ///      the Portal itself so the Portal records this proxy as the salt's locker.
    function initialize(address hub_, address creator_, UkaConfig calldata c) external payable initializer {
        if (hub_ == address(0) || creator_ == address(0)) revert InvalidConfig();
        if (c.salt == bytes32(0) || c.targetRaise == 0 || c.saleDuration == 0 || c.roostDuration == 0) {
            revert InvalidConfig();
        }

        hub = hub_;
        creator = creator_;
        launchSalt = c.salt;
        targetRaise = c.targetRaise;
        saleDeadline = block.timestamp + c.saleDuration;
        roostDuration = c.roostDuration;
        walletCap = c.walletCap;
        name = c.name;
        symbol = c.symbol;
        meta = c.meta;

        uint256 fee = IPortal(hub_).SALT_LOCK_FEE();
        // Exactly the fee: anything extra would stay here, since neither a refund nor the launch can spend it.
        if (msg.value != fee) revert InvalidConfig();
        IPortal(hub_).lockSalt{value: fee}(c.salt, uint8(IPortalTypes.LaunchKind.DIRECT_V2_POOL_TAX));
    }

    /// @inheritdoc LauncherBase
    function _getHub() internal view override returns (address) {
        return hub;
    }

    /// @inheritdoc LauncherBase
    function _description() internal view override returns (LauncherDescription memory d) {
        d.name = name;
        d.symbol = symbol;
        d.quoteToken = address(0); // native BNB, matching `_buildParams`' p.quoteToken
        d.targetRaise = targetRaise; // native has 18 decimals already
        d.poolTokenRatio = (POOL_TOKEN * 1e18) / TOTAL_SUPPLY;
        d.titleZh = UKA_TITLE_ZH;
        d.titleEn = UKA_TITLE_EN;
        d.summaryZh = UKA_SUMMARY_ZH;
        d.summaryEn = UKA_SUMMARY_EN;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // CATCH: the contribution round
    // ─────────────────────────────────────────────────────────────────────────

    /// @notice Add BNB to the raise. The call that reaches `targetRaise` also launches.
    /// @dev Takes only what still fits under the target and under the caller's cap, and sends the rest back in the
    ///      same call, so the last contributor never has to guess the exact remainder.
    function contribute() external payable {
        if (launching) revert LaunchInProgress();
        if (launched || block.timestamp >= saleDeadline) revert SaleClosed();

        uint256 take = msg.value;
        uint256 room = targetRaise - raised;
        if (take > room) take = room;
        if (walletCap != 0) {
            uint256 capRoom = walletCap - contributions[msg.sender];
            if (take > capRoom) take = capRoom;
        }
        if (take == 0) revert ZeroContribution();

        raised += take;
        contributions[msg.sender] += take;
        emit Contributed(msg.sender, take);

        if (raised == targetRaise) _launch();

        uint256 excess = msg.value - take;
        if (excess != 0) {
            (bool ok,) = msg.sender.call{value: excess}("");
            if (!ok) revert EthTransferFailed();
        }
    }

    /// @notice BNB still needed to reach the target.
    function remaining() external view returns (uint256) {
        return targetRaise - raised;
    }

    /// @notice Take back a contribution after a failed round (deadline passed, target not reached).
    function refund() external {
        if (launched || raised == targetRaise || block.timestamp < saleDeadline) revert RefundUnavailable();

        uint256 amount = contributions[msg.sender];
        if (amount == 0) revert NothingToRefund();

        contributions[msg.sender] = 0;
        raised -= amount;

        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert EthTransferFailed();
        emit Refunded(msg.sender, amount);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Launch and distribution
    // ─────────────────────────────────────────────────────────────────────────

    /// @dev Runs inside the contribution that reaches the target. The roost starts here.
    function _launch() private {
        IPortalTypes.CreateTaxTokenParams memory p = _buildParams();
        Distribution memory dist = Distribution({
            target: DistributionTarget.EXPLICIT,
            strategy: address(this), // the Portal calls initializeDistribution on us
            amount: uint128(ROOST_TOKEN),
            configData: ""
        });
        IPortalTypes.CreatorBuyParams memory creatorBuy;

        launching = true;
        (address token_, address pool_) = IPortal(hub).launchTaxTokenV2{value: targetRaise}(p, dist, creatorBuy);
        launching = false;

        launched = true;
        token = token_;
        pool = pool_;
        launchedAt = block.timestamp;
        roosting = targetRaise;
        emit Launched(token_, pool_, targetRaise, POOL_TOKEN, block.timestamp + roostDuration);
    }

    /// @inheritdoc IStrategy
    /// @dev Portal callback inside `_launch()`. The Portal has approved `amount`; this must pull all of it.
    function initializeDistribution(address token_, uint256 amount, bytes calldata, bytes32) external override onlyHub {
        if (!launching || distributionInitialized) revert UnauthorizedDistribution();
        if (token_ == address(0) || amount != ROOST_TOKEN) revert InvalidConfig();

        distributionInitialized = true;
        token = token_;

        token_.safeTransferFrom(msg.sender, address(this), amount);
        emit FlapDistributionInitialized(token_, amount);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // ROOST and FLY
    // ─────────────────────────────────────────────────────────────────────────

    /// @notice When the roost ends. 0 before the launch.
    function dawnAt() public view returns (uint256) {
        return launched ? launchedAt + roostDuration : 0;
    }

    /// @notice The part of a share that has unlocked so far, in basis points: 3820 at the launch, 10000 at dawn.
    function unlockedBps() public view returns (uint256) {
        if (!launched) return FLOOR_BPS;
        uint256 elapsed = block.timestamp - launchedAt;
        if (elapsed >= roostDuration) return BPS;
        return FLOOR_BPS + ((BPS - FLOOR_BPS) * elapsed) / roostDuration;
    }

    /// @notice An account's whole share of the roost, in tokens.
    function shareOf(address account) public view returns (uint256) {
        return (contributions[account] * ROOST_TOKEN) / targetRaise;
    }

    /// @notice What `account` would receive by calling `fly()` in this block. 0 if it cannot fly.
    function flyNow(address account) external view returns (uint256) {
        if (!launched || flown[account]) return 0;
        if (block.timestamp - launchedAt < roostDuration) return (shareOf(account) * unlockedBps()) / BPS;
        return _dawnPayout(account, dawnSealed ? dawnLeftBehind : leftBehind, dawnSealed ? dawnRoosting : roosting);
    }

    /// @notice What `account` would receive at dawn if nobody else flies early from now on. Each early flight by
    ///         someone else can only raise it. 0 if the account cannot fly.
    function flyAtDawn(address account) external view returns (uint256) {
        if (!launched || flown[account]) return 0;
        return _dawnPayout(account, dawnSealed ? dawnLeftBehind : leftBehind, dawnSealed ? dawnRoosting : roosting);
    }

    /// @notice Claim, once. Early: the unlocked part of your share, and the rest is left for those who wait.
    ///         At dawn or later: your whole share, plus your part of what was left, plus the BNB you are owed.
    function fly() external returns (uint256 received) {
        if (!launched) revert NotLaunched();
        if (flown[msg.sender]) revert AlreadyFlown();
        uint256 share = shareOf(msg.sender);
        if (share == 0) revert NothingToFly();

        flown[msg.sender] = true;
        uint256 bnb;

        if (block.timestamp - launchedAt < roostDuration) {
            uint256 bps = unlockedBps();
            received = (share * bps) / BPS;
            uint256 left = share - received;
            leftBehind += left;
            roosting -= contributions[msg.sender];
            flewEarly[msg.sender] = true;
            emit FlewEarly(msg.sender, received, left, bps);
        } else {
            _sealDawn();
            received = _dawnPayout(msg.sender, dawnLeftBehind, dawnRoosting);
            emit FlewAtDawn(msg.sender, received, received - share);
            bnb = bnbAtDawn(msg.sender);
            collected[msg.sender] += bnb;
            totalCollected += bnb;
        }

        token.safeTransfer(msg.sender, received);

        // The BNB goes last and is best-effort: nothing about it may cost a holder their tokens. If it cannot be
        // delivered (a contract that takes no BNB) it is put back on the books and stays collectable.
        if (bnb != 0) {
            if (msg.sender.trySafeTransferETH(bnb, SafeTransferLib.GAS_STIPEND_NO_GRIEF)) {
                emit Collected(msg.sender, bnb);
            } else {
                collected[msg.sender] -= bnb;
                totalCollected -= bnb;
            }
        }
    }

    /// @dev The first claim or collection at dawn freezes the two numbers every dawn payment is made from. No
    ///      early flight can happen after dawn, so they can never change again.
    function _sealDawn() private {
        if (dawnSealed) return;
        dawnSealed = true;
        dawnRoosting = roosting;
        dawnLeftBehind = leftBehind;
        emit Dawn(roosting, leftBehind);
    }

    /// @dev The whole share, plus `leftBehind_` split by contribution among those still roosting.
    ///      `roosting_` includes the contribution of every account that has not flown early, so it is never zero
    ///      when `c` is not. Linear in the contribution: splitting a stake across wallets changes nothing.
    function _dawnPayout(address account, uint256 leftBehind_, uint256 roosting_) private view returns (uint256) {
        uint256 c = contributions[account];
        if (c == 0) return 0;
        return (c * ROOST_TOKEN) / targetRaise + (leftBehind_ * c) / roosting_;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // BNB: the trading tax's 38.2%, paid to those who wait for dawn
    // ─────────────────────────────────────────────────────────────────────────

    /// @notice The tax processor sends this contract's slice of the trading tax here as plain BNB.
    /// @dev Deliberately empty: it can never revert, so it can never block a trade or a dispatch. BNB sent here
    ///      by mistake after the launch is simply paid out with the rest.
    receive() external payable {}

    /// @notice All the BNB that has arrived since the launch: what is here now, plus what has been paid out.
    /// @dev Before the launch the balance is the round's own BNB, which is nobody's payout, so it is 0. The launch
    ///      forwards the whole raise to the pool, so from then on everything here is revenue. A payout lowers the
    ///      balance and raises `totalCollected` by the same amount, so it never looks like new revenue, even to a
    ///      recipient that calls back in.
    function revenue() public view returns (uint256) {
        return launched ? address(this).balance + totalCollected : 0;
    }

    /// @notice What `account` would still be paid in BNB at dawn from the tax that has arrived so far, if nobody
    ///         else flies early from now on. Each trade, and each early flight by someone else, can only raise
    ///         it. 0 for an account that flew early.
    /// @dev Linear in the contribution, like the dawn split of tokens: one wallet or one hundred, the same stake
    ///      is paid the same BNB. The divisor counts every account that has not flown early, so it is never zero
    ///      when `c` is not.
    function bnbAtDawn(address account) public view returns (uint256) {
        uint256 c = contributions[account];
        if (!launched || c == 0 || flewEarly[account]) return 0;
        uint256 owed = (revenue() * c) / (dawnSealed ? dawnRoosting : roosting);
        uint256 had = collected[account];
        return owed > had ? owed - had : 0;
    }

    /// @notice BNB `account` can collect in this block. 0 before dawn: until then anyone may still fly early, so
    ///         who shares the BNB is not settled.
    function collectable(address account) public view returns (uint256) {
        if (!launched || block.timestamp - launchedAt < roostDuration) return 0;
        return bnbAtDawn(account);
    }

    /// @notice Collect the BNB you are owed. Open from dawn, as often as you like, whether or not you have claimed
    ///         your tokens yet: the tax keeps arriving for thirty days and your part of it keeps being yours.
    function collect() external returns (uint256 amount) {
        if (!launched) revert NotLaunched();
        if (block.timestamp - launchedAt < roostDuration) revert NotDawnYet();
        _sealDawn();

        amount = bnbAtDawn(msg.sender);
        if (amount == 0) revert NothingToCollect();

        collected[msg.sender] += amount;
        totalCollected += amount;
        emit Collected(msg.sender, amount);

        (bool ok,) = msg.sender.call{value: amount}("");
        if (!ok) revert EthTransferFailed();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Launch parameters
    // ─────────────────────────────────────────────────────────────────────────

    /// @dev Fixed launch shape: `targetRaise` BNB as the quote side, 38.2% of supply as the token side, the
    ///      reference's 3% buy / 5% sell tax.
    function _buildParams() private view returns (IPortalTypes.CreateTaxTokenParams memory p) {
        p.name = name;
        p.symbol = symbol;
        p.meta = meta;
        p.totalSupply = TOTAL_SUPPLY;
        p.salt = launchSalt;
        p.quoteToken = address(0); // native BNB
        p.dexId = 0;
        p.poolQuote = targetRaise;
        p.poolToken = POOL_TOKEN;
        p.buyTaxRate = 300;
        p.sellTaxRate = 500;
        p.taxDuration = 30 days;
        p.antiFarmerDuration = 1 days;
        p.feeConfigs = _feeConfigs();
        p.antiSniperMode = 0;
        p.exemptWindow = 0;
        p.exemptAddrs = new address[](0);
        p.creatorBuyQuote = 0;
        // Show the end user, not this contract, as the creator on the launch event.
        (p.extensionID, p.extensionData) = LaunchExtensionHelper.encodeCreator(creator);
        p.commissionReceiver = address(0);
    }

    /// @dev Tax split, bps summing to 10_000: 38.2% sent to this contract as BNB for those who wait for dawn
    ///      (see `revenue`), 61.8% added to liquidity.
    ///      The slot is Flap's MARKETING slot because that is the one that sends BNB to a named address. Here that
    ///      address is this contract, which has no owner and no way to send it anywhere but to the holders.
    ///      Not a DIVIDEND slot: the tracker excludes this contract, so the supply waiting here would earn nothing.
    function _feeConfigs() private view returns (IPortalTypes.FeeConfig[] memory fees) {
        fees = new IPortalTypes.FeeConfig[](2);
        fees[0] = IPortalTypes.FeeConfig({
            feeType: IPortalTypes.FeeSlotType.MARKETING, bps: uint16(FLOOR_BPS), configData: abi.encode(address(this))
        });
        fees[1] = IPortalTypes.FeeConfig({
            feeType: IPortalTypes.FeeSlotType.LP_BPS, bps: uint16(BPS - FLOOR_BPS), configData: ""
        });
    }
}
