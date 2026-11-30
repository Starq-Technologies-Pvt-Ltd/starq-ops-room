# HOADHAA — Founder's Product Vision (Ground Truth)

> **HISTORICAL EVIDENCE (reconciled 2026-11-30, CRBR15-DIRTY):** dated operational record, preserved verbatim as evidence — not active authority. Current authority is `CURRENT_ORGANIZATION.md` (Cloudroom Main Command VISION = Strategic Project Director; DEADPOOL owns Hoadhaa; PICARD owns StarqERP). Seats/designations named below (e.g. w2:p8, w3:p3, AG w2:p3 as active, ELDER, Chief Engineer) are historical as of 2026-11-27. Room is SQLite-authoritative; see `docs/operations/CURRENT-OPERATING-CONTRACT-2026-11-30.md`.
Source: Mustarq, Founder, Starq Technologies Pvt Ltd. Delivered verbatim to Main Command Vision, 2026-11-22. This is authoritative founder intent — treat as ground truth for all Hoadhaa reconstruction/product decisions, not inference.

---

## 1. What Hoadhaa Actually Is
Hoadhaa solves a problem nearly everyone in Malé has: products are probably available nearby, but there's no easy way to find out where. Not a directory or a map app — **a search engine for local commerce, powered by a connected commercial map.** Product name = "Commercial Graph of the Maldives" because it connects businesses, locations, products, services, and their relationships. The map is how people explore connections geographically; search is how they find what they need.

## 2. The Experience
Clean, Google-like search screen. Type what you're looking for (a brake pad, a charger, shampoo, a spare part) — Hoadhaa shows relevant businesses and locations. No need to know a shop's name first; discover the shop through the product. Must be usable by schoolchildren, grandparents, non-technical people — they only need to know what they're looking for.

## 3. Not Launching Empty
Hoadhaa launches with its commercial map already populated — this is fundamental to its identity, not a growth-phase feature. Original Nexus Hermes engineering built discovery/collection mechanisms; one free-API collection run produced ~3,500 business records, which survived in the original Supabase infrastructure — one of the most important achievements of the original work. IMPORTANT NUANCE: ~3,500 records = broader collected business data, NOT 3,500 verified Malé storefronts — do not conflate the two. Launch focus is Malé City first, then Greater Malé, then other islands. Engineering establishes the foundation; contributors are never expected to build it from nothing.

## 4. The Real Innovation: Photographs → Searchable Products
Core launch capability, not a future feature. A contributor photographs shelves in a shop with no online catalogue. The system analyzes images, recognizes visible products/product info, converts observations into structured searchable product records, associates them with the correct business. After validation, they populate that shop's digital storefront. A small shop becomes searchable without a website or manual entry of hundreds of products. Photograph → product information → storefront → part of the commercial graph. Distinction: photo evidence proves a product has been *seen* at a business — it is NOT proof of current stock. Must distinguish observed product availability from merchant-confirmed inventory.

## 5. Contributors
Engineering provides the initial map/foundation; contributors enrich it. They photograph products/shelves, verify places, correct outdated info, identify missing businesses. Their biggest contribution isn't adding pins — it's revealing what's actually inside businesses. Every accepted contribution makes the graph richer; a shop goes from name+location to a searchable catalogue through community participation.

## 6. Gamification (launch-critical, not decorative)
Inspired by old-school Foursquare: check-ins, points, achievements, leaderboards, competing with friends. Dedicated contributor experience rewarding usefulness/accuracy of contributions (verified info, product discoveries, accepted photos) — NOT raw photo-upload volume. Verification matters because the graph must become more trustworthy as it grows. This is part of how Hoadhaa drives continuous discovery/enrichment from day one.

## 7. What Hoadhaa Means for Business Owners
A business can have a discoverable presence even before the owner participates — contributors enrich its basic storefront. When the owner claims it, they maintain details and manage their catalogue. Free claimed-storefront model = limited, manually maintained product catalogue — accessible digital visibility without requiring a website or complex software. This is only the beginning of the merchant relationship (see §8).

## 8. Why StarqERP Exists (deliberate commercial strategy, not an accidental pairing)
Problem: a manually maintained Hoadhaa catalogue drifts out of sync with a shop's real day-to-day changes (new stock, sellouts, price changes). Founder wanted the information businesses already manage during daily operations to feed the storefronts customers search — this led to the POS requirement, which expanded into StarqERP (full ERP).
- First paid merchant subscription = StarqERP POS (not full ERP) — immediately useful: manage daily sales/products, which then feeds the Hoadhaa storefront automatically.
- Relationship: Hoadhaa helps customers discover businesses → StarqERP helps businesses manage operations → the business's operational data makes the graph more useful.
- Over time: merchants can add ERP modules/bundles/add-ons. POS = entry point into merchant market; broader ERP = long-term business-management offering.

## 9. How the Commercial Graph Grows — Three Sources, Working Together
1. **Discovery/collection systems** (engineering) — establish initial coverage (businesses, locations, geographic relationships).
2. **Contributor community** — verify info, photograph products, enrich storefronts, find missing details (depth + local knowledge).
3. **Businesses themselves** — claimed storefronts + integrated StarqERP = merchants contribute their own operational product info directly.
The graph is the underlying product. Map, search, website, customer app, vendor app are different interaction surfaces onto the SAME graph.

## 10. Geographic Sequencing
National vision ("Commercial Graph of the Maldives"), deliberately local execution. Priority order: Malé City (prove the map is useful, business info reliable, discovery works, contributor experience engaging) → Greater Malé → other islands as readiness allows. Never attempt comprehensive multi-island coverage simultaneously.

## 11. What Makes Hoadhaa Different
Not a directory, not just a map, not a conventional shopping app. Combines: local search + geographic discovery + structured commercial info + photographic product recognition + community verification + gamified contribution + business storefronts + merchant operational integration — ALL through one commercial graph. Primary purpose is NOT making every customer buy through Hoadhaa — it's helping people discover where something is available. Search without knowing the shop; photograph a shelf to make it discoverable; merchant benefits from being found and (via StarqERP) keeps product info connected to daily operations. Three facets of one graph, not three separate products.

## 12. Definition of Success
Success = Hoadhaa becomes something people use naturally — nobody spends hours asking around for a product; no small business stays invisible for lack of a web presence; discoveries get shared so others benefit. Contributors reveal availability, businesses maintain it, customers search it. Prove the model in Malé, then grow island by island.

**North star phrase (the actual success criterion, verbatim):** *"Just Hoadhaa it."*

---
## Implications for Reconstruction/AG Work (Vision's note, not founder text)
- The photo-recognition pipeline (image→product-record) and the gamified contributor system (points/achievements/leaderboards) are LAUNCH-CRITICAL per founder intent — AG's reconstruction evidence review should explicitly check for their presence/absence in the recovered codebase rather than assume they're deferred features. If evidence of either is missing from the reconstructed repo, that's a material gap to flag to the Founder, not a silent omission.
- The ~3,500 record count must never be reported as "3,500 verified Malé storefronts" in any future evidence/report — always as broader collected business data per founder correction.
- Product framing in any future guide/report should lead with "search engine for local commerce," not "business directory" or "map app."
