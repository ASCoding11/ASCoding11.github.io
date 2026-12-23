/*
 * The things you hold in Bed Battles, as 16 x 16 pixel art: the same picture is the icon in the hotbar and the shop and,
 * cut out of card one pixel thick, the thing in your hand. Drawing only; index.html decides who holds what.
 *   const G = BBGear({ THREE, MK, PK, TEAMS, SL })
 *   G.geo(name, tier, team) -> geometry of blade, pick, axe (tiers 0-3), shears, bow, pillow, bun, ember, seed. A tool stands up
 *                              along +y with the hand at the origin and its working side toward -z; the bow stands in the
 *                              x-y plane with its string tips at x = 0.24, y = +-0.3.
 *   G.icon(name, tier, team)  -> the picture as an <svg> (vest too)
 * A picture is rows of letters, each a colour of its palette; '.' is empty and 'o' the dark line round it.
 */
(function () {
  'use strict';
  window.BBGear = function (X) {
    const { MK, PK, TEAMS, SL } = X;
    const PIC = {
      blade: [
        '..............oo', '............ooho', '...........ohho.', '..........ohhbo.', '.........ohhbdo.', '........ohhbdo..', '..oo...ohhbdo...', '.oggo.ohhbdo....',
        '.oGggohhbdo.....', '..oGggobdo......', '...oGggoo.......', '...owGggo.......', '..owWoGggo......', 'oowWo.oGgo......', 'ogpo...oo.......', 'oooo............'],
      pick: [
        '....oooooo......', '...ohhhhhboo....', '...obbbbhhhbo...', '....oooodbbhbo..', '........oowdhbo.', '........owWodbo.', '.......owWo.obho', '......owWo..obho',
        '.....owWo...obho', '....owWo....obbo', '...owWo.....odbo', '..owWo.......oo.', '.owWo...........', 'owWo............', 'oWo.............', '.o..............'],
      axe: [
        '................', '......oooo......', '....oohhbbo.oo..', '...ohhbbbbdowwo.', '..ohhbbbbbdwWo..', '..ohbbbbbdwWo...', '..ohbbbbdwWo....', '..ohhbbowWo.....',
        '..ohhbowWo......', '...ooowWo.......', '....owWo........', '...owWo.........', '..owWo..........', '.owWo...........', '.oWo............', '..o.............'],
      shears: [
        '................', '..........oo....', '.........ohbo...', '........ohbdo...', '.......ohbdo.oo.', '......ohbdo.ohbo', '......obdoohhbdo', '.......ogohhbdo.',
        '......orogbbdo..', '....oorrooooo...', '...orroorro.....', '..orroo.orro....', '..oro..oorro....', '..orrooorro.....', '...orrrroo......', '....oooo........'],
      bow: [
        '.....ooo........', '....owwco.......', '...owWoo........', '..owWo..........', '..oWo...........', '.owWo...........', '.owo............', 'ogGo............',
        'ogGo............', '.owo............', '.owWo...........', '..oWo...........', '..owWo..........', '...owWoo........', '....owwco.......', '.....ooo........'],
      bowI: [   // the bow as an icon, with its string
        '.........oooooo.', '.......oowwwwco.', '......owwWWoos..', '.....owWoo..s...', '....owWo...s....', '...owWo...s.....', '..ogGo...s......', '..ogGo..s.......',
        '.owWo..s........', '.owWo.s.........', '.owWos..........', '.owWs...........', '.owso...........', '.oco............', '..o.............', '................'],
      pillow: [
        '................', '.oo..........oo.', 'occooooooooooeeo', 'oclllllllllllleo', '.ollllllllllmlo.', '.olllllccllllmo.', '.ollllccccllmmo.', '.olllcccccclmmo.',
        '.olllcccccclmmo.', '.ollllccccllmmo.', '.olllllccllmmmo.', '.olmllllmmmmmmo.', 'oeemmmmmmmmmmeeo', 'oeeooooooooooeeo', '.oo..........oo.', '................'],
      ember: [
        '.......oo.......', '......ofo..o....', '.....offo.ofo...', '.....offfoffo...', '....offyfofffo..', '...offyyfffyfo..', '...ofyyyyfyyffo.', '..offyywyyyyyfo.',
        '..ofyywwwwyyyfo.', '..ofyywwwwwyyfo.', '..ofyywwwwwyyfo.', '..offyywwwyyffo.', '...offyyyyyffo..', '....offffffoo...', '.....oooooo.....', '................'],
      seed: [
        '..........ooo...', '.......oooLlo...', '......olloLo....', '......oLlLo.....', '.....oogggoo....', '....oghhbbggo...', '...oghhbbbbddo..', '...ohhbgbbgbdo..',
        '...ohbbgbbgbdo..', '...ohbbgbbgbdo..', '...obbbgbbgddo..', '...ogbbbbbbddo..', '....ogbbbdddo...', '.....ooddddo....', '.......oooo.....', '................'],
      bun: [
        '................', '................', '.....oooooo.....', '...oohhhhhboo...', '..ohhchhbbcbbo..', '.ohhhhbbbbbbbdo.', '.ohcbbbcbbbcbdo.', 'ohhbbbbbbbbbbddo',
        'obbbbcbbbbbdbddo', 'odbbbbbbbbddddeo', 'oedddddddddddeeo', '.offffffffffffo.', '.oFFFFFFFFFFFFo.', '..oooooooooooo..', '................', '................'],
      arrow: [
        '...........ooooo', '...........ohhbo', '............obbo', '...........owobo', '..........owWooo', '.........owWo...', '........owWo....', '.......owWo.....',
        '......owWo......', '..ooo.oWo.......', '..orroWo........', '.oorrwo.........', 'offorroo........', 'offfoorro.......', '.offo.ooo.......', '..oo............'],
      vest: [
        '................', '..oooo....oooo..', '.ohhbboooobbbdo.', '.ohbbbbooobbbdo.', 'ohhbbbbbbbbbbddo', 'ohbbbbbbbbbbbbdo', 'ohbbobbttbbobbdo', '.ooobbttttbbooo.',
        '...ohbbttbbbdo..', '...ohbbbbbbbdo..', '...ohbbbbbbbdo..', '...odddddddddo..', '...ohbbbbbbbdo..', '...ohbbbbbbddo..', '...oddddddddeo..', '...oooooooooo...']
    };
    const TIER = [   // h light, b middle, d dark, o the line round it, g G the guard, p the pommel
      { h: '#d9b077', b: '#b98a50', d: '#94683a', o: '#4a2f1c', g: '#a87844', G: '#7c5430', p: '#7c5430' }, { h: '#b4b6bd', b: '#8d9099', d: '#686b76', o: '#2f3038', g: '#a87844', G: '#7c5430', p: '#8d9099' },
      { h: '#ffffff', b: '#d3d9e4', d: '#98a2b6', o: '#343a4a', g: '#f0c45c', G: '#b8842c', p: '#d9503f' }, { h: '#d8fff7', b: '#5fe0d0', d: '#2ba39f', o: '#123f48', g: '#8f7bf0', G: '#5b48b8', p: '#d8fff7' }];
    const VEST = [TIER[2], { h: '#e0b37c', b: '#c48d58', d: '#a06c3e', e: '#7a4a2c', o: '#432714' }, { h: '#f7f9fc', b: '#c9ced8', d: '#98a0af', e: '#7b8394', o: '#343a4a' }, { h: '#d6fff6', b: '#5fd8c8', d: '#35a8a2', e: '#22807f', o: '#123f48' }];
    const OWN = {
      shears: { h: '#ffffff', b: '#d3d9e4', d: '#98a2b6', g: '#f0c45c', r: '#e0503f', o: '#3a2430' }, bow: { c: '#fff1dc', s: '#f4ecdf', g: '#8f7bf0', G: '#5b48b8', o: '#3a2114' },
      ember: { f: '#f0602c', y: '#ffb43c', w: '#fff3b8', o: '#7a1f1a' }, seed: { h: '#c4f0b4', b: '#7ccc7c', d: '#4c9c5c', g: '#3f8650', l: '#8fd860', L: '#5aa83c', o: '#1f4630' },
      bun: { h: '#ecb566', b: '#d28f42', d: '#b06f2e', e: '#935824', c: '#fff1dc', f: '#f3d49c', F: '#d9ae6c', o: '#4f2a14' }, arrow: { h: '#ffffff', b: '#c4ccda', r: '#ff6f5e', f: '#fff1dc', o: '#33262e' }
    };
    const pal = (name, tier, team) => {
      const P = Object.assign({ w: '#9a6c40', W: '#6f4a2a', o: '#33222a' }, OWN[name] || TIER[tier]);
      if (name === 'pillow') { const c = TEAMS[team].col; Object.assign(P, { c, l: '#fff8ee', m: '#dfd0dc', e: TEAMS[team].dark, o: '#3a2f4c' }); }
      if (name === 'vest') Object.assign(P, VEST[tier], { t: TEAMS[team].col });
      if (name === 'pick' || name === 'axe') P.o = TIER[tier].o;
      return P;
    };
    // where the hand holds it [x, y from the top], and how it is turned: 1 a diagonal picture stood upright, 2 left facing you
    const GRIP = { blade: [3, 13, 1], pick: [3.5, 12.5, 1], axe: [3.5, 12.5, 1], shears: [5, 12, 1], ember: [8, 12, 0], seed: [8, 12, 0], bun: [8, 11, 0], bow: [2, 8, 2], pillow: [8, 13, 2] };
    const cache = new Map(), once = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
    const geo = (name, tier, team) => once([name, tier || 0, name === 'pillow' ? team || 0 : ''].join(), () => {
      const s = name === 'bow' ? 0.6 / 15 : 0.04, [gx, gy, how] = GRIP[name], P = PIC[name], solid = (x, y) => y >= 0 && y < 16 && x >= 0 && x < 16 && P[y][x] !== '.';
      const puff = name === 'pillow' ? (x, y) => { let d = 4; for (let r = 1; r < 4; r++) if (d === 4 && !(solid(x - r, y) && solid(x + r, y) && solid(x, y - r) && solid(x, y + r))) d = r; return s * (1.4 + d); } : name === 'bun' || name === 'seed' ? (x, y) => s * (solid(x - 2, y) && solid(x + 2, y) && solid(x, y - 2) && solid(x, y + 2) ? 7 : 4) : s * 1.15;
      const g = PK.slab(P, pal(name, tier || 0, team || 0), s, puff); MK.at(g, -gx * s, -(16 - gy) * s, 0);
      if (how === 1) { MK.at(g, 0, 0, 0, 0, 0, Math.PI / 4); MK.at(g, 0, 0, 0, 0, -Math.PI / 2, 0); }
      g.computeBoundingSphere(); return g;
    });
    const icon = (name, tier, team) => PK.svg(PIC[name === 'bow' ? 'bowI' : name], pal(name, tier || 0, team || 0));
    return { geo, icon, PIC, pal };
  };
})();
