# big271k (owner-supplied, synthetic:true), 271,599 rows, 33 MB, 3 parts (concatenate 00,01,02)
Fields: text, label, dialect, synthetic. Labels: out_of_scope 220,106 | unsure 51,493 ONLY. No in-domain intents.
Dialects: egy 118,016 | en 59,562 | gulf 28,777 | levant 24,842 | maghreb 14,777 | iraqi 13,658 | sudanese 11,967.
Use: out-of-scope / fallback detection and dialect robustness only. All rows unique. Exact overlap with held-out sets: 1 row (see LEAKAGE_REPORT.txt, drop it); with train CSVs: 5 rows.
Held-out rule from main still applies: never train on training-data/heldout/.
Kept on branch `data` so main stays light.
