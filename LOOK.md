# LOOK.md — Gobble Run 3D: The Great Thanksgiving Escape

## The game in one line
A 3D chase-camera runner: you are Tom the turkey, sprinting away from Farmer
Bramble and his carving knife — farmyard first, then the farmhouse kitchen —
until you burst through the Freedom Gate at 2,000 m or he catches you.

## References used (reference-first, Bos 2026-11-25) and the concrete change each caused
1. **Temple Run 2 (Imangi)** — the genre's readability standard: pursuer visible
   in frame behind the runner, escalating speed, environment zones that change
   as distance grows.
   → Change: the farmer is ALWAYS in frame at the bottom of the screen (never
   off-screen), speed ramps with distance, and the world visibly changes stage
   (farmyard → porch → kitchen) with a banner announcing each stage.
2. **Subway Surfers (SYBO)** — bold, chunky HUD and three-lane clarity: every
   obstacle reads instantly at speed.
   → Change: strict 3-lane track, oversized HUD (score, distance, hearts,
   FARMER proximity bar), one obstacle language per verb: low = JUMP, tall
   hanging = DUCK, full-width blocker = CHANGE LANE, hay bale = HIDE.
3. **Temple Run 2: Jungle Fall / autumn farm art (Pinterest "autumn farm game
   art", "thanksgiving cartoon turkey")** — warm harvest palette: burnt orange,
   cranberry red, golden wheat, sage, cream; plump cartoon turkey with a big
   fanned tail as the hero silhouette.
   → Change: the whole palette is autumn-only (no blue/green neon anywhere);
   the turkey is built fat and round with a 7-feather fanned tail so it reads
   as "turkey" in a 200 px thumbnail; pumpkins, wheat sheaves, red barn.
4. **Sheep Dash / farm-escape runners (App Store)** — the "one more try" loop:
   short runs, instant restart, a visible escape goal.
   → Change: ESCAPED is a real ending at 2,000 m (not endless), runs last
   2–4 minutes, R restarts instantly from both end screens.

## Camera and framing
- Chase camera behind and above the turkey, slight FOV kick as speed rises.
- The farmer runs in-frame behind the turkey; his distance IS the tension bar.
- Contact-sheet test: at 768 px wide the cover must still read as
  "turkey fleeing a farmer on a farm at golden hour".

## Palette (autumn only)
- Sky: peach → apricot gradient, low golden sun, warm fog.
- Ground farm: harvest gold dirt track, sage grass sides.
- Kitchen: cream tile floor, cranberry cabinets, steel oven with orange fire.
- Turkey: warm brown body, cream breast, red wattle, orange beak/legs,
  tail feathers in rust/amber/gold bands.
- Farmer: cranberry plaid shirt, denim legs, straw hat, steel carving knife.

## Screens the judge must see (criterion 1)
1. Title: game name, turkey + farmer posed, "Click or press Enter to run",
   controls listed, best distance.
2. Run: HUD (score, distance, hearts, corn, FARMER bar), turkey mid-stride,
   farmer behind, an obstacle ahead.
3. Kitchen stage: oven + hanging carving knife, stage banner, HUD.
4. End: CAUGHT ("Dinner is served…") or ESCAPED ("Free as a bird!") with
   stats and a Play Again button + R key.
