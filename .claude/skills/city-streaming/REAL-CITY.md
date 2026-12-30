# A real city from public records

How Grand Burglary's Manhattan was made, for whoever makes another one. All scripts are in `slickwater/tools/`.

## What may be used

Google's maps, Street View and 3D buildings may not be copied, nor pictures from most photo sites. Public records may:

| What | Where it came from | Good for |
|---|---|---|
| Shape and height of every building | the City's 3D building model (NYC Open Data) | roofs, setbacks, real outlines |
| Use, floors, year, class, architect | tax lot data (MapPLUTO), building footprints, facade inspections, permits | form, material and colour by rule |
| Protected buildings | the Landmarks Commission's lists and reports | material, storeys, bays, cornices: the best source for old streets |
| Ground | the City's planimetric maps: road, curb, sidewalk, median, plaza, park, water | a 1 m picture of what the ground is |
| Streets | street centre lines, traffic signals, truck and speed rules | the road graph |
| Street things | the City's lists of trees, hydrants, bus shelters, subway entrances, litter baskets | 387,000 props at their true place |
| Shops | places data (Overture Maps), restaurant inspections | what kind of shop is where; the names are ours |
| From above | State aerial photos | roof colours, lane paint, what stands on a lot today |

Write source and licence of each into `credits/` the day you use it.

## The order that worked

1. A flat frame: metres, one point of the city as zero, turned so that the main grid runs along the axes. Then every number is easy to
   read, and "z grows downtown" can be kept in the head.
2. One export into tiles with everything in it: walls as rectangles with their building's form, material, storeys; roofs; ground; props.
   Decide the format before the export, because it can only be made a few times.
3. A shader that draws any wall from form and material. Two thirds of what makes a street recognisable is here: brick or stone, the
   rhythm of the windows, the cornice line, what the ground floor does.
4. Rules from the records: year + class + district → form, material, colour. Check with a contact sheet of fifty street corners.
5. Corrections as a list on top, never in the big files by hand.
6. The hundred buildings everybody knows, by hand. Then what the City protects, street by street, from its own reports.
7. Shops, signs, trees, street life by neighbourhood. This is what people recognise when they don't look up.

## What the records don't tell you

- Colours. "Brick" is anything from cream to nearly black. Photos with an open licence are the only cure.
- New towers: the 3D model is some years old. Compare it with the newer footprints and add what is missing.
- Heights are wrong here and there (a mast counted as a roof, two buildings as one). Compare floors × 3.2 m with the height.
- The ground under bridges, and stairs of all kinds: measure them from the 3D model.
- What an address looks like at the ground floor. Say honestly that it is the right kind of shop front, not the one that is there.

## Checks worth writing on the first day

Every hand-made building stands where the record says and none inside another. You can't walk through a wall. No car's lane runs over a
sidewalk or through a pillar. No tree stands in a door. How many of the protected buildings are themselves (one number that only goes
up). A contact sheet of the same fifty views after every merge.
