// Unfurl: name the country from its flag, one more tile of it after every wrong guess
import { six } from './_six.mjs';
export default six('unfurl', {
  after: async (t, wrong) => t.same(await t.eval(() => [document.querySelectorAll('#tiles .off').length, document.querySelector('#img').naturalWidth > 0]), [wrong + 1, true], 'tiles lifted, and the flag is there'),
  breaks: [{ name: 'a wrong guess lifts no tile', find: 'Math.min(6, 1 + info.wrong)', put: '1', test: 'a wrong country shows how far off it is, the right one wins' }],
});
