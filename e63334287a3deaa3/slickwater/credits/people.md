# Credits: the people

- **Bodies, clothes and skeleton**: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT License, Copyright (c) 2020 Microsoft Corporation. Their own heads are taken off and their clothes recoloured (`tools/people/build.py`).
- **Head shape, ears, eyelids, teeth, and the shapes a face moves with**: [MakeHuman](http://www.makehumancommunity.org/) base mesh and targets, and the *faceunits01* and *visemes02* packs by Mika Suominen, all CC0.
- **Faces**: [Synthetic Identity Faces](https://huggingface.co/datasets/willalexm/synthetic-identity-faces) by willalexm, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). These are pictures of people who do not exist. They are changed: fitted to a head, the light taken out, hair removed, parts painted over.
- **Hair**: our own (`tools/people/groom.py`).
- **Movement**: from Agent 00X (`../blacktie/CREDITS.md`), and more of Microsoft Rocketbox's own motion (MIT, as above): carrying, sitting, leaning, filming, waving, talking and ways of walking (`tools/people/moves.py` names every take). Hands up and leaning back on a wall are made from those.

The faces were measured with Google's MediaPipe (Apache 2.0) while they were being made; it is not part of the game. No one in the game is meant to look like a real person.
