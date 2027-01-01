/*
 * The credits, for players (Settings, then Credits): who made what the game is built from, in short. The full lists with every file are in
 * credits/*.md; whoever adds something there that asks to be named adds a line here too.
 * [what it is, who and which, licence, address]. Names and licences stay as they are in every language; the first column goes through RP.t().
 *   RP.Credits.LIST · RP.Credits.draw()
 */
(function () {
  'use strict';
  var SA4 = ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'], BY3 = ['CC BY 3.0', 'https://creativecommons.org/licenses/by/3.0/'], BY4 = ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'], CC0 = ['CC0 1.0', 'https://creativecommons.org/publicdomain/zero/1.0/'], MIT = ['MIT', ''], OFL = ['SIL OFL 1.1', ''], FREE = ['', ''], PD = ['Public Domain', ''], AP2 = ['Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0'];
  var C = RP.Credits = { LIST: [
    ['The city', 'New York\u2019s own public records. The city and the state did not make this game and do not endorse it.', [
      ['Buildings, streets, trees, parks', 'NYC Open Data: 3D Building Model, Building Footprints, Planimetric Database, Street Centerline, Street Tree Census, Parks Properties, GreenThumb Garden Info', FREE, 'https://opendata.cityofnewyork.us/'],
      ['What each house is, how old and how high', 'NYC Open Data: Primary Land Use Tax Lot Output (Department of City Planning), Department of Buildings permits and facade inspections', FREE, 'https://opendata.cityofnewyork.us/'],
      ['Who drew the old buildings', 'New York City Landmarks Preservation Commission: Individual Landmarks and Historic District Building Database', FREE, 'https://data.cityofnewyork.us/d/gpmc-yuvp'],
      ['Roofs and yards, seen from the air', 'New York State GIS Program Office, orthoimagery', FREE, 'https://gis.ny.gov/'],
      ['Heights and shapes of roofs, by laser from the air', '2017 NYC Topobathy Lidar, NOAA', PD, 'https://www.fisheries.noaa.gov/inport/item/64734'],
      ['Colors of walls, seen from the air', 'National Agriculture Imagery Program, US Department of Agriculture', PD, 'https://planetarycomputer.microsoft.com/dataset/naip'],
      ['Subway lines, stops and entrances', 'State of New York, data.ny.gov (MTA)', FREE, 'https://data.ny.gov/'],
      ['Paths, lawns, trees and benches in the parks', '\u00A9 OpenStreetMap contributors', ['ODbL 1.0', 'https://opendatacommons.org/licenses/odbl/1-0/'], 'https://www.openstreetmap.org/copyright'],
      ['Which kinds of shop stand where', 'Overture Maps Foundation, Places', ['CDLA Permissive 2.0', 'https://cdla.dev/permissive-2-0/'], 'https://overturemaps.org/'],
      ['The shore of New Jersey and Staten Island', 'US Census Bureau', FREE, ''],
      ['What old fronts look like', 'New York City Landmarks Preservation Commission, Library of Congress', FREE, ''],
      ['Street photographs we looked at. None is in the game', 'Panoramax: motocultrice, iragersh1, cquest, jmapb, spork_in_the_road', SA4, 'https://panoramax.xyz/'],
      ['Street photographs we looked at. None is in the game', 'Panoramax: jg13', ['Licence Ouverte 2.0', 'https://www.etalab.gouv.fr/licence-ouverte-open-licence/'], 'https://panoramax.xyz/'],
      ['Years, builders and what a front looks like', 'Wikipedia, Wikimedia Commons and Wikidata, read and looked at, not copied', FREE, 'https://www.wikipedia.org/']]],
    ['Sound', 'Cut, filtered and looped for the game.', [
      ['Under a bridge', '\u201CUnder the Williamsburg Bridge\u201D, Carlo Patrao', BY3, 'https://archive.org/details/aporee_39183_44758'],
      ['Fountains', '\u201CThe Fountain Beauty, NYPL\u201D, Carlo Patrao', BY3, 'https://archive.org/details/aporee_56099_64139'],
      ['Fountains', '\u201CAvenue of the Americas Fountain\u201D, Carlo Patrao', BY3, 'https://archive.org/details/aporee_58234_66787'],
      ['A street market', '\u201CStreet Vendors at Canal Street\u201D, Carlo Patrao', BY3, 'https://archive.org/details/aporee_53316_60922'],
      ['A kitchen', '\u201CA Restaurant in Chinatown\u201D, Carlo Patrao', BY3, 'https://archive.org/details/aporee_45099_51239'],
      ['Lunch hour', '\u201CMidtown Walk\u201D, Carlo Patrao', BY3, 'https://archive.org/details/aporee_57942_66363'],
      ['A highway', '\u201CFDR Drive\u201D, Carlo Patrao', BY3, 'https://archive.org/details/aporee_56095_64135'],
      ['A street before sunrise', '\u201CEarly morning Stanton St\u201D, mrogalsky', BY3, 'https://archive.org/details/aporee_31474_36164'],
      ['New York, recorded in the street', 'radio aporee ::: maps: Piotrek Zyla, Peter Stets, Carlo Patrao, David Pitt, Dia Dipasupil and others', ['Public Domain', ''], 'https://aporee.org/maps/'],
      ['Guns', 'The Free Firearm Sound Library, Ben Jaszczak and others', CC0, 'https://opengameart.org/content/the-free-firearm-sound-library'],
      ['Film sound libraries', 'University of Southern California, kept by the Internet Archive', CC0, 'https://archive.org/search?query=SSE_Library'],
      ['Instruments', 'University of Iowa Electronic Music Studios', FREE, 'https://theremin.music.uiowa.edu/MIS.html'],
      ['Drums', 'Patrick Callan', PD, 'https://archive.org/details/HeatDish'],
      ['Voices: made by a computer, not meant to sound like any real person', 'Kokoro-82M, hexgrad', AP2, 'https://huggingface.co/hexgrad/Kokoro-82M']]],
    ['People', 'Nobody in the game is meant to look like a real person.', [
      ['Faces', 'Synthetic Identity Faces, willalexm (changed)', BY4, 'https://huggingface.co/datasets/willalexm/synthetic-identity-faces'],
      ['Bodies, clothes and movement', 'Microsoft Rocketbox, \u00A9 2020 Microsoft Corporation', MIT, 'https://github.com/microsoft/Microsoft-Rocketbox'],
      ['Heads and expressions', 'MakeHuman, Mika Suominen', CC0, 'http://www.makehumancommunity.org/'],
      ['Movement', 'The 100STYLE Dataset, Ian Mason (changed)', BY4, 'https://ianxmason.github.io/100style/'],
      ['Movement', 'CMU Graphics Lab Motion Capture Database. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.', FREE, 'https://mocap.cs.cmu.edu/']]],
    ['Surfaces and lettering', '', [
      ['Brick, stone, wood, bark, small things', 'Poly Haven', CC0, 'https://polyhaven.com/'],
      ['Leaves and surfaces', 'ambientCG, Lennart Demes', CC0, 'https://ambientcg.com/'],
      ['Photographs in some adverts', 'StockSnap', CC0, 'https://stocksnap.io/'],
      ['The letters you are reading', 'Jost, Owen Earl. Hanken Grotesk, Alfredo Marco Pradil', OFL, ''],
      ['Letters on signs', 'Google Fonts: Anton, Bebas Neue, Lobster, Oswald, Playfair Display and others', OFL, 'https://fonts.google.com/'],
      ['Letters on signs', 'Permanent Marker, Yellowtail', AP2, 'https://fonts.google.com/']]],
    ['Programs', '', [
      ['Drawing in 3D', 'three.js, its authors', MIT, 'https://threejs.org/'],
      ['Unpacking the people', 'meshoptimizer, Arseny Kapoulkine', MIT, 'https://github.com/zeux/meshoptimizer']]],
    ['Made for this game', 'Story, missions, cars, guns, music, screens and every shop, company and brand. Any likeness to a real one is a coincidence.', []]
  ] };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function link(text, url) { return url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(text) + '</a>' : esc(text); }
  C.draw = function () {
    document.getElementById('credBody').innerHTML = C.LIST.map(function (s) {
      return '<section><h3>' + esc(RP.t(s[0])) + '</h3>' + (s[1] ? '<p>' + esc(RP.t(s[1])) + '</p>' : '') + (s[2].length ? '<dl>' + s[2].map(function (q) { return '<dt>' + esc(RP.t(q[0])) + '</dt><dd>' + link(q[1], q[3]) + (q[2][0] ? ' <small>' + link(RP.t(q[2][0]), q[2][1]) + '</small>' : '') + '</dd>'; }).join('') + '</dl>' : '') + '</section>';
    }).join('');
  };
  document.addEventListener('backroom:lang', function () { var e = document.getElementById('credits'); if (e && !e.hidden) C.draw(); });
})();
