# Full Paddock: the plan on one page

**What it is.** Circuit racing with every kind of car. The site already has Slipstream (one Formula-style car, race
weekends) and Slide Squad (points for going sideways). Full Paddock is about *learning different cars*: a shopping
hatchback, a stock car on banking and a Grand Prix car share the same tyres-and-weight model and each asks for something
else from you.

**The look.** A bright motoring magazine: real daylight, real proportions, glossy paint, quiet surroundings. Cars are the
most saturated thing on screen. Menus are ink on warm paper with one signal colour, like a printed race programme, and
timing screens are the reverse. Not neon, not carbon fibre, not a toy box.

**Real cars, names only.** An owner decided in December 2026 that the cars use real maker and model names. They live in
`js/cars.js` and nowhere else, with the source of each car's figures; car ids are neutral, so a name can change without
touching anyone's save. Each body is drawn by hand to look like the car it is named after. Still ours: circuits, drivers,
sponsors and racing colours. Never add makers' logos or badges, real team colours or sponsors, real drivers, or words that
suggest a maker or a series is involved; the menus say Stock car and Grand Prix. A line in Settings says the names belong
to their owners.

**Classes (8).** Town, Hot hatch & roadster, Saloon, Nineties, Muscle, Exotic, Race car, Single-seater.

**Circuits (8).** Larkfield (technical club track), Aldermoor (fast and flowing), Copperhead Speedway (banked oval),
Passo Corvo (mountain road), Porto Selvo (tight harbour streets), Cape Tern (by the sea), Momiji Hills (autumn woods,
rain), Meridian Quay (city at night).

**Order of work.** 1 driving + one circuit + three cars. 2 car bodies and garage. 3 circuits. 4 rivals and races.
5 licences and career. 6 tuning, sound, replay, polish. 7 online.

**Budget** (school Chromebook, Medium): 180,000 triangles and 160 draw calls a frame, 4 ms of script on a fast machine,
under 1.5 MB to download, no picture files needed to play. Low: 80,000 triangles, no shadows, half-size textures.

**Rules that hold everywhere.** Physics has no drawing in it, runs at a fixed step and is tested in node. Computer
drivers use the same cars and the same tyres as the player, and are never sped up for being behind. Money is only ever
earned by driving.
