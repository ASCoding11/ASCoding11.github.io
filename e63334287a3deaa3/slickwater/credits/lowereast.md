# The Lower East Side, Chinatown, Little Italy, the Bowery: what the houses are based on

Looked at and read, never copied into the game (everything is drawn by our own code, all shop names are ours):

- Outlines, heights: the City's 3D building model, as for the rest of the city. Which lot a house stands on, its address, year and floors: NYC Open Data, *Building Footprints* (5zhs-2jue) and *MapPLUTO* (64uk-42ks).
- West of the Bowery, 570 fronts follow what the National Register nominations say of each lot (storeys, bays, brick, window heads, cornice, fire stairs, names and years on the cornice, Chinese balconies and roofs):
  *Chinatown and Little Italy Historic District* (2010, NRIS 10000012) and *The Bowery Historic District* (2013, NRIS 13000027), public records of the National Park Service.
- **Worked out, not looked up:** every other front, so nearly all of them east of the Bowery. The nomination of the Lower East Side district (00001015) isn't online. There a house's family comes from its year, width and floors; its colour from the City's records where they tell; the kind of cornice, window heads and trim is a guess that fits the family.
- The new blocks at Delancey and Essex: how low halls and towers share each lot was measured in the aerial photos of the National Agriculture Imagery Program (USDA, 2019 and 2022, public domain); the fronts' colours and windows are read off the same pictures, so roughly.
- The merchants' hall at Mott and Canal, the post office, the shops of Doyers Street and in the bridge's vaults, the telephone booths: outlines and heights from the City's model, looks from written descriptions and general knowledge, not checked against a photograph.

`tools/landmarks/lowereast.py` makes the list of houses (`js/city/landmarks/lowereastdata.js`) out of those records; `E.FIX` in `lowereast.js` has the corrections by hand.
- The high school at Grand and Ludlow Street: outline and height from the City's footprints and 3D model; its painted roofs only roughly, as blocks of colour seen in the USDA's pictures, not copied; piers, doors and window groups are our reading.

Tried and dropped: the brick of each house out of those aerial photos. In streets this narrow the fronts described as red and as buff measured the same, so the colours stay as said above.
