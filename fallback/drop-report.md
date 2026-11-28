# big271k drop report — Worker C (2026-11-28)

Method: every big271k row was normalised with mie.js norm() itself (required from prototype/mie.js, not re-implemented) and compared by exact normalised-text equality against (a) all 3,143 heldout rows and (b) all 12,725 train/ rows. Heldout/train were read ONLY to build the drop sets — never for training or tuning.

## Summary

| | rows |
|---|---:|
| big271k in (3 parts) | 271,599 |
| dropped: heldout leak | 3 |
| dropped: train label conflict | 94 |
| **dropped total** | **97** |
| **cleaned file: big271k-clean.jsonl** | **271,502** |

Cleaned composition: out_of_scope 220,009 / unsure 51,493. Dialects: egy 117,927 / en 59,554 / gulf 28,777 / levant 24,842 / maghreb 14,777 / iraqi 13,658 / sudanese 11,967.
All 97 dropped rows are labelled out_of_scope in big271k (89 egy, 8 en). Re-check after cleaning: 0 rows in big271k-clean.jsonl normalise to any dropped phrase.

## Dropped phrases (7 normalised strings, 97 rows)

The coordinator's finding of “5 distinct phrases / 94 train rows” is confirmed, with one refinement: the greeting appears in two normalised forms — with and without the يا vocative prefix — so there are 6 normalised strings covering 5 base phrases (94 rows).

| normalised text | rows | reason | collides with |
|---|---:|---|---|
| سعر الدولار انهارده كام | 3 | heldout leak — Instinct-102 row “سعر الدولار انهاردة كام” (label other) | heldout |
| ازيك عامل ايه | 23 | train label conflict — train/ already covers this phrase (e.g. greeting in train, out_of_scope in big271k) | train/ |
| يا ازيك عامل ايه | 21 | train label conflict — train/ already covers this phrase (e.g. greeting in train, out_of_scope in big271k) | train/ |
| tell me a joke | 8 | train label conflict — train/ already covers this phrase (e.g. greeting in train, out_of_scope in big271k) | train/ |
| احكيلي نكته | 12 | train label conflict — train/ already covers this phrase (e.g. greeting in train, out_of_scope in big271k) | train/ |
| عايز وصفه كيك | 11 | train label conflict — train/ already covers this phrase (e.g. greeting in train, out_of_scope in big271k) | train/ |
| عايز وصفه مكرونه | 19 | train label conflict — train/ already covers this phrase (e.g. greeting in train, out_of_scope in big271k) | train/ |

Why drop the train conflicts instead of keeping them: the same normalised text carries two different labels (e.g. “ازيك عامل ايه” is greeting in train/ but out_of_scope in big271k). Mixing them in would teach the fallback the opposite of the main classifier. train/ already covers all 5 phrases, so nothing is lost.

## Every dropped row

| # | part | line | dialect | label | raw text | normalised | reason |
|---:|---|---|---|---|---|---|---|
| 1 | big271k_part00-cef970b3.jsonl | 158 | egy | out_of_scope | ازيك عامل ايه | ازيك عامل ايه | train-conflict |
| 2 | big271k_part00-cef970b3.jsonl | 178 | en | out_of_scope | tell me a joke? | tell me a joke | train-conflict |
| 3 | big271k_part00-cef970b3.jsonl | 299 | egy | out_of_scope | احكيلي نكتة | احكيلي نكته | train-conflict |
| 4 | big271k_part00-cef970b3.jsonl | 393 | en | out_of_scope | tell me a joke؟ | tell me a joke | train-conflict |
| 5 | big271k_part00-cef970b3.jsonl | 1092 | egy | out_of_scope | إزيك عامل إيه | ازيك عامل ايه | train-conflict |
| 6 | big271k_part00-cef970b3.jsonl | 1492 | en | out_of_scope | tell me a joke | tell me a joke | train-conflict |
| 7 | big271k_part00-cef970b3.jsonl | 1841 | egy | out_of_scope | يا إزيك عامل إيه؟ | يا ازيك عامل ايه | train-conflict |
| 8 | big271k_part00-cef970b3.jsonl | 1874 | egy | out_of_scope | إزيك عامل إيه؟ | ازيك عامل ايه | train-conflict |
| 9 | big271k_part00-cef970b3.jsonl | 2025 | en | out_of_scope | tell me a joke ؟ | tell me a joke | train-conflict |
| 10 | big271k_part00-cef970b3.jsonl | 2390 | egy | out_of_scope | إزيك عامل إيه ؟ | ازيك عامل ايه | train-conflict |
| 11 | big271k_part00-cef970b3.jsonl | 2762 | egy | out_of_scope | احكيلي نكته ?? | احكيلي نكته | train-conflict |
| 12 | big271k_part00-cef970b3.jsonl | 3506 | egy | out_of_scope | إزيك عامل إيه ?? | ازيك عامل ايه | train-conflict |
| 13 | big271k_part00-cef970b3.jsonl | 4087 | egy | out_of_scope | احكيلي نكتة ?? | احكيلي نكته | train-conflict |
| 14 | big271k_part00-cef970b3.jsonl | 4307 | egy | out_of_scope | عايز وصفة كيك? | عايز وصفه كيك | train-conflict |
| 15 | big271k_part00-cef970b3.jsonl | 4703 | egy | out_of_scope | احكيلي نكتة؟ | احكيلي نكته | train-conflict |
| 16 | big271k_part00-cef970b3.jsonl | 4952 | egy | out_of_scope | ازيك عامل ايه؟ | ازيك عامل ايه | train-conflict |
| 17 | big271k_part00-cef970b3.jsonl | 5900 | egy | out_of_scope | احكيلي نكته | احكيلي نكته | train-conflict |
| 18 | big271k_part00-cef970b3.jsonl | 6152 | egy | out_of_scope | احكيلي نكتة? | احكيلي نكته | train-conflict |
| 19 | big271k_part00-cef970b3.jsonl | 6261 | egy | out_of_scope | يا إزيك عامل إيه | يا ازيك عامل ايه | train-conflict |
| 20 | big271k_part00-cef970b3.jsonl | 6272 | en | out_of_scope | tell me a joke ?? | tell me a joke | train-conflict |
| 21 | big271k_part00-cef970b3.jsonl | 7184 | egy | out_of_scope | عايز وصفه مكرونة | عايز وصفه مكرونه | train-conflict |
| 22 | big271k_part00-cef970b3.jsonl | 7205 | egy | out_of_scope | عايز وصفة كيك ?? | عايز وصفه كيك | train-conflict |
| 23 | big271k_part00-cef970b3.jsonl | 7701 | egy | out_of_scope | يا ازيك عامل ايه ؟ | يا ازيك عامل ايه | train-conflict |
| 24 | big271k_part00-cef970b3.jsonl | 9817 | egy | out_of_scope | احكيلي نكته ؟ | احكيلي نكته | train-conflict |
| 25 | big271k_part00-cef970b3.jsonl | 11168 | egy | out_of_scope | يا إزيك عامل إيه ؟ | يا ازيك عامل ايه | train-conflict |
| 26 | big271k_part00-cef970b3.jsonl | 12123 | egy | out_of_scope | إزيك عامل إيه? | ازيك عامل ايه | train-conflict |
| 27 | big271k_part00-cef970b3.jsonl | 12386 | egy | out_of_scope | عايز وصفة مكرونة ؟ | عايز وصفه مكرونه | train-conflict |
| 28 | big271k_part00-cef970b3.jsonl | 13596 | egy | out_of_scope | احكيلي نكتة ؟ | احكيلي نكته | train-conflict |
| 29 | big271k_part00-cef970b3.jsonl | 14065 | egy | out_of_scope | ازيك عامل إيه ؟ | ازيك عامل ايه | train-conflict |
| 30 | big271k_part00-cef970b3.jsonl | 14345 | egy | out_of_scope | ازيك عامل ايه? | ازيك عامل ايه | train-conflict |
| 31 | big271k_part00-cef970b3.jsonl | 15324 | egy | out_of_scope | إزيك عامل ايه ?? | ازيك عامل ايه | train-conflict |
| 32 | big271k_part00-cef970b3.jsonl | 15776 | egy | out_of_scope | ازيك عامل إيه | ازيك عامل ايه | train-conflict |
| 33 | big271k_part00-cef970b3.jsonl | 16533 | egy | out_of_scope | إزيك عامل ايه? | ازيك عامل ايه | train-conflict |
| 34 | big271k_part00-cef970b3.jsonl | 17742 | egy | out_of_scope | يا ازيك عامل إيه | يا ازيك عامل ايه | train-conflict |
| 35 | big271k_part00-cef970b3.jsonl | 18110 | egy | out_of_scope | عايز وصفة كيك | عايز وصفه كيك | train-conflict |
| 36 | big271k_part00-cef970b3.jsonl | 18758 | egy | out_of_scope | ازيك عامل ايه ?? | ازيك عامل ايه | train-conflict |
| 37 | big271k_part00-cef970b3.jsonl | 19008 | egy | out_of_scope | إزيك عامل ايه | ازيك عامل ايه | train-conflict |
| 38 | big271k_part00-cef970b3.jsonl | 21248 | egy | out_of_scope | ازيك عامل إيه؟ | ازيك عامل ايه | train-conflict |
| 39 | big271k_part00-cef970b3.jsonl | 21524 | egy | out_of_scope | عايز وصفة كيك ؟ | عايز وصفه كيك | train-conflict |
| 40 | big271k_part00-cef970b3.jsonl | 21594 | egy | out_of_scope | إزيك عامل ايه ؟ | ازيك عامل ايه | train-conflict |
| 41 | big271k_part00-cef970b3.jsonl | 22360 | egy | out_of_scope | عايز وصفة مكرونة ?? | عايز وصفه مكرونه | train-conflict |
| 42 | big271k_part00-cef970b3.jsonl | 23012 | egy | out_of_scope | يا إزيك عامل ايه | يا ازيك عامل ايه | train-conflict |
| 43 | big271k_part00-cef970b3.jsonl | 23220 | egy | out_of_scope | يا إزيك عامل إيه? | يا ازيك عامل ايه | train-conflict |
| 44 | big271k_part00-cef970b3.jsonl | 25689 | egy | out_of_scope | احكيلي نكته؟ | احكيلي نكته | train-conflict |
| 45 | big271k_part00-cef970b3.jsonl | 25800 | egy | out_of_scope | يا ازيك عامل ايه | يا ازيك عامل ايه | train-conflict |
| 46 | big271k_part00-cef970b3.jsonl | 26119 | egy | out_of_scope | عايز وصفة مكرونة | عايز وصفه مكرونه | train-conflict |
| 47 | big271k_part00-cef970b3.jsonl | 26743 | egy | out_of_scope | يا إزيك عامل ايه? | يا ازيك عامل ايه | train-conflict |
| 48 | big271k_part00-cef970b3.jsonl | 29608 | egy | out_of_scope | يا ازيك عامل ايه? | يا ازيك عامل ايه | train-conflict |
| 49 | big271k_part00-cef970b3.jsonl | 30331 | egy | out_of_scope | عايز وصفه مكرونه ?? | عايز وصفه مكرونه | train-conflict |
| 50 | big271k_part00-cef970b3.jsonl | 31431 | egy | out_of_scope | ازيك عامل ايه ؟ | ازيك عامل ايه | train-conflict |
| 51 | big271k_part00-cef970b3.jsonl | 34103 | egy | out_of_scope | عايز وصفه كيك ؟ | عايز وصفه كيك | train-conflict |
| 52 | big271k_part00-cef970b3.jsonl | 34330 | egy | out_of_scope | ازيك عامل إيه ?? | ازيك عامل ايه | train-conflict |
| 53 | big271k_part00-cef970b3.jsonl | 37415 | egy | out_of_scope | يا إزيك عامل إيه ?? | يا ازيك عامل ايه | train-conflict |
| 54 | big271k_part00-cef970b3.jsonl | 38001 | egy | out_of_scope | احكيلي نكته? | احكيلي نكته | train-conflict |
| 55 | big271k_part00-cef970b3.jsonl | 38742 | egy | out_of_scope | ازيك عامل إيه? | ازيك عامل ايه | train-conflict |
| 56 | big271k_part00-cef970b3.jsonl | 41239 | egy | out_of_scope | عايز وصفه مكرونة ?? | عايز وصفه مكرونه | train-conflict |
| 57 | big271k_part00-cef970b3.jsonl | 42860 | egy | out_of_scope | يا إزيك عامل ايه ؟ | يا ازيك عامل ايه | train-conflict |
| 58 | big271k_part00-cef970b3.jsonl | 42988 | egy | out_of_scope | عايز وصفة كيك؟ | عايز وصفه كيك | train-conflict |
| 59 | big271k_part00-cef970b3.jsonl | 50444 | egy | out_of_scope | عايز وصفة مكرونه? | عايز وصفه مكرونه | train-conflict |
| 60 | big271k_part00-cef970b3.jsonl | 50519 | egy | out_of_scope | عايز وصفة مكرونة? | عايز وصفه مكرونه | train-conflict |
| 61 | big271k_part00-cef970b3.jsonl | 55157 | egy | out_of_scope | إزيك عامل ايه؟ | ازيك عامل ايه | train-conflict |
| 62 | big271k_part00-cef970b3.jsonl | 56495 | egy | out_of_scope | عايز وصفة مكرونه | عايز وصفه مكرونه | train-conflict |
| 63 | big271k_part00-cef970b3.jsonl | 58714 | egy | out_of_scope | يا ازيك عامل إيه ?? | يا ازيك عامل ايه | train-conflict |
| 64 | big271k_part00-cef970b3.jsonl | 63614 | egy | out_of_scope | احكيلي نكتة ? | احكيلي نكته | train-conflict |
| 65 | big271k_part00-cef970b3.jsonl | 68705 | egy | out_of_scope | يا ازيك عامل إيه ؟ | يا ازيك عامل ايه | train-conflict |
| 66 | big271k_part00-cef970b3.jsonl | 69073 | egy | out_of_scope | عايز وصفه مكرونه ؟ | عايز وصفه مكرونه | train-conflict |
| 67 | big271k_part00-cef970b3.jsonl | 71415 | egy | out_of_scope | عايز وصفه كيك ?? | عايز وصفه كيك | train-conflict |
| 68 | big271k_part00-cef970b3.jsonl | 75809 | egy | out_of_scope | سعر الدولار انهاردة كام | سعر الدولار انهارده كام | heldout-leak |
| 69 | big271k_part00-cef970b3.jsonl | 76603 | egy | out_of_scope | عايز وصفه مكرونه? | عايز وصفه مكرونه | train-conflict |
| 70 | big271k_part00-cef970b3.jsonl | 77290 | egy | out_of_scope | عايز وصفه مكرونه | عايز وصفه مكرونه | train-conflict |
| 71 | big271k_part00-cef970b3.jsonl | 79797 | egy | out_of_scope | إزيك عامل إيه ? | ازيك عامل ايه | train-conflict |
| 72 | big271k_part00-cef970b3.jsonl | 81066 | en | out_of_scope | tell me a joke ? | tell me a joke | train-conflict |
| 73 | big271k_part00-cef970b3.jsonl | 81922 | egy | out_of_scope | يا إزيك عامل ايه ?? | يا ازيك عامل ايه | train-conflict |
| 74 | big271k_part00-cef970b3.jsonl | 89773 | egy | out_of_scope | يا ازيك عامل إيه؟ | يا ازيك عامل ايه | train-conflict |
| 75 | big271k_part00-cef970b3.jsonl | 90938 | egy | out_of_scope | عايز وصفه كيك | عايز وصفه كيك | train-conflict |
| 76 | big271k_part01-70b39e16.jsonl | 3049 | egy | out_of_scope | عايز وصفة مكرونة؟ | عايز وصفه مكرونه | train-conflict |
| 77 | big271k_part01-70b39e16.jsonl | 6127 | egy | out_of_scope | احكيلي نكتة? ? | احكيلي نكته | train-conflict |
| 78 | big271k_part01-70b39e16.jsonl | 6353 | egy | out_of_scope | يا ازيك عامل إيه? | يا ازيك عامل ايه | train-conflict |
| 79 | big271k_part01-70b39e16.jsonl | 7857 | egy | out_of_scope | سعر الدولار انهاردة كام ؟ | سعر الدولار انهارده كام | heldout-leak |
| 80 | big271k_part01-70b39e16.jsonl | 19059 | egy | out_of_scope | عايز وصفه مكرونة? | عايز وصفه مكرونه | train-conflict |
| 81 | big271k_part01-70b39e16.jsonl | 23102 | egy | out_of_scope | عايز وصفه كيك? | عايز وصفه كيك | train-conflict |
| 82 | big271k_part01-70b39e16.jsonl | 34215 | egy | out_of_scope | عايز وصفه مكرونه؟ | عايز وصفه مكرونه | train-conflict |
| 83 | big271k_part01-70b39e16.jsonl | 43983 | egy | out_of_scope | عايز وصفه مكرونة؟ | عايز وصفه مكرونه | train-conflict |
| 84 | big271k_part01-70b39e16.jsonl | 45201 | egy | out_of_scope | عايز وصفة كيك ? | عايز وصفه كيك | train-conflict |
| 85 | big271k_part01-70b39e16.jsonl | 54298 | en | out_of_scope | tell me a joke? ? | tell me a joke | train-conflict |
| 86 | big271k_part01-70b39e16.jsonl | 58322 | egy | out_of_scope | عايز وصفه مكرونة ؟ | عايز وصفه مكرونه | train-conflict |
| 87 | big271k_part01-70b39e16.jsonl | 71814 | egy | out_of_scope | يا ازيك عامل ايه ?? | يا ازيك عامل ايه | train-conflict |
| 88 | big271k_part01-70b39e16.jsonl | 73051 | en | out_of_scope | tell me a joke?? | tell me a joke | train-conflict |
| 89 | big271k_part01-70b39e16.jsonl | 88002 | egy | out_of_scope | عايز وصفة مكرونه ?? | عايز وصفه مكرونه | train-conflict |
| 90 | big271k_part01-70b39e16.jsonl | 88771 | egy | out_of_scope | إزيك عامل إيه?? | ازيك عامل ايه | train-conflict |
| 91 | big271k_part02-67ebd4be.jsonl | 403 | egy | out_of_scope | سعر الدولار انهاردة كام؟ | سعر الدولار انهارده كام | heldout-leak |
| 92 | big271k_part02-67ebd4be.jsonl | 3168 | egy | out_of_scope | يا إزيك عامل ايه؟ | يا ازيك عامل ايه | train-conflict |
| 93 | big271k_part02-67ebd4be.jsonl | 29861 | egy | out_of_scope | إزيك عامل ايه ? | ازيك عامل ايه | train-conflict |
| 94 | big271k_part02-67ebd4be.jsonl | 30176 | egy | out_of_scope | عايز وصفة مكرونه ؟ | عايز وصفه مكرونه | train-conflict |
| 95 | big271k_part02-67ebd4be.jsonl | 41457 | egy | out_of_scope | يا إزيك عامل إيه ? | يا ازيك عامل ايه | train-conflict |
| 96 | big271k_part02-67ebd4be.jsonl | 42980 | egy | out_of_scope | يا ازيك عامل ايه؟ | يا ازيك عامل ايه | train-conflict |
| 97 | big271k_part02-67ebd4be.jsonl | 81528 | egy | out_of_scope | عايز وصفه كيك؟ | عايز وصفه كيك | train-conflict |

Machine-readable version: drop-report.json (same 97 rows with collides_with detail). Cleaning script: clean-big271k.js.