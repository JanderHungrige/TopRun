# Buildings kept for later (doc 250)

The other looks of the production buildings (doc 237): frames `done_v1`, `done_v2`, `damaged_v1` … of these sheets. The game
does not load them. Ideas: a stage of an upgrade, the buildings of a later world. Their models are still in `../assets/`;
`render.py <asset> --later --out DIR` renders them again.

# Defences that face the camera (doc 255)

`facing/`: the bunkers, machine-gun nests, flak and watchtowers as they were until doc 255, their front towards the
camera. Kept on the owner's wish for a later fight of people against people: the other army's defences face us. Sheets
`bunker_facing`, `mg_facing`, `flak_facing`, `tower_facing` (the guns are the game's own `mg_gun` …), models
`../assets/*_facing.py`. To use them, move the files into `src/assets/rts/army/` and name them in `src/data/rts/art.ts`.
