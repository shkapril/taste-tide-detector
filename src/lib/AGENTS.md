# src/lib

- quizEvents.ts builds private append-only quiz events; keep anonymous resultSessionId separate from accounts, capture undo/restart alongside answers, and never collect allergy details. Increment QUIZ_DATASET_VERSION when comparisons/scoring change so analysis can separate datasets.

- tasteCards.ts drives Explore's taste-card filter (URL `card`, also carried to /explore/:venueId): a card's idealScores replace the mood baseline on all seven axes; the user's own card needs all seven tastes, and avoidances stay the user's. Cards come from tasteCharacters.ts, so a new archetype needs no screen change, but its slug must be added to the list in the `sync_venue_likes` database function.
- cardLikes.ts mirrors the on-device saved list to `venue_likes` through `sync_venue_likes` under a random `likeDeviceId` (never the quiz-statistics session) and only for devices that have a card; screens read totals through `get_card_likes`. The table has no policies on purpose: only those two functions touch it, so devices are never readable.
- Korean quiz dish names live in dishNamesKo.ts (shown through dishName), separate from i18nKo.ts because dish names collide with ingredient names; tests/dishNames.test.ts fails when a quizData option has no Korean name.
