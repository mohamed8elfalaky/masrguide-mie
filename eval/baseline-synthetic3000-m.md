# MIE baseline — synthetic_augmented-15600-test.csv (model: m-repaired.json)

## All rows

Overall accuracy: **328/3000 = 10.9%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| activities | 250 | 0 | — | 0.0% | — |
| booking | 250 | 0 | — | 0.0% | — |
| budget | 0 | 0 | 0.0% | — | — |
| compare | 250 | 0 | 0.0% | 0.0% | — |
| discover | 500 | 0 | 0.0% | 0.0% | — |
| edit_plan | 250 | 1 | 11.1% | 0.4% | 0.8% |
| food | 0 | 0 | 0.0% | — | — |
| get_there | 250 | 0 | 0.0% | 0.0% | — |
| greet_help | 250 | 0 | 0.0% | 0.0% | — |
| nearby_help | 0 | 0 | 0.0% | — | — |
| other | 250 | 143 | 27.7% | 57.2% | 37.3% |
| place_info | 250 | 0 | 0.0% | 0.0% | — |
| plan_trip | 250 | 184 | 78.6% | 73.6% | 76.0% |
| weather | 250 | 0 | — | 0.0% | — |

### Confusion (gold -> predicted: count)

- activities: greet_help 216, other 12, compare 11, plan_trip 7, nearby_help 4
- booking: other 95, greet_help 55, food 38, plan_trip 25, get_there 11, nearby_help 10, place_info 7, budget 6, edit_plan 3
- budget: 
- compare: get_there 250
- discover: compare 499, budget 1
- edit_plan: discover 233, greet_help 7, other 6, edit_plan 1, plan_trip 1, compare 1, nearby_help 1
- food: 
- get_there: food 250
- greet_help: other 250
- nearby_help: 
- other: other 143, nearby_help 28, food 26, plan_trip 17, place_info 17, greet_help 8, edit_plan 5, get_there 3, compare 2, discover 1
- place_info: nearby_help 250
- plan_trip: plan_trip 184, greet_help 51, other 10, compare 3, place_info 2
- weather: greet_help 250

## Mappable rows only (gold in model classes; 2500/3000)

Overall accuracy: **328/2500 = 13.1%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| budget | 0 | 0 | 0.0% | — | — |
| compare | 250 | 0 | 0.0% | 0.0% | — |
| discover | 500 | 0 | 0.0% | 0.0% | — |
| edit_plan | 250 | 1 | 16.7% | 0.4% | 0.8% |
| food | 0 | 0 | 0.0% | — | — |
| get_there | 250 | 0 | 0.0% | 0.0% | — |
| greet_help | 250 | 0 | 0.0% | 0.0% | — |
| nearby_help | 0 | 0 | 0.0% | — | — |
| other | 250 | 143 | 35.0% | 57.2% | 43.4% |
| place_info | 250 | 0 | 0.0% | 0.0% | — |
| plan_trip | 250 | 184 | 91.1% | 73.6% | 81.4% |
| weather | 250 | 0 | — | 0.0% | — |

### Confusion (gold -> predicted: count)

- budget: 
- compare: get_there 250
- discover: compare 499, budget 1
- edit_plan: discover 233, greet_help 7, other 6, edit_plan 1, plan_trip 1, compare 1, nearby_help 1
- food: 
- get_there: food 250
- greet_help: other 250
- nearby_help: 
- other: other 143, nearby_help 28, food 26, plan_trip 17, place_info 17, greet_help 8, edit_plan 5, get_there 3, compare 2, discover 1
- place_info: nearby_help 250
- plan_trip: plan_trip 184, greet_help 51, other 10, compare 3, place_info 2
- weather: greet_help 250

