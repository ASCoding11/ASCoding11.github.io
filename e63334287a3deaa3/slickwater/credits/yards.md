# Yards: where things come from

Everything the Yards part draws (js/city/yards.js, js/sets.js, js/sets/) is our own, built in code: fences, gates, booths, cars, containers, signs, murals and ground paint. The four murals, the bills on the hoardings and every sign are drawn in js/sets/outdoor.js; none copies a real one. No models, scans or pictures were taken from anywhere for it.

The ground of a yard uses the site's own set of surface scans (`RP.Scans`), credited with the city's light and ground.

Names and signs are invented (Bastion Security, Form 88-C). "Pier 36" is a real place name.

Where lots, courts and piers lie (`assets/yards/lots.json`) is worked out by tools/yards/find.js from the city's own tiles, credited with the map.

The Hudson greenway by the cruise terminal, West 46th to 54th Street (js/sets/terminal.js): what stands there, how high and which color, was looked up in street photos by motocultrice and iragersh1 (Panoramax, May 2024, CC BY-SA 4.0). They were looked at only: no part of a photo is in the game.

Which lots are green (`assets/yards/green.json`) is measured by tools/yards/green.py from the National Agriculture Imagery Program's flights over New York and New Jersey, 2019 to 2024 (U.S. Department of Agriculture, public domain). Bigger lots were looked at in the same pictures one by one (tools/yards/seen.json). No picture is in the game.

- **The railway's open cut west of Tenth Avenue** (`js/city/railcut.js`): depths, banks and the service ramp measured in NOAA's laser scan "2017 NYC Topobathy Lidar" (public domain); which blocks are still open today seen in New York State's aerial photograph of 2024. Looked at and measured only, no picture is in the game.

- **Real ball courts and school yards** (`assets/yards/courts.json`, `schools.json`, `paved.json`): where the courts lie and which game they are for comes from the open data set "Athletic Facilities" (NYC Parks, NYC Open Data). Their colors, the painted yards, which yards are paved, and how full the car parks are and which way the cars stand (`full.json`) were read off the aerial photographs of New York State (2021 to 2024) and New Jersey (2023). Looked at and measured only: no picture is in the game, and painted yards are drawn from plain shapes.

- The cruise terminal's lower road and its two ramps (`js/sets/terminal.js`): place and heights from NOAA's laser scan "2017 NYC Topobathy Lidar" (public domain) and New York State's aerial photograph of 2024, measured only.

- **The ramps to the road tunnels** (`js/city/ramps.js`): lines and depths from NOAA's laser scan "2017 NYC Topobathy Lidar" (public domain) and New York State's aerial photograph of 2024, measured only. How such walls, rails and portals are built was seen on photos in the Wikimedia Commons categories "Battery Park Underpass", "Lincoln Tunnel Expressway" and "Dyer Avenue (Manhattan)"; looked at only, no picture is in the game.

- **The heliport at East 34th Street and the switchyard on 14th Street** (`js/sets/pads34.js`, `js/sets/switchyard.js`): outlines, lines and heights from NOAA's laser scan "2017 NYC Topobathy Lidar" (public domain) and New York State's aerial photograph of 2024, measured only. The power plant beside the yard was looked at in the Wikimedia Commons category "East River Generating Station"; no picture is in the game.

- **Pier 42's park, the steel of its old shed and the ferry landing at Corlears Hook** (`js/sets/pier42.js`, `js/sets/pier42data.js`, `js/sets/landings.js`): paths, beds, places to play and the barge traced by eye from New York State's aerial photograph of 2024 (tools/yards/pier42.py); the shed's height from NOAA's laser scan "2017 NYC Topobathy Lidar" (public domain). The outline of the land and the courts are OpenStreetMap's, as before.

- **The ball field at East 15th Street and Avenue C** (`js/sets/field15.js`): lines, clay and fences traced by eye from New York State's aerial photograph of 2024; no picture is in the game.
