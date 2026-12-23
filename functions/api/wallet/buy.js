// POST /api/wallet/buy  { what: a drop ('draw-1', 'drop:boostball', 'drop:boostball:decal*5'), req: a random id for this click }  (Google sign-in required)
// Buys it with the wallet's mangos in one Firestore transaction: { ok, pack, spent, got, refund, balance, state }.
// Refusals: 402 funds, 409 duplicate / chance (one item on its own), 400 unknown / money. See functions/_wallet.js.
import { endpoint, options, walletBuy } from '../../_wallet.js';

export const onRequestOptions = options;
export const onRequestPost = endpoint((env, user, body) => walletBuy(env, user, body));
