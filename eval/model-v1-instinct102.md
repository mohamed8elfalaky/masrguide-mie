# MIE baseline — instinct-handtest-102-HELDOUT.csv (model: model-v1.json)

## All rows

Overall accuracy: **65/102 = 63.7%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| activities | 0 | 0 | 0.0% | — | — |
| booking | 0 | 0 | 0.0% | — | — |
| budget | 6 | 4 | 44.4% | 66.7% | 53.3% |
| compare | 7 | 4 | 100.0% | 57.1% | 72.7% |
| discover | 13 | 8 | 80.0% | 61.5% | 69.6% |
| edit_plan | 8 | 0 | 0.0% | 0.0% | — |
| food | 8 | 6 | 50.0% | 75.0% | 60.0% |
| get_there | 12 | 9 | 100.0% | 75.0% | 85.7% |
| greet_help | 6 | 5 | 100.0% | 83.3% | 90.9% |
| nearby_help | 5 | 4 | 66.7% | 80.0% | 72.7% |
| other | 9 | 6 | 27.3% | 66.7% | 38.7% |
| place_info | 8 | 3 | 100.0% | 37.5% | 54.5% |
| plan_trip | 16 | 13 | 86.7% | 81.3% | 83.9% |
| weather | 4 | 3 | 100.0% | 75.0% | 85.7% |

### Confusion (gold -> predicted: count)

- activities: 
- booking: 
- budget: budget 4, other 1, edit_plan 1
- compare: compare 4, plan_trip 2, discover 1
- discover: discover 8, other 2, food 1, activities 1, nearby_help 1
- edit_plan: other 5, budget 3
- food: food 6, discover 1, other 1
- get_there: get_there 9, food 1, nearby_help 1, other 1
- greet_help: greet_help 5, other 1
- nearby_help: nearby_help 4, food 1
- other: other 6, booking 2, food 1
- place_info: place_info 3, other 3, food 2
- plan_trip: plan_trip 13, budget 2, other 1
- weather: weather 3, other 1

