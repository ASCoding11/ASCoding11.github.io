// POST /api/wallet/reroll  { id: a roll's id (state.rolls), req }  (Google sign-in required)
// The monthly reroll: what that drop gave goes back and it is rolled again. { ok, from, got: { draws: [{ rarity, item, dup,
// roll }] }, refund, balance, state }. Refusals: 409 used (this month's is spent) / gone (too old, a gift, or already
// rerolled), 402 funds (a duplicate's mangos were already spent). See functions/_wallet.js.
import { endpoint, options, walletReroll } from '../../_wallet.js';

export const onRequestOptions = options;
export const onRequestPost = endpoint((env, user, body) => walletReroll(env, user, body));
