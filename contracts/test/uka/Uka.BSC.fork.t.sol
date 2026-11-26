// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {UkaFork} from "test/uka/Uka.fork.t.sol";
import {ForkAddresses} from "test/ForkAddresses.sol";

/// @notice UKA against the live Portal on BNB Chain. Needs `BSC_RPC_URL`; skipped without it.
contract UkaBSCForkTest is UkaFork {
    function _addrs() internal pure override returns (ForkAddresses.Addrs memory) {
        return ForkAddresses.bsc();
    }
}
