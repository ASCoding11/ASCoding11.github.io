# Chelsea, Flatiron, Union Square, Gramercy, Herald Square, Kips Bay: notes and credits

The buildings in `js/city/landmarks/chelsea*.js` are made in code. Nothing was downloaded into the game: no models, pictures, textures or fonts.

## What was measured, and from what

- **Outlines and heights:** the city's own building footprints and 3D building model (NYC Open Data), as they are in this game's tiles (`assets/city/t/`), read with `tools/landmarks/sect.py`. The outlines of Stuyvesant Town and Peter Cooper Village in `chelsea-east.js`, and of Penn South in `chelsea-more.js`, are those footprints, rounded to half a metre.
- **Roofs, courts, chimneys:** New York State's aerial photograph of 2024 (NYS GIS Program Office), looked at with `tools/landmarks/aerial.py`. The power station's stacks were measured by their shadows (about 115 m), so they may be several metres out.
- **Fronts:** photographs on Wikimedia Commons, only looked at, to see how many bays, what stone, where the sign hangs. None is copied. For a few buildings no photograph was found and the front is from general knowledge: the arts club, 36 Gramercy Park East, the road front of Pier 57, the vertical campus on Lexington Avenue, Penn South's balconies, and the glass store south of Union Square.
- **The savings bank on 14th Street, the Church of the Guardian Angel and the Players:** fronts after photographs on Wikimedia Commons, only looked at. The meeting house at 28 Gramercy Park South (friendsHouse) is from general knowledge.
- **Street fronts** (`chelsea-street.js`: the flower district, Curry Hill, Broadway's wholesalers, the taxi garages, the cinema, the art school's banners, the hospital tower and the pavilion at 34th Street): from general knowledge, names made up, set on the fronts of the city's model.
- **New corners** (`chelsea-corners.js`): heights, years and outlines of the three houses at 14th Street and Sixth Avenue from the City's tax lots (PLUTO) and building footprints (NYC Open Data); their fronts modelled by hand after looking at the photographs in New York YIMBY's reports of January 2023, July 2023 and May 2026 (nothing copied). The church of the Epiphany after a photograph on Wikimedia Commons ("Church of the Epiphany - Gramercy Park (55312900172)"), its outline from the City's model. St George's, the power station's brick and the college's old building after photographs on their Wikipedia pages (looked at only).
- **The old houses** (`chelsearows.js`: 353 houses of the Chelsea, Gramercy Park, Stuyvesant Square, East 17th Street / Irving Place, Lamartine Place and Sniffen Court historic districts): address, date, style, kind and material from the Landmarks Preservation Commission's building records (NYC Open Data, dataset gpmc-yuvp), outlines and heights from the city's model. Windows across, storeys, stoops and paint are worked out or left to chance; the painted fronts of East 19th Street, Cushman Row's gardens and the iron porches of Gramercy Park West are from general knowledge.
- **The lofts** (`chelsealofts.js`: 314 store, loft and office buildings of the Ladies' Mile, Madison Square North and West Chelsea historic districts): address, date, style and material from the same records, outlines and heights from the city's model. Storeys and bays are worked out from height and width, and the shops are made up; the fronts follow the style in the record, they are not drawn from photographs.

No Google Maps, Street View or Google 3D buildings were used.

## Names

Public buildings, churches, streets and historic names are real. Shops, hotels, bars and companies have names of our own (DAISY'S, THE BALCONY, THE INSOMNIAC, THE PIROUETTE, CHROME DINER, LAST CHAPTER TAVERN and others), and no real logo or slogan is used.
