# MIE baseline — mohamed-handlabeled-HELDOUT.csv (model: n)

## All rows

Overall accuracy: **31/41 = 75.6%**

| intent | support | correct | precision | recall | F1 |
|---|---:|---:|---:|---:|---:|
| activities | 4 | 1 | 100.0% | 25.0% | 40.0% |
| booking | 4 | 3 | 100.0% | 75.0% | 85.7% |
| compare | 4 | 2 | 100.0% | 50.0% | 66.7% |
| discover | 7 | 6 | 66.7% | 85.7% | 75.0% |
| edit_plan | 0 | 0 | 0.0% | — | — |
| get_there | 4 | 4 | 66.7% | 100.0% | 80.0% |
| greet_help | 3 | 3 | 75.0% | 100.0% | 85.7% |
| other | 4 | 3 | 60.0% | 75.0% | 66.7% |
| place_info | 4 | 3 | 100.0% | 75.0% | 85.7% |
| plan_trip | 3 | 3 | 100.0% | 100.0% | 100.0% |
| weather | 4 | 3 | 75.0% | 75.0% | 75.0% |

### Confusion (gold -> predicted: count)

- activities: discover 2, activities 1, weather 1
- booking: booking 3, other 1
- compare: compare 2, edit_plan 1, get_there 1
- discover: discover 6, get_there 1
- edit_plan: 
- get_there: get_there 4
- greet_help: greet_help 3
- other: other 3, greet_help 1
- place_info: place_info 3, discover 1
- plan_trip: plan_trip 3
- weather: weather 3, other 1

