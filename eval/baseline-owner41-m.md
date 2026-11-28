# MIE baseline — mohamed-handlabeled-HELDOUT.csv (model: m-repaired.json)

## All rows

Overall accuracy: **5/41 = 12.2%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| activities | 4 | 0 | — | 0.0% | — |
| booking | 4 | 0 | — | 0.0% | — |
| compare | 4 | 0 | 0.0% | 0.0% | — |
| discover | 7 | 0 | — | 0.0% | — |
| food | 0 | 0 | 0.0% | — | — |
| get_there | 4 | 0 | 0.0% | 0.0% | — |
| greet_help | 3 | 0 | 0.0% | 0.0% | — |
| nearby_help | 0 | 0 | 0.0% | — | — |
| other | 4 | 2 | 28.6% | 50.0% | 36.4% |
| place_info | 4 | 0 | 0.0% | 0.0% | — |
| plan_trip | 3 | 3 | 75.0% | 100.0% | 85.7% |
| weather | 4 | 0 | — | 0.0% | — |

### Confusion (gold -> predicted: count)

- activities: compare 2, other 1, greet_help 1
- booking: greet_help 1, nearby_help 1, plan_trip 1, get_there 1
- compare: get_there 3, food 1
- discover: compare 5, food 1, greet_help 1
- food: 
- get_there: food 4
- greet_help: other 3
- nearby_help: 
- other: other 2, place_info 1, food 1
- place_info: nearby_help 3, other 1
- plan_trip: plan_trip 3
- weather: greet_help 4

## Mappable rows only (gold in model classes; 33/41)

Overall accuracy: **5/33 = 15.2%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| compare | 4 | 0 | 0.0% | 0.0% | — |
| discover | 7 | 0 | — | 0.0% | — |
| food | 0 | 0 | 0.0% | — | — |
| get_there | 4 | 0 | 0.0% | 0.0% | — |
| greet_help | 3 | 0 | 0.0% | 0.0% | — |
| nearby_help | 0 | 0 | 0.0% | — | — |
| other | 4 | 2 | 33.3% | 50.0% | 40.0% |
| place_info | 4 | 0 | 0.0% | 0.0% | — |
| plan_trip | 3 | 3 | 100.0% | 100.0% | 100.0% |
| weather | 4 | 0 | — | 0.0% | — |

### Confusion (gold -> predicted: count)

- compare: get_there 3, food 1
- discover: compare 5, food 1, greet_help 1
- food: 
- get_there: food 4
- greet_help: other 3
- nearby_help: 
- other: other 2, place_info 1, food 1
- place_info: nearby_help 3, other 1
- plan_trip: plan_trip 3
- weather: greet_help 4

