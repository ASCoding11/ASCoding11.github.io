// Outline: name the country from its shape
import { six } from './_six.mjs';
import { mode } from './_daily.mjs';
// how much of the picture the shape fills, and how much of it differs from the last time this looked
const look = t => t.eval(() => { const c = document.querySelector('#shape'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, now = [], old = window.__shape || []; for (let i = 3; i < d.length; i += 4) now.push(d[i] > 200); window.__shape = now; return [now.filter(x => x).length / now.length, now.filter((x, i) => x !== old[i]).length / now.length]; });
const SHAPE = 'the shape is drawn, and is another one for another country';
export default six('outline', {
  rules: { [SHAPE]: async t => { const [a] = await look(t); await mode(t, 'free'); const [b, other] = await look(t); t.check(a > 0.02 && b > 0.02, `the shapes fill ${(a * 100).toFixed(1)}% and ${(b * 100).toFixed(1)}% of their pictures`); t.check(other > 0.02, `the shape of another country differs in only ${(other * 100).toFixed(1)}% of its picture`); } },
  breaks: [{ name: 'the shape is always France', find: 'G.drawShape(c, st.answer,', put: "G.drawShape(c, 'fr',", test: SHAPE }],
});
