# MIE baseline — eval-HELDOUT.csv (model: model-v1.json)

## All rows

Overall accuracy: **3757/10080 = 37.3%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| activities | 720 | 11 | 7.3% | 1.5% | 2.5% |
| booking | 720 | 626 | 99.2% | 86.9% | 92.7% |
| budget | 720 | 158 | 32.7% | 21.9% | 26.3% |
| compare | 720 | 224 | 79.2% | 31.1% | 44.7% |
| discover | 720 | 266 | 52.4% | 36.9% | 43.3% |
| edit_plan | 720 | 74 | 20.7% | 10.3% | 13.7% |
| food | 720 | 524 | 53.0% | 72.8% | 61.4% |
| get_there | 720 | 260 | 78.5% | 36.1% | 49.5% |
| greet_help | 720 | 384 | 45.9% | 53.3% | 49.4% |
| nearby_help | 720 | 260 | 42.9% | 36.1% | 39.2% |
| other | 720 | 488 | 11.5% | 67.8% | 19.6% |
| place_info | 720 | 174 | 88.3% | 24.2% | 37.9% |
| plan_trip | 720 | 159 | 56.8% | 22.1% | 31.8% |
| weather | 720 | 149 | 84.7% | 20.7% | 33.3% |

### Confusion (gold -> predicted: count)

- activities: other 443, food 94, nearby_help 79, greet_help 41, discover 20, weather 15, edit_plan 12, activities 11, place_info 3, booking 2
- booking: booking 626, other 66, food 8, nearby_help 5, plan_trip 5, greet_help 4, budget 3, discover 2, edit_plan 1
- budget: other 380, budget 158, plan_trip 50, nearby_help 35, greet_help 30, food 24, discover 20, edit_plan 16, place_info 6, booking 1
- compare: other 336, compare 224, get_there 63, food 26, nearby_help 24, greet_help 12, plan_trip 10, discover 8, budget 8, edit_plan 5, place_info 3, weather 1
- discover: discover 266, other 233, activities 138, food 39, nearby_help 24, greet_help 12, edit_plan 5, weather 2, place_info 1
- edit_plan: other 367, budget 122, edit_plan 74, greet_help 53, plan_trip 48, food 31, nearby_help 19, place_info 3, discover 2, get_there 1
- food: food 524, other 107, discover 71, greet_help 12, edit_plan 3, nearby_help 2, booking 1
- get_there: other 318, get_there 260, food 52, nearby_help 35, discover 29, greet_help 12, edit_plan 9, compare 5
- greet_help: greet_help 384, other 193, edit_plan 100, compare 42, place_info 1
- nearby_help: other 298, nearby_help 260, food 71, discover 46, greet_help 27, edit_plan 13, compare 5
- other: other 488, greet_help 147, edit_plan 85
- place_info: other 343, place_info 174, food 81, nearby_help 46, greet_help 33, discover 15, edit_plan 10, weather 9, plan_trip 8, activities 1
- plan_trip: other 322, budget 192, plan_trip 159, greet_help 14, food 9, get_there 7, compare 6, nearby_help 5, edit_plan 4, discover 2
- weather: other 359, weather 149, nearby_help 72, greet_help 55, food 29, discover 27, edit_plan 20, place_info 6, activities 1, compare 1, booking 1

