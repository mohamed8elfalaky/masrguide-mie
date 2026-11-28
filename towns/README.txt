Egypt towns/villages (OSM) - merged file
Rows: 4220 (all 27 governorates have files; coverage is UNEVEN).
Sources: own Overpass pull (17 governorates, incl. hamlets/suburbs) + Muse's osm-raw (commit ab627e6) for the remaining 10. De-duplicated by OSM node id.
Columns: name_ar, name_en, alt_names, governorate_id, markaz, markaz_method, lat, lon, place_type, osm_ref, source_url, license, fetched, verified
Caveats: governorate_id is the query file the node came from (bbox-based, can be wrong near borders; e.g. beheira holds many border rows, gharbia/port-said are low). markaz is only filled where a markaz relation was fetched (approx nearest centroid), otherwise empty. 1742 rows have Arabic names, 4084 English. verified=false for every row. Not a complete list of Egypt's ~4,700 villages.
License: ODbL 1.0, (c) OpenStreetMap contributors, https://www.openstreetmap.org/copyright. Fetched 2026-11-28.
