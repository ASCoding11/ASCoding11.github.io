# The Villages, SoHo, Little Italy, the Lower East Side: what the buildings are based on

Looked at and read, never copied into the game (everything is drawn by our own code):

- Outlines, heights and setbacks: the City of New York's 3D building model and building footprints (NYC Open Data), as for the rest of the city.
- SoHo's iron fronts (which building is iron, its storeys, bays, date and kind of front): New York City Landmarks Preservation Commission, *SoHo–Cast Iron Historic District Designation Report* (LP-0768, 1973), and the commission's open data on individual landmarks and historic district buildings (NYC Open Data). Where the report gives no colour, bays or storeys, ours are estimated.
- The houses of the historic districts: the commission's building records of individual landmarks and historic districts (NYC Open Data, gpmc-yuvp): address, date, style, kind, material. Windows across, storeys, trim, brick shades and shops are estimated.
- Judson Memorial Church, Jefferson Market, Washington Square North, Grace Church, St Mark's in the Bowery, Cooper Union, the Astor Library, Colonnade Row, the police headquarters, the Tenement Museum: photographs in the Library of Congress (Detroit Publishing Company, Historic American Buildings Survey, Carol M. Highsmith Archive; no known restrictions).
- The other buildings: outlines and heights from the city's model, looks from written descriptions and general knowledge, not checked against a photograph.
- Beyond the lists (St George's, St Brigid's, St Anthony's, the Bowery mission, the Prince Street post office, the cinema, the chemist's, the lights on Mulberry Street, the meat market's canopies, the gate of the Mews): from general knowledge, on the city's outlines where there is a building.
- Haughwout Building, Bayard-Condict Building and others: photographs of the Historic American Buildings Survey and of the Detroit Publishing Company, Library of Congress (no known restrictions).

The sculpture before the Mercer Street towers is our own, of the size of the one that stands there; the figure on the roof of 250 East Houston Street likewise.

Shops, bars, hotels and brands have names of our own.

The flats, apartment houses, stables, garages, shops and lofts of `villageblocksdata.js`: address, date, style, material and kind from the Landmarks Preservation Commission's building records (NYC Open Data), outlines and heights from the City's 3D model. Storeys, windows, doors, signs and many wall colours are ours.

The churches, schools, clubs, banks and shops of `villagesleftdata.js`: which buildings, with their address, date, style and material, from the same Landmarks Preservation Commission records; outlines and heights from the City's 3D model. Their fronts are drawn from those words and from general knowledge, not traced or measured.

- `villagesabc.js` (Avenues B and C: the poets' cafe, the squat museum, the corner bar at 7th Street): outlines and heights from the City's building records already listed above; the fronts are from general knowledge, not from a photograph. The house taken for the squat museum is the likeliest of its row, not confirmed. The mural, the cafe's and the bar's names are ours.

- `villageplain.js`, `villageplainwest.js` (the ordinary houses of the East Village, the West Village, Hudson Square and NoHo): outline, height, kind, material and number of floors from the City's building records and 3D model already in our tiles. Cornices, stoops, windows and fire stairs are ours, after the kind of house, not after photographs of each one.

- `villagesknown.js` (the curry houses of First Avenue and 6th Street, the corner newsstand, the diner, the candy counter, the pastry shop, the butcher, the painted walls): the places from general knowledge, without photographs; names, signs and both wall paintings are our own designs.

- Colours: where tools/looks measured a house in the aerial photos, that; 14 more, brick red instead of the pale colour the records gave, were compared with aerial photos of the National Agriculture Imagery Program (USDA, public domain, 2022 and 2023) by `aircolours.py`; how well that works was tried on houses whose brick the Landmarks Preservation Commission's open data names. No picture is in the game.
- `villagesgarden.js` (the garden between the two slabs of Washington Square Village): the plan (red brick court, basin, planted bed, brick walks, the two cuts) from the government's aerial photos (USDA NAIP, public domain); its height from the City's building records. Which plants, the jets, benches and railings are a guess.
- `villagecolours.js` (129 houses): red, brown or white where the same aerial photos, eight flights together, clearly contradict our colour.
- 96-98 Prince Street, 137 Greene Street, 427-429 West Broadway, 147 Thompson Street and 156 Seventh Avenue South: the colour of their east walls looked up in the same aerial photos (2015).
- `villageironfloors.js`, the King and the Queen of Greene Street: how high the floor above the shops lies, from the public laser scan of New York of 2017 (NOAA 9306, public domain).

The bodies of the listed houses (setbacks, wings, courts, heights) and the storey heights of SoHo's iron fronts were measured in the 2017 laser scan of New York (NOAA, public domain; `tools/landmarks/villages/shapes.py`, `steps.py`, `ironstoreys.py`). The colours of 421 houses, and of 453-455 and 476-478 Broome Street and seven more iron fronts, follow the air photos of the National Agriculture Imagery Program (US Department of Agriculture, public domain).

110 Seventh Avenue South, the red cigar shop: its lot (24 m²) and height from the City's model; the boards, what they say and their order are ours, drawn from general knowledge and not from a photo. The words on the mosaic triangle of 1922 before it are the historic ones.
- `washington550` (`villageswest.js`): outline and full height from the City's 3D model; the open end with its track beds, the set-back floor and the planting are made from general knowledge of the building, not from photographs or drawings.
- `villagestoops.js`: the widths of the sidewalks come from the City's street map already in our tiles.
- The big and odd buildings between Canal and 14th Street (`villagebig.js`, made by `tools/landmarks/villages/big.py`): outlines, heights, kinds and colours from the City's data already in our tiles. What a school or hall is called is from general knowledge.
- St Brigid's (cast brownstone, copper roof with seven skylights a side, green cornice): a report on its restoration on amny.com, February 2012. How the work ended in 2013 was not read.
- The fire museum (Engine 30, Edward P. Casey, 1904: cut limestone, brick in diamonds, a brick balustrade) and Most Holy Redeemer (limestone, tower cut down in 1913): Daytonian in Manhattan, 2012 and 2016; the clocks and the copper cupola: amny.com, October 2003. Shapes of doors and windows are ours.
- Public School 122 (C. B. J. Snyder, 1894; the wing of pierced, folded metal and its canopy, 2018): fieldcondition.com, January 2018. The colours of its brick and of the fire museum's are guesses.
- The corner bars (`villagesbars.js`): from general knowledge, without photographs; names, signs and neon are ours. The green tower on Astor Place: outlines and steps from the City's data in our tiles, the roundness of its waves is ours.
- The community gardens (`villagesgreens.js`, made by `tools/landmarks/villages/gardens.py`): names and outlines from GreenThumb Garden Info (NYC Parks, NYC Open Data). The layout, sheds, signs and the tin flowers at La Plaza Cultural are ours; what stands in which garden is from general knowledge, without photographs.
- Heights of the parish hall of St Mark's, Grace Church's houses on Fourth Avenue, Judson's tower, 2 Fifth Avenue's wings, 143 Avenue B, Webster Hall, 688 Broadway, the bank on W 14th Street and the baths on Carmine Street: the City's 3D model in our tiles.
- `villagesseen.js`, `villagesturn.js`, `villagesphoto.js`: 107 houses compared with photographs by address on Wikimedia Commons in December 2026. The photographs were only looked at (colour of the wall, windows, floors, shutters, dormers, balconies, bays); no picture and no part of one is in the game, and shop names in them were replaced by ours. File names are the address, for example "185 West 4th Street.jpg", "183 West 4th Street.jpg", "421 East 6th Street.jpg", "17 Jones Street.jpg", "50 West 10th Street.jpg", "40 West 10th Street.jpg", "48 West 10th Street.jpg", "20-38 West 10th Street from east.jpg", "48 Bond Street.jpg", "686 Broadway (51794736161).jpg", "Little Cary Building 620 Broadway.jpg", "734 & 732 Broadway.jpg", "218 East 5th Street.jpg", "31 & 33 Great Jones Street.jpg", "108 Waverly Place.jpg", "114 Waverly Place.jpg", "Lockwood de Forest House 7 East 10th Street.jpg", "19-23 West 9th Street.jpg".
- `villagesseendata.js` (made by `tools/landmarks/villages/seen.py`): which houses the Landmarks Preservation Commission's building records (NYC Open Data) call plain brick; which red each then gets is chosen by chance.
