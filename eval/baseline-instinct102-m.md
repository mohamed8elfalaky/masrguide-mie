# MIE baseline — instinct-handtest-102-HELDOUT.csv (model: m-repaired.json)

## All rows

Overall accuracy: **26/102 = 25.5%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| budget | 6 | 0 | 0.0% | 0.0% | — |
| compare | 7 | 0 | 0.0% | 0.0% | — |
| discover | 13 | 0 | — | 0.0% | — |
| edit_plan | 8 | 7 | 100.0% | 87.5% | 93.3% |
| food | 8 | 0 | 0.0% | 0.0% | — |
| get_there | 12 | 0 | 0.0% | 0.0% | — |
| greet_help | 6 | 0 | 0.0% | 0.0% | — |
| nearby_help | 5 | 0 | 0.0% | 0.0% | — |
| other | 9 | 3 | 30.0% | 33.3% | 31.6% |
| place_info | 8 | 0 | 0.0% | 0.0% | — |
| plan_trip | 16 | 16 | 100.0% | 100.0% | 100.0% |
| weather | 4 | 0 | 0.0% | 0.0% | — |

### Confusion (gold -> predicted: count)

- budget: place_info 6
- compare: get_there 7
- discover: compare 8, greet_help 3, budget 1, other 1
- edit_plan: edit_plan 7, place_info 1
- food: budget 8
- get_there: food 11, budget 1
- greet_help: other 6
- nearby_help: weather 4, budget 1
- other: other 3, place_info 3, greet_help 1, nearby_help 1, budget 1
- place_info: nearby_help 6, budget 1, greet_help 1
- plan_trip: plan_trip 16
- weather: greet_help 4

