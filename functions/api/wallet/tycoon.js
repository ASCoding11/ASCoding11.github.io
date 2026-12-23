// POST /api/wallet/tycoon  (Google sign-in required)
//   { game, what, req }       buys a tycoon game's pass or product with the wallet's mangos, in one Firestore transaction:
//                             { ok, what, kind ('pass' | 'product'), spent, grant (a product's grant, to apply once), balance, state }
//   { game, claim: [ids] }    the game has applied these grants: they are removed. { ok, claimed, state }
// Refusals: 402 funds, 409 owned / backlog / duplicate, 400 unknown / bad. See functions/_wallet.js (Tycoon perks).
import { endpoint, options, walletTycoon } from '../../_wallet.js';

export const onRequestOptions = options;
export const onRequestPost = endpoint((env, user, body) => walletTycoon(env, user, body));
