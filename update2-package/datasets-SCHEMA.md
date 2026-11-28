# MasrGuide datasets — schema note (2026-11-28)

Two JSON files prepared for the next app update. Neither touches the live site, repo or Firestore. Per the owner's instruction, they stay with Instinct until he says to send them to Muse.

## 1. masrguide-get-there.json

Powers the chatbot flow: "plan or going to a place?" → which place → "where are you from" (governorate + city) → answer with nearest departure point, approximate cost, nearest parking.

- `meta` — name, generated date, sources (with URLs), caveats. Read the caveats before showing numbers to users.
- `governorates[]` — 27 governorates:
  - `id` (slug), `nameAr`, `nameEn`, `capital {nameAr, nameEn, lat, lng}`, `railServed`, `railNote`
  - `cities[]` — 79 main cities: `nameAr/nameEn`, `lat/lng` (source: OSM Nominatim, verified), `hubs[]` — departure points: `nameAr/nameEn`, `type` (train | bus+microbus | microbus+bus), `verified` (true only for well-known stations, e.g. Ramses, Moharam Bek, Al-Ahrar in Zagazig), `note`.
- `interGovernorate[]` — 27×26 = 702 directed pairs: `distanceKm`, `durationMin` (OSRM driving, capital to capital), `cost`:
  - `car.fuelEgp` — fuel only, 92-octane 22.25 EGP/L at 8 L/100km, tolls not included.
  - `intercityBus {lowEgp, highEgp}` — band calibrated to published Go Bus 2026 fares.
  - `microbus {lowEgp, highEgp}` — unverified, no published source.
  - `train {lowEgp, highEgp, class}` — 2nd-class AC band calibrated to published ENR fares; null when either governorate has no passenger rail.
  - Every cost object carries `approximate: true` and `basis` naming its source.
- `placeDistances[]` — 617 places × 27 origin governorates: `fromGovernorateCapital.<gov> {distanceKm, durationMin, approximate}`. Distances are from the governorate capital; the app can refine with the user's city coords.
- `placeAccess[]` — per place: existing `transportText` (from repo data-v2.js) and `nearestParking` (nearest OSM amenity=parking within 5 km: name, coords, fee, capacity, osmId, distanceM; `verified: false`). `parkingStatus` is `no-parking-mapped-within-5km` for 229 places — that means unmapped in OSM, not that no parking exists.

## 2. masrguide-restaurants.json

Restaurant suggestions near plan places (breakfast/lunch/dinner slots).

- `meta` — counts, tag coverage and caveats. `cuisineList` — every cuisine id found with Arabic/English labels and entry counts, for the UI cuisine picker.
- `restaurantsByPlace[]` — 617 places; each with `restaurants[]` (1,439 entries over 347 places): `name {ar,en}`, `amenityType`, `lat/lng`, `distanceM`, `phone`, `nearestPlaceId`, `source: OpenStreetMap`, `osmId`.
- `cuisine` is filled from OSM cuisine tags where tagged (561 unique OSM records re-fetched via Overpass, covering 1,154 of 1,439 list entries; the rest stay null - rerun enrichment later). `mealTypes` and `priceLevel` are null with verified:false: no free reliable source; fill manually or via a places API. Nothing was invented.
- Places with no OSM restaurant nearby are marked `restaurantStatus: none-mapped-in-osm-nearby`.

## Sources

- Distances/durations: OSRM demo server (router.project-osrm.org), driving profile.
- Fuel price: banker.news, 2026-11-28.
- Bus fares: prices2day.net Go Bus 2026 table (citing go-bus.com).
- Train fares: almasryalyoum.com/news/details/4382976 and prices2day.net ENR 2026 table.
- City coordinates, parking, restaurants: OpenStreetMap (ODbL) via Nominatim and Overpass.
