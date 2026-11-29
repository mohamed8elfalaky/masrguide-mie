# MIE baseline — eval-HELDOUT.csv (model: n)

## All rows

Overall accuracy: **6002/10080 = 59.5%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| activities | 720 | 2 | 1.4% | 0.3% | 0.5% |
| booking | 720 | 552 | 99.8% | 76.7% | 86.7% |
| budget | 720 | 217 | 97.3% | 30.1% | 46.0% |
| compare | 720 | 345 | 55.5% | 47.9% | 51.4% |
| discover | 720 | 415 | 65.0% | 57.6% | 61.1% |
| edit_plan | 720 | 323 | 76.4% | 44.9% | 56.5% |
| food | 720 | 591 | 81.5% | 82.1% | 81.8% |
| get_there | 720 | 455 | 68.2% | 63.2% | 65.6% |
| greet_help | 720 | 662 | 74.2% | 91.9% | 82.1% |
| nearby_help | 720 | 311 | 96.0% | 43.2% | 59.6% |
| other | 720 | 595 | 32.3% | 82.6% | 46.4% |
| place_info | 720 | 585 | 32.9% | 81.3% | 46.9% |
| plan_trip | 720 | 570 | 65.8% | 79.2% | 71.9% |
| weather | 720 | 379 | 99.5% | 52.6% | 68.8% |

### Confusion (gold -> predicted: count)

- activities: place_info 334, other 206, discover 62, compare 58, greet_help 34, food 13, edit_plan 6, get_there 3, activities 2, nearby_help 2
- booking: booking 552, other 68, place_info 52, plan_trip 19, compare 17, food 7, edit_plan 3, discover 1, greet_help 1
- budget: budget 217, place_info 148, plan_trip 140, other 117, compare 50, edit_plan 19, greet_help 14, get_there 6, discover 6, food 3
- compare: compare 345, place_info 132, other 105, get_there 84, plan_trip 27, edit_plan 15, greet_help 7, food 3, discover 1, weather 1
- discover: discover 415, activities 143, other 81, place_info 73, food 4, edit_plan 3, greet_help 1
- edit_plan: edit_plan 323, plan_trip 108, get_there 98, place_info 95, other 60, compare 23, greet_help 10, food 3
- food: food 591, discover 77, other 35, greet_help 9, place_info 4, compare 4
- get_there: get_there 455, other 114, place_info 61, compare 38, discover 22, food 11, nearby_help 9, greet_help 7, edit_plan 3
- greet_help: greet_help 662, place_info 22, other 21, edit_plan 15
- nearby_help: nearby_help 311, other 203, food 78, discover 46, place_info 32, compare 28, greet_help 9, get_there 7, edit_plan 5, booking 1
- other: other 595, greet_help 100, edit_plan 17, place_info 8
- place_info: place_info 585, other 75, compare 24, greet_help 13, food 9, edit_plan 5, get_there 3, discover 3, plan_trip 2, weather 1
- plan_trip: plan_trip 570, other 78, compare 23, place_info 21, get_there 8, budget 6, edit_plan 5, greet_help 5, discover 2, food 1, nearby_help 1
- weather: weather 379, place_info 210, other 86, greet_help 20, compare 12, edit_plan 4, get_there 3, discover 3, food 2, nearby_help 1

