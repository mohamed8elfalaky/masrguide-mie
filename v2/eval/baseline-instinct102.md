# MIE baseline — instinct-handtest-102-HELDOUT.csv (model: n)

## All rows

Overall accuracy: **90/102 = 88.2%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| activities | 0 | 0 | 0.0% | — | — |
| budget | 6 | 6 | 100.0% | 100.0% | 100.0% |
| compare | 7 | 7 | 100.0% | 100.0% | 100.0% |
| discover | 13 | 11 | 73.3% | 84.6% | 78.6% |
| edit_plan | 8 | 8 | 100.0% | 100.0% | 100.0% |
| food | 8 | 6 | 66.7% | 75.0% | 70.6% |
| get_there | 12 | 11 | 100.0% | 91.7% | 95.7% |
| greet_help | 6 | 5 | 100.0% | 83.3% | 90.9% |
| nearby_help | 5 | 4 | 100.0% | 80.0% | 88.9% |
| other | 9 | 6 | 75.0% | 66.7% | 70.6% |
| place_info | 8 | 6 | 85.7% | 75.0% | 80.0% |
| plan_trip | 16 | 16 | 100.0% | 100.0% | 100.0% |
| weather | 4 | 4 | 80.0% | 100.0% | 88.9% |

### Confusion (gold -> predicted: count)

- activities: 
- budget: budget 6
- compare: compare 7
- discover: discover 11, activities 1, weather 1
- edit_plan: edit_plan 8
- food: food 6, discover 2
- get_there: get_there 11, food 1
- greet_help: greet_help 5, other 1
- nearby_help: nearby_help 4, food 1
- other: other 6, place_info 1, discover 1, food 1
- place_info: place_info 6, discover 1, other 1
- plan_trip: plan_trip 16
- weather: weather 4

