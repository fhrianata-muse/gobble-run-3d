# BAR.md — quality bar for Gobble Run 3D (gate before any submit)

## Judge criteria (verbatim from competition.yaml) and how this build answers each
1. **Complete turkey escape game in screenshots** — title, run with HUD
   (score/distance/lives), end screen (caught/escaped + restart), turkey
   chased by farmer, oven + carving knife present.
   Bar: all four screenshots together show every element named in the
   criterion; nothing essential lives only in code.
2. **Fun and depth** — dodge (lanes), jump, hide (duck behind hay bales to
   break the farmer's line of sight), outrun (corn = speed bursts); farmer
   chases, SEARCHES when he loses sight (slows, looks side to side, "?"
   bubble), CORNERS in the kitchen (cuts lanes faster); stages escalate
   farmyard → porch → kitchen; replay: best-distance record, near-miss bonus,
   corn count.
3. **Feel and polish** — instant lane response (≤120 ms to full lane), clear
   feedback: SPOTTED! warning, feather burst + red flash + squawk on hit,
   screen shake on stumble, jingle on escape, sting on caught; synthesized
   sound (gobble, squawk, ding, thud) + a plucky music loop, mutable;
   pause; fair tuning: farmer rubber-bands, never teleports.
4. **Look and originality** — own names (Tom the turkey, Farmer Bramble),
   own Thanksgiving art built from smooth geometry (no raw-box heroes:
   turkey and farmer are spheres/capsules/lathe forms), coherent autumn
   palette, comic timing (the farmer's knife glints; the turkey looks back
   when the farmer is close), scene readable at a glance in the contact sheet.
5. **Structure** — game source split into files with one job each, named for
   the job: turkey.js, farmer.js, world.js, obstacles.js, hud.js, audio.js,
   input.js, main.js; functions named for what they do.

## Premium scorecard (game_dev_workflow gate — every category ≥2, average ≥2.3)
Categories scored 0–3 from the actual screenshots, not from intent:
- Silhouette & readability (turkey/farmer/obstacles read at thumbnail size)
- Materials & colour (autumn palette coherent, no default-grey, no flat white slabs)
- Lighting & mood (golden-hour key light, shadows ground the characters)
- Composition (cover frame tells the whole story in one glance)
- HUD & typography (bold, legible, never clipped)
- Motion feel in stills (poses mid-stride, dynamic, not T-pose dioramas)

## Hard gates (kit + scorer)
- game/ ≤993 entries, ≤48 MiB; index.html ≤1 MiB; every reference inside game/ or data:.
- Screenshots: 4 files, each ≤256 KiB, 1280×720 JPEG, real renders of this code.
- main.ts: two runs byte-identical, ≤10 s/run, 1 CPU, 1024 MB, no network.
- Kit check: all rows pass before submit. Self-judge proxy ≥0.75 vs the
  strongest same-category sample available (kit starter = house game #2)
  before the probe submit (pool $250 ≥ $100 rule + probe-submit rule,
  Bos 2026-11-28: probe goes in once every gate passes, remaining quota
  improves from the rounds board).
- README carries the 3 live make.fun badges + the bounty link before the
  first submit (KESALAHAN #19).
