/*
 * The little pictures of the idle games (Mine, Woodshop, Garage), drawn in code, so they look the same on every computer.
 * Emoji don't: each system draws its own, some lack the newer ones, and they have no outline to stand out on a coloured chip.
 *
 *   TycoonIcons.html(s)              s with every emoji it knows swapped for a drawing (s is HTML already: escape first)
 *   TycoonIcons.svg('⭐')            one drawing as SVG text, '' when there is none ('\uE001', of no emoji, is a plank)
 *   TycoonIcons.page(el)             swaps the ones written in a page's own HTML (every element with class tic)
 *   TycoonIcons.draw(ctx, '⭐', x, y, size)   the same drawing on a canvas, its middle at x, y; false when there is none
 *
 * One style for all: a 32 x 32 square, flat colours, one darker or paler patch, a dark outline 2 thick (the game's --ink), round
 * corners. An icon is a list of layers, drawn in order: [colour, path] has the outline, ['-' + colour, path] has none, and
 * ['~' + colour + width, path] is a line. SVG text takes the size of the words round it (1.25em, class ti).
 */
(function (root) {
  'use strict';
  var INK = '#1f2a44', C = { sun: '#ffd23f', gold: '#ffb21f', amber: '#ff8a1f', red: '#ff5a5f', deep: '#d63a40', pink: '#ff9fc6', rose: '#ff6fa8', vio: '#b28dff', sky: '#6cd3ff', blue: '#3f8cff', leaf: '#3ecf6d', pine: '#1fa257', wood: '#d79a55', bark: '#8f5a30', skin: '#f6c9a0', w: '#ffffff', pale: '#e8eef8', grey: '#b9c6da', slate: '#5d6f92', ink: INK };
  function o(x, y, r) { return 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + r * 2 + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -r * 2 + ' 0z'; }
  function box(x, y, w, h, r) { r = r || 0; return 'M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + r + 'v' + (h - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + -r + ' ' + r + 'h' + -(w - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + -r + ' ' + -r + 'v' + -(h - 2 * r) + 'a' + r + ' ' + r + ' 0 0 1 ' + r + ' ' + -r + 'z'; }
  function ring(n, r1, r2, x, y, off) { var s = ''; for (var i = 0; i < n * 2; i++) { var a = (i / n) * Math.PI + (off || 0), r = i % 2 ? r2 : r1; s += (i ? 'L' : 'M') + (x + Math.sin(a) * r).toFixed(2) + ' ' + (y - Math.cos(a) * r).toFixed(2); } return s + 'z'; }
  function flower(n, r, d, x, y) { var s = ''; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; s += o(+(x + Math.sin(a) * d).toFixed(2), +(y - Math.cos(a) * d).toFixed(2), r); } return s; }
  var STAR = ring(5, 13.4, 6.2, 16, 17);
  var I = {
    // marks
    '⭐': [['sun', STAR], ['-w', 'M11.2 13.6l3-.5 1.3-2.8c.5.9-.2 3.6-1.2 4.2-1 .5-2.6.1-3.1-.9z']],
    '🌟': [['sun', ring(5, 11.4, 5.4, 16, 18)], ['-w', 'M12 15.2l2.4-.4 1-2.3c.4.8-.2 2.9-1 3.3-.8.4-2.1.1-2.4-.6z'], ['~gold2.2', 'M16 1.6v2.6M4.5 6.5l1.8 1.8M27.5 6.5l-1.8 1.8']],
    '⚡': [['amber', 'M18.8 2.6L6.4 18.2h7.4l-1.9 11.2L25.6 13h-7.8z']],
    '💜': [['rose', 'M16 27.8C6.3 20.6 3 16.2 3 11.5 3 7.6 5.9 4.9 9.4 4.9c2.8 0 5.1 1.5 6.6 4 1.5-2.5 3.8-4 6.6-4 3.5 0 6.4 2.7 6.4 6.6 0 4.7-3.3 9.1-13 16.3z'], ['-w', 'M6.3 11.7c0-2 1.2-3.4 2.9-3.5.9 0 1 1.1.2 1.5-1 .5-1.3 1.2-1.4 2.2-.1.9-1.7.8-1.7-.2z']],
    '🏅': [['blue', 'M8.5 2.5h6l3 8-5 3z'], ['red', 'M23.5 2.5h-6l-3 8 5 3z'], ['sun', o(16, 20, 8.6)], ['-gold', ring(5, 5.2, 2.5, 16, 20.3)]],
    '💤': [['sky', 'M4 12.5h11v3.6L9.6 23H15v4H3.5v-3.7l5.4-6.8H4z'], ['sky', 'M18.5 4H28v3.2l-4.8 5.6H28v3.7h-9.8v-3.3l4.7-5.5h-4.4z']],
    '⬆': [['leaf', 'M16 3l11 11.5h-6V28H11V14.5H5z']],
    '⏰': [['red', 'M3.4 10.5a5 5 0 0 1 6.9-6.6zM28.6 10.5a5 5 0 0 0-6.9-6.6z'], ['~ink3', 'M8.5 25l-2.7 3.3M23.5 25l2.7 3.3'], ['w', o(16, 17, 10.5)], ['~ink2.4', 'M16 11v6.3l4 2.4']],
    '📋': [['wood', box(5, 5, 22, 24, 3)], ['-w', box(8.2, 9, 15.6, 17, 1)], ['grey', box(11, 2.5, 10, 6, 2)], ['~leaf2.2', 'M10.5 15l1.5 1.6 2.6-3M10.5 21.5l1.5 1.6 2.6-3'], ['~slate2', 'M17 15.2h4.5M17 21.7h4.5']],
    '🎯': [['w', o(16, 16, 13)], ['-red', o(16, 16, 12)], ['-w', o(16, 16, 8.2)], ['-red', o(16, 16, 4.6)]],
    // money and shop
    '💰': [['gold', 'M12 9.5C6.5 13.5 4 18.5 4 22.5 4 27 7 29 16 29s12-2 12-6.5c0-4-2.5-9-8-13z'], ['gold', 'M11 3.5c1.7 1 3.3 1 5 0 1.7 1 3.3 1 5 0l-1.5 6h-7z'], ['~ink2.2', 'M19 16.8c-.8-1-1.8-1.4-3-1.4-1.8 0-3 .9-3 2.3 0 3.2 6.2 1.5 6.2 4.7 0 1.5-1.3 2.4-3.2 2.4-1.4 0-2.5-.5-3.3-1.5M16 13.6v13']],
    '💲': [['leaf', 'M3.5 5.5v9.2c0 .8.3 1.5.9 2.1l11.3 11.3a3 3 0 0 0 4.2 0l8.2-8.2a3 3 0 0 0 0-4.2L16.8 4.4a3 3 0 0 0-2.1-.9H5.5a2 2 0 0 0-2 2z'], ['w', o(9.3, 9.3, 2.2)], ['~w2.4', 'M21.7 15.5c-1.7-1.3-3.4-1.4-4.5-.3-2.4 2.4 4 3.7 1.7 6.1-1.1 1.1-2.9.9-4.4-.5M20.6 12.9l-7.2 9.7']],
    '🛒': [['~ink2.4', 'M11 12V9a5 5 0 0 1 10 0v3'], ['amber', 'M6 11h20l2 15.5a2.2 2.2 0 0 1-2.2 2.5H6.2A2.2 2.2 0 0 1 4 26.5z'], ['~w2.4', 'M11 16.5a5 5 0 0 0 10 0']],
    '🔔': [['gold', 'M12.5 25a3.5 3.5 0 0 0 7 0z'], ['sun', 'M16 3a9 9 0 0 1 9 9c0 6 1.5 8.5 3.5 11.5v1.5h-25v-1.5C5.5 20.5 7 18 7 12a9 9 0 0 1 9-9z'], ['~w2.2', 'M11 12a5 5 0 0 1 3.3-4.6']],
    '🛎': [['gold', 'M14 7h4v4h-4z'], ['~ink3', 'M12.5 6h7'], ['sun', 'M4 23a12 12 0 0 1 24 0z'], ['bark', box(3, 23, 26, 5, 2)], ['~w2.2', 'M9 19.5a8 8 0 0 1 4-4']],
    '👋': [['bark', box(14, 17, 4, 12, 1)], ['wood', 'M4 5h19l6 6.5-6 6.5H4z'], ['~bark2', 'M8.5 9.5H20M8.5 13.5H17']],
    '📣': [['red', 'M8 19h6l1.5 8.5h-5z'], ['w', 'M4 12h7v9H4a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 4 12z'], ['red', 'M11 12L25 4v25L11 21z'], ['~gold2.4', 'M28.5 13a5 5 0 0 1 0 7']],
    '📦': [['wood', 'M4 10l12-5.5L28 10v13.5L16 29 4 23.5z'], ['-bark', 'M17 16.3l10-4.7v11.2l-10 4.7z'], ['~ink2', 'M4 10l12 5.7L28 10M16 15.7V29'], ['~w2.6', 'M10.2 7.7l11.9 5.5v3.3']],
    '🎁': [['red', box(5, 14, 22, 15, 2)], ['red', box(3, 9, 26, 6, 1.5)], ['sun', 'M13.5 9h5v20h-5z'], ['sun', 'M16 9C10 9 7.5 7 8.5 4.5S15 3.5 16 9zM16 9c6 0 8.5-2 7.5-4.5S17 3.5 16 9z']],
    // wood and tools
    '🪵': [['bark', 'M9.5 8H26a4.5 8 0 0 1 0 16H9.5z'], ['~ink1.6', 'M16 12.5h7M18 19.5h7'], ['wood', 'M9.5 8a6 8 0 1 0 .01 0z'], ['~bark1.8', 'M9.5 12a3 4 0 1 0 .01 0z'], ['-bark', o(9.5, 16, 1.2)]],
    '\uE001': [['#f2c77e', 'M2.5 20l8-9.5h19l-8 9.5z'], ['wood', 'M2.5 20h19v5.5h-19z'], ['wood', 'M21.5 20l8-9.5V16l-8 9.5z'], ['~wood1.8', 'M12 14h11M9.5 17h9']],
    '🪚': [['pale', ring(12, 13.6, 10.6, 16, 16, 0.1)], ['-grey', o(16, 16, 8.2)], ['sun', o(16, 16, 3.8)]],
    '🔨': [['wood', 'M14 12h5v15a2.5 2.5 0 0 1-5 0z'], ['slate', 'M7 4h15c3.5 0 5.5 2.5 6 6-2.5-1.5-4.5-1.5-6.5-1V13H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z'], ['-grey', box(7.2, 6, 11, 2.4, 1.2)]],
    '🖌': [['blue', 'M17 15.5L26 4.2a2 2 0 0 1 3 2.6L19.5 18z'], ['grey', 'M13.5 15l5.8 5-2 2.5-6-5z'], ['rose', 'M11.5 17.2l6 5.2c-1.5 5.2-8 7.6-14 4.6 3-1 3-2.5 3.3-5.2.2-2.5 2.2-4.4 4.7-4.6z']],
    '🪓': [['wood', 'M21.5 6.5l3.5 3L8.3 29.2a2.3 2.3 0 0 1-3.5-3z'], ['pale', 'M12.5 6.5C16 2.5 21 2 25.5 4.5L28.5 7c1.7 4.7.5 9.3-3.8 12.5-.6-3.7-2.2-5.9-5-7.7-2.5-1.6-4.7-2.7-7.2-5.3z'], ['-red', 'M20.3 6.3l4.7 4-2.2 2.6-4.7-4z']],
    '🎒': [['~ink2.6', 'M12 7V5.5a4 4 0 0 1 8 0V7'], ['red', 'M6 15a10 9 0 0 1 20 0v11a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z'], ['sun', 'M9.5 18.5h13V26a1.5 1.5 0 0 1-1.5 1.5H11A1.5 1.5 0 0 1 9.5 26z'], ['~ink2', 'M9.5 21.5h13M16 21v2.5']],
    '🥾': [['bark', 'M8 3.5h11.5V16l7 3.2c1.8.8 2.5 2.3 2.5 4.3V25H6l2-9z'], ['wood', box(5, 24.5, 24.5, 4, 1.5)], ['~sun2', 'M15 8h4M15 12h4M17 16.5l3.5-1.5']],
    '🪑': [['red', 'M7 3h3.5v26H7zM21.5 3H25v26h-3.5z'], ['red', 'M9 4.5h14v4.5H9z'], ['red', 'M9 11.5h14V15H9z'], ['wood', box(5, 17, 22, 5, 1.5)]],
    '🚜': [['grey', 'M3 9h3v14h7v3H3z'], ['~ink2.4', 'M13 16V5h9l3 10'], ['sun', 'M12 15h14a3 3 0 0 1 3 3v7H12z'], ['slate', o(16, 25.5, 3.5) + o(25.5, 25.5, 3.5)]],
    '👷': [['sun', 'M5 20.5a11 11 0 0 1 22 0z'], ['sun', 'M12.8 20.5V8.2a1.7 1.7 0 0 1 1.7-1.7h3a1.7 1.7 0 0 1 1.7 1.7v12.3z'], ['gold', box(2.5, 20, 27, 5.5, 2.5)], ['~w2', 'M8 17.5a8 8 0 0 1 2.3-5']],
    '💪': [['skin', 'M10 3.5l5.5 1v5l-3.5.5.5 6c2.5-3 7.5-4 11.5-1.5s6 7.5 3.5 11C25 28.5 20 29 14 28.5 7 28 4 24.5 4 18.5 4 13 6.5 7.5 10 3.5z'], ['~bark1.8', 'M13 21c1-2.5 3.5-4 6-3.7']],
    // the places
    '🌲': [['bark', 'M13.5 23h5v6h-5z'], ['pine', 'M16 2.5l7.5 9h-3.3l6 7h-3.4l4.7 6H4.5l4.7-6H5.8l6-7H8.5z'], ['-leaf', 'M16 5.5l4 5h-3.2l3.5 6h-3l2 5.5H16z']],
    '🌳': [['bark', 'M13 20h6l1 9h-8z'], ['leaf', 'M16 3a7.5 7.5 0 0 1 7.2 5.3A6.6 6.6 0 0 1 22.5 21h-13A6.6 6.6 0 0 1 8.8 8.3 7.5 7.5 0 0 1 16 3z'], ['-pine', 'M27.3 13.5a6 6 0 0 1-5 6.5H9.8a6 6 0 0 1-3.5-1.5c7 1.2 16.5 0 21-5z']],
    '🍁': [['~bark2.6', 'M16 20v9'], ['amber', 'M16 2.5l3 5.5 3.5-1.5-.8 6 5.8-1-1.5 3.5 3 2.5-6.5 3.5.8 3L16 22.5 8.7 24l.8-3L3 17.5 6 15l-1.5-3.5 5.8 1-.8-6L13 8z'], ['~red1.8', 'M16 9v11M16 16.5l4.5-3.5M16 16.5L11.5 13']],
    '❄': [['~ink5.6', 'M16 3.5v25M5.2 9.75l21.6 12.5M26.8 9.75L5.2 22.25'], ['~sky3', 'M16 3.5v25M5.2 9.75l21.6 12.5M26.8 9.75L5.2 22.25'], ['w', ring(6, 5.2, 4.5, 16, 16)]],
    '🔥': [['red', 'M17 2.5c.5 5 8.5 8.5 8.5 16.5 0 6-4.2 10.5-9.5 10.5S6.5 25 6.5 19c0-4 2-6.5 4-8.5.3 2.2 1 3.5 2.5 4C12.5 9.5 14 5 17 2.5z'], ['-sun', 'M16.5 14c.5 3 4.5 4.5 4.5 9 0 3-2.2 5-5 5s-5-2-5-5c0-2 1-3.5 2-4.3.3 1.2.8 1.8 1.7 2-.2-2.7.3-5 1.8-6.7z']],
    '🌸': [['pink', flower(5, 5.3, 7.6, 16, 16.5)], ['-pink', o(16, 16.5, 7)], ['sun', o(16, 16.5, 3.4)]],
    '🌱': [['~ink5', 'M16 29V16'], ['~pine2.4', 'M16 29V16'], ['leaf', 'M16 18C16 10.5 11 6.5 3 7c0 8 5 12 13 11z'], ['leaf', 'M16 15.5c-.5-7 4.5-11.5 13-11 0 7.5-5 12-13 11z']],
    '♨': [['deep', box(4, 17, 24, 12, 2)], ['-ink', 'M11 29v-3.5a5 5 0 0 1 10 0V29z'], ['-amber', 'M13 29v-2.5a3 3 0 0 1 6 0V29z'], ['~ink4.6', 'M9.5 13c-2.5-3 2.5-5 0-9M16 13c-2.5-3 2.5-5 0-9M22.5 13c-2.5-3 2.5-5 0-9'], ['~w2.2', 'M9.5 13c-2.5-3 2.5-5 0-9M16 13c-2.5-3 2.5-5 0-9M22.5 13c-2.5-3 2.5-5 0-9']],
    '🏠': [['w', 'M6.5 14h19v14.5h-19z'], ['blue', 'M13 19h6v9.5h-6z'], ['amber', 'M16 3l14 12-2.6 3L16 8.5 4.6 18 2 15z']],
    '🏡': [['w', 'M4 14h15v14.5H4z'], ['vio', 'M9 20h5v8.5H9z'], ['red', 'M11.5 4.5L22 14.5l-2 2.5-8.5-7.7L3 17l-2-2.5z'], ['bark', 'M23.5 22h3v7h-3z'], ['leaf', o(25, 18, 5.5)]],
    '🏨': [['wood', 'M5 10h22v19H5z'], ['amber', 'M16 2.5L30 9.5v3H2v-3z'], ['sky', 'M8.5 15h4v4h-4zM19.5 15h4v4h-4z'], ['bark', 'M13 21.5h6V29h-6z']],
    '🌉': [['sky', 'M3 23h26v5.5H3z'], ['wood', 'M2.5 16C10 8.5 22 8.5 29.5 16v5h-4.5a9 7 0 0 0-18 0H2.5z'], ['~ink2.2', 'M5 14V7.5M12.3 10.5V5M19.7 10.5V5M27 14V7.5'], ['~bark2.2', 'M4 8.5c7-5 17-5 24 0']],
    '⛵': [['~ink2.6', 'M15 4v19'], ['w', 'M17 3.5c6 4 9 9.5 9.5 16H17z'], ['red', 'M13 7c-1.5 5-4 9.5-8 12.5h8z'], ['wood', 'M3 22h26c-1 4-3.5 6.5-7 6.5H10C6.5 28.5 4 26 3 22z']],
    '🌊': [['blue', 'M2.5 28.5C3 15 9.5 5 18.5 5c6 0 10 4 10 8.5-2-2.5-6.5-3.5-9-.5-3 3.5-.5 9.5 10 9v6.5z'], ['~w2.4', 'M7.5 24C9 16 13 10 19 9'], ['~sky2.4', 'M13 25c4 1.5 9 1.5 13 .5']],
    // who buys
    '🏫': [['~ink2.4', 'M16 8V2'], ['red', 'M16.8 2.5h6.4v4.2h-6.4z'], ['amber', 'M3 16h26v13H3z'], ['amber', 'M9.5 29V13.5L16 7.5l6.5 6V29z'], ['w', o(16, 16, 2.6)], ['blue', 'M13.2 22.5h5.6V29h-5.6z'], ['-w', 'M5 19.5h2.8v3.4H5zM24.3 19.5h2.8v3.4h-2.8z']],
    '🥐': [['wood', 'M3.5 23.5C2 14 8 5.5 17 5.5c6 0 11 4 12 9.5.5 3-2.5 4-4.5 2-2-2.2-4.5-3-7-2-3 1.2-4.5 4-5 8-.4 3.5-8 4.5-9 .5z'], ['~bark2', 'M5.5 15.5l6 3.5M11 8.5l4 6M19.5 6l-.5 8M27 10.5l-5 4.5']],
    '🐄': [['pale', 'M5.5 8.5L2 6.5c-.5 4 1 6.5 4.5 7zM26.5 8.5L30 6.5c.5 4-1 6.5-4.5 7z'], ['w', 'M7 8c0-2 4-3.5 9-3.5S25 6 25 8l-1 13H8z'], ['-slate', 'M8 8.2C8.5 6.5 11 5.7 14 5.5c.5 5-1.5 9-5.4 10z'], ['rose', box(6, 18.5, 20, 10.5, 5)], ['~ink2.4', 'M12 23v1M20 23v1M12 13v1M20 13v1']],
    '🚒': [['~grey2.6', 'M4 8.5L19 5.5'], ['red', 'M2.5 11.5H19V9h6l4.5 7v8.5h-27z'], ['sky', 'M21.5 11.5h2.5l2.6 4.5h-5.1z'], ['-sun', 'M3.5 17.5h15.5v2.6H3.5z'], ['slate', o(9, 25, 3.6) + o(23, 25, 3.6)]],
    '📚': [['red', box(3, 22, 26, 7, 1.5)], ['-w', 'M9 24h19v3H9z'], ['blue', box(5, 14.5, 23, 7.5, 1.5)], ['-w', 'M5.8 16.7H22v3H5.8z'], ['leaf', box(4, 7, 22, 7.5, 1.5)], ['-w', 'M9.5 9.2h15.7v3H9.5z']],
    '🎺': [['~ink6', 'M9 17.5a4 4 0 0 0 0 8h9a4 4 0 0 0 0-8'], ['~sun2.6', 'M9 17.5a4 4 0 0 0 0 8h9a4 4 0 0 0 0-8'], ['sun', 'M3 15.5h15c5 0 8-3 10.5-8v19c-2.5-5-5.5-8-10.5-8H3z'], ['gold', 'M10 9.5h3v6h-3zM15 9.5h3v6h-3z']],
    // people's things
    '☕': [['~ink2.6', 'M23 14h2.5a4 4 0 0 1 0 9H23'], ['w', 'M4.5 11.5H23V22a6.5 6.5 0 0 1-6.5 6.5H11A6.5 6.5 0 0 1 4.5 22z'], ['-bark', box(6, 13, 15.5, 3, 1)], ['~slate2.2', 'M10.5 8c-1.5-2 1.5-3 0-5M17 8c-1.5-2 1.5-3 0-5']],
    '📱': [['ink', box(8.5, 2.5, 15, 27, 3)], ['-sky', box(10.8, 6, 10.4, 18.5, 1)], ['-w', box(14, 26, 4, 1.6, 0.8)], ['~w2', 'M13 10h6M13 14h4']],
    '😪': [['sun', o(16, 16.5, 12)], ['~ink2.2', 'M8.5 15c1 1.5 3.5 1.5 4.5 0M19 15c1 1.5 3.5 1.5 4.5 0M13 22c1.7-1.2 4.3-1.2 6 0'], ['sky', 'M22 18c2 2.5 2.5 4 2.5 5a2.5 2.5 0 0 1-5 0c0-1 .5-2.5 2.5-5z']],
    '🎻': [['bark', 'M20 11l7-7.5 2 2-7.5 7z'], ['amber', 'M12.5 10.5c2.2-1.6 5-1 6.5.5l2.5 2.5c1.5 1.5 2.1 4.3.5 6.5-1 1.3-1.5 1.5-2 3.5-.7 3-4 5.5-8 4.5s-7.5-4.5-8.5-8.5 1.5-7.3 4.5-8c2-.5 3.2 0 4.5-1z'], ['~ink2', 'M10 22l12-12M13.5 15l4 4']],
    '🔦': [['-sun', 'M20 3.5l8.5 8.5 2-9.5z'], ['slate', 'M16.5 11L7 20.5a2.5 2.5 0 0 0 0 3.5l1 1a2.5 2.5 0 0 0 3.5 0L21 15.5z'], ['red', 'M14 10l5.5-5.5 8 8L22 18z'], ['~w2.2', 'M11 19.5l2-2']],
    '📺': [['~ink2.6', 'M10.5 2.5L16 8l5.5-5.5M9.5 28.5h13'], ['blue', box(2.5, 7.5, 27, 18.5, 3.5)], ['w', 'M13 12l8.5 4.7-8.5 4.8z']]
  };
  function hex(c) { return C[c] || c; }
  function parse(l) { var k = l[0], line = k.charAt(0) === '~', bare = k.charAt(0) === '-', m = line ? /^~([a-z]+)([\d.]+)$/.exec(k) : null; return line ? { stroke: m[1], w: +m[2] } : { fill: bare ? k.slice(1) : k, w: bare ? 0 : 2 }; }
  function clean(e) { return e.replace(/\uFE0F/g, ''); }
  var made = {};
  function svg(e) {
    e = clean(e); if (made[e] != null) return made[e]; if (!I[e]) return (made[e] = '');
    return (made[e] = '<svg class="ti" viewBox="0 0 32 32" aria-hidden="true" focusable="false">' + I[e].map(function (l) {
      var p = parse(l); function col(c) { return c === 'ink' ? 'var(--ink,' + INK + ')' : hex(c); }
      return '<path d="' + l[1] + '" ' + 'fill="' + (p.stroke ? 'none' : col(p.fill)) + '" stroke="' + (p.stroke ? col(p.stroke) : p.w ? col('ink') : 'none') + '" stroke-width="' + (p.w || 0) + '"/>';
    }).join('') + '</svg>');
  }
  var ANY = new RegExp('(?:' + Object.keys(I).join('|') + ')\\uFE0F?', 'g');
  function html(s) { return String(s).replace(ANY, function (e) { return svg(e); }); }
  function draw(x, e, cx, cy, size, ink) {
    e = clean(e); if (!I[e] || typeof Path2D === 'undefined') return false;
    x.save(); x.translate(cx - size / 2, cy - size / 2); x.scale(size / 32, size / 32); x.lineJoin = x.lineCap = 'round';
    I[e].forEach(function (l) {
      var p = parse(l), d = new Path2D(l[1]), dark = ink || INK;
      if (p.stroke) { x.strokeStyle = p.stroke === 'ink' ? dark : hex(p.stroke); x.lineWidth = p.w; x.stroke(d); return; }
      x.fillStyle = p.fill === 'ink' ? dark : hex(p.fill); x.fill(d); if (p.w) { x.strokeStyle = dark; x.lineWidth = 2; x.stroke(d); }
    });
    x.restore(); return true;
  }
  function page(el) { [].forEach.call((el || document).querySelectorAll('.tic'), function (e) { if (!e.firstElementChild) e.innerHTML = html(e.textContent); }); }
  if (typeof document !== 'undefined' && document.head) {
    var st = document.createElement('style'); st.textContent = '.ti{display:inline-block;width:1.25em;height:1.25em;vertical-align:-.28em;stroke-linejoin:round;stroke-linecap:round;overflow:visible;flex:none}'; document.head.insertBefore(st, document.head.firstChild);
  }
  var api = { html: html, page: page, svg: svg, draw: draw, names: Object.keys(I), has: function (e) { return !!I[clean(e)]; } };
  root.TycoonIcons = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
