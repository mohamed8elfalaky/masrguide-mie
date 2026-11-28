# Dialect corpus (SYNTHETIC)

Every row is synthetic: template x slot filling, labeled `synthetic_template`. None of it is real user text.

- `train.csv.gz`: 530,712 rows. 8 dialect tags (egyptian, gulf, levant, maghreb, sudanese, iraqi, franco, mixed_en), 14 intents.
- `eval-HELDOUT.csv`: 10,080 rows (1,260 per dialect, 720 per intent). HELDOUT: never train on it. Uses different templates and different place/day/budget values than train. 0 exact overlaps with train.
- `gen_corpus.js`: generator (seeded, reproducible). `evalcorpus.js`: per-dialect and per-intent scorer.

Limits: about 8 templates per intent per split, so the rows are many fillings of few sentence structures, not 530k different phrasings. Dialect wording is hand-written lexicon, not verified by native speakers per dialect. Mohamed's 41 hand rows and the 102 hand questions are not in this corpus and stay held out.

Baseline on the 10,080 eval (model before corpus training): 62.1%. After training on a 60k sample: 72.1%.
