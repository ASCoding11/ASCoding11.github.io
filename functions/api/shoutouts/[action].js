// /api/shoutouts/<action>: College Shoutouts (shoutouts/index.html and the home page). All of it lives in functions/_shoutouts.js.
//   GET   list
//   POST  create · remove · cheer · report   (need "Authorization: Bearer <Firebase ID token>" from a Google sign-in)
import { handle } from '../../_shoutouts.js';

export const onRequest = ({ request, env, params }) => handle(request, env, String(params.action || ''));
