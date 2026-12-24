# carkit.js

`e63334287a3deaa3/carkit.js` · [All notes](../../README.md)

cars for the 3D games, loaded straight after `modelkit.js`. `MK.car({ kind, paint, … })` is one smooth body in one
mesh (plus a small one for the tail lights, so they can brighten) and says where its wheels go; `MK.wheel()` makes
the wheels, with seven rim styles; `MK.CARS` is the list of 16 ready shapes, from hatchback to hypercar, any of
which can be stretched to a game's own length, width and wheel size. With `parts: true` a car (or a wheel) comes
back as one shape per material instead (`parts.paint`, `second`, `glass`, `trim`, `lamp`), for a game that colours
or decorates the paint itself (Boostball takes its wheels this way). `MK.buggy()` is an open dune buggy with a roll
cage and a driver, given back the same way. `MK.racer()` is an open-wheel racing car with wings, a halo and
wishbones, used by Slipstream (`list: true` gives it back as unpainted pieces with the rings its stickers are cut
from). `MK.kart()` is a toy go-kart with a helmeted driver, always given back as two shapes, one to paint and one in
its own colours, used by Rumble Karts. `detail` 0 is about 3,000 triangles for phones and traffic, 1 is about 8,000
for a car you look at. All original designs, no real makes. It only draws. See
`.claude/skills/game-models/SKILL.md`; changing a shape changes it in every game that uses it.
