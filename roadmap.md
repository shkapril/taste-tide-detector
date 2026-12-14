# Open tasks

- [ ] Sour additions: Sauerkraut vs Steamed Cabbage and Mango Salsa vs Cucumber Salsa approved; preserve existing comparisons. Mango salsa and sauerkraut photos received; awaiting steamed cabbage and cucumber salsa photos. Sweet vanilla yogurt remains pending a non-duplicate partner and photo.
- [ ] Bitter additions: Cold Brew vs Black Coffee approved with a Black Coffee-only repeat exception; preserve Black Coffee vs Latte. Dandelion Greens Salad vs Bean Sprouts also requested. Awaiting cold brew, dandelion salad and bean sprout photos before adding comparisons and narrowly updating uniqueness tests.
- [ ] Salty comparison changes: awaiting baguette placement and rice cracker / cherry tomato photos.

- [x] Anonymous quiz choices, timing, undo/restart/completion stored in quiz_events; eight-answer browser run and private read denial verified; test events removed. 80 tests pass.
- [ ] A/B experiment and feedback survey: waits for the owner's comparison and survey scope; no variants enabled.

- [x] Unify all card clicks and move branch browsing into details; London/Seoul EN/KO desktop/mobile, branch saves/map links, keyboard clicks and filter return verified. 64 tests pass.

- [x] Keep cafés and bakeries together as 카페·빵집 / Cafés & bakeries; label pubs 펍·바·호프 / Pubs, bars & hof; shared filtering tests and Seoul/London EN/KO screens verified.

- [x] Keep Heytea as a Global chain: bilingual matching, default-list exclusion, one card per city; London 8 / Seoul 2 branches and Korean search verified in the browser.

- [x] Seoul cafés and bakeries: 19,590 added from the licence registers; 1,787 worldwide mega-chain branches dropped at import; Korean iconic/local brands registered and folded into one card each. 61 tests pass, Seoul list checked in the browser.
- [x] London worldwide mega chains: remove the 11 approved brands everywhere (792 branches), including operator-prefixed branches; keep smaller foreign chains such as Chipotle and Five Guys and preserve exclusions on FSA reimport.

- [x] Import Seoul 모범음식점 (2,698 places, 25 districts, Seoul Open Data Plaza) tagged Exemplary Restaurant / 모범음식점; 58 tests pass, EN/KO checked.
- [ ] Seoul 일반음식점 register (about 120,000 trading) is not loaded: too large for the app file; needs the user's choice of scope.
- [ ] Seoul 위생등급 우수업소 and 서울 미래유산 tags.

- [x] Food type and price (£/₩/$ ×1–4, estimated) filters below the mood sliders; price shown on cards and detail. 54 tests pass; EN/KO, desktop/mobile checked. Waiting on the user's answer about estimated vs confirmed-only prices.

- [x] Country-free Iconic / 아이코닉 labels; Noxy Brothers, Hagen Espresso Bar, Redemption Roasters, Saint Espresso, Rosslyn Coffee and Arome Bakery registered. 49 tests pass; EN/KO, detail and mobile grouping checked.

- [x] Fold chains into one card per brand per city with expandable branches; UK/SG Iconic Brand, Local chain and Global chain tags plus Brand filter in every city; 47 tests pass, desktop/mobile checked. Global chains hidden from the default list (shown via filter, name search, Saved).

- [x] Exclude 95 more London listings inside confirmed delivery-only facilities (Deliveroo Editions, Encore Kitchens, Cloud iX, Deliveroo sites); unconfirmed sites kept.

- [x] Exclude explicitly labelled delivery kitchens from London browsing/search/saved/detail while retaining dine-in multi-brand venues; 40 tests pass and browser checks confirm BDK exclusion, Enso retention and ten-card mobile list.

- [x] Hide repeated estimated-menu matching text on restaurant cards; preserve real menu recommendations, taste bars and dietary safeguards; EN/KO desktop/mobile checks passed.

- [x] Simplify city selection to Seoul/London/Singapore/Shanghai/New York tabs and a More cities dropdown; EN/KO desktop/mobile selection, refresh, keyboard dismissal and no upcoming venue downloads verified; 37 tests pass.

- [x] Add optional Google sign-in and private profile save/restore; guest access and test-account save/load verified. Google's account-selection flow requires the user's own browser check.
- [x] Add a restaurant recommendation link below the landing quiz button and verify existing taste results are reused.

- [x] Make restaurant name searches bypass city/type/saved filters, retaining dietary exclusions and warnings; verified on desktop/mobile with passing tests.
- [x] Show restaurants 10 per page with previous/next page controls.
- [x] Fix quiz buffering: shrink oversized food photos and keep restaurant data out of the quiz screens. Old full-size CDN photos (*.png.asset.json and the earlier large *.webp pointers no longer imported) stay until the app is republished, then delete them with lovable-assets delete.
- [x] Import every London food business meeting the FSA hygiene rule (all 33 boroughs, 29,525 added). Confirmed: include unknown cuisines using business-type estimates.

- [x] Romanize 11 Hangul-only venue names for English; Korean names, bilingual search and map lookup verified in list/detail; 30 tests pass.
- [x] Load restaurant data one city at a time (other cities only on opening them or typing a search); list, search and detail links verified.
- [x] Korean screens show city, area, category, menu names, badges and ingredients in Korean on the places list and detail; verified on desktop and mobile.

- [x] Add five Coming soon city tabs without venue data; exclude Taipei. Verified EN/KO on desktop/mobile, refresh, no venue downloads and existing Seoul list.

- [x] Add New York/Dubai Coming soon tabs and Mega City/Gourmet City package descriptions after Rome; EN/KO desktop/mobile, refresh, no venue loading and existing Seoul list verified; 37 tests pass.
- [x] Show own taste card on Explore and add a 16-card Taste card filter (URL `card`); EN desktop/mobile verified.
- [x] Same-card popularity: anonymous like totals per taste card on Explore and detail; detail match follows the selected card.
- [x] Rename Explore's 'Update my taste' to 'Edit profile'; from there let the user change dietary habits and retake taste quizzes.

- [x] No repeated quiz dishes: 70 overlapping comparisons removed (160 → 90), every dish and photo used once; 76 tests pass and a full 56-question run showed 112 distinct dishes.
- [x] Vegan top-up: 8 approved plant-based comparisons added (sweet 1, rich 5, salty 2) with 13 new photos; 77 tests pass, vegan rich run showed 16 distinct dishes.
- [x] Vegan pools filled: 7 more plant-based comparisons (sweet 1, bitter 1, salty 2, spicy 3) with 9 new photos; a vegan run of all seven quizzes showed 16 distinct dishes each.
