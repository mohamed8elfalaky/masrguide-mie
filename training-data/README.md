# MIE training data (synthetic and hand-labeled), for Muse

HARD RULE: files under `heldout/` are evaluation only. Never train, tune, dedupe-into, or augment from them.
Files under `train/` are for training. Report accuracy per intent on `heldout/` only.

| file | rows | origin | notes |
|---|---|---|---|
| train/mohamed-handlabeled-train.csv | 125 | owner hand labels (WhatsApp, 2026-11-28) | label set: owner schema (11 intents) |
| heldout/mohamed-handlabeled-HELDOUT.csv | 41 | same | every 4th row held out |
| train/synthetic_augmented-15600-{train,validation}.csv | 10,800 + 1,800 | owner-supplied, source `synthetic_augmented` | synthetic: scores on its own test split are not meaningful alone |
| heldout/synthetic_augmented-15600-test.csv | 3,000 | same | zero exact duplicates with train (checked) |
| heldout/instinct-handtest-102-HELDOUT.csv | 102 | hand written by Instinct | label set: MIE intents (plan_trip, edit_plan, discover, compare, get_there, food, budget, place_info, nearby_help, weather, greet_help, other) |
| train/mie-phrase-grammar-patterns.js | 11 intent grammars | hand written | the generator behind Instinct's synthetic training data; every 4th pattern was held out for the 69-76% "unseen phrasing" number |

Label schemas differ: owner files use trip_planning, directions, recommend_places, search_places, place_info, compare_places, weather, greeting, out_of_scope, follow_up, booking, activities. Mapping used so far: trip_planning->plan_trip, directions->get_there, recommend_places and search_places->discover, compare_places->compare, greeting->greet_help, out_of_scope->other, follow_up->edit_plan; booking and activities kept as their own classes.
Everything here is synthetic or owner-labeled, `verified` does not apply. The 271k-row file (33 MB) is on branch `data`, not on main. The get-there and restaurants JSON files are NOT included on purpose.
Current numbers (Instinct prototype): owner held-out 41 rows 75.6% (all classes), 82% on the 33 that map; Instinct hand set 90/102; unseen-phrasing 75.9%; 15.6k test 99.8% (synthetic, optimistic).
