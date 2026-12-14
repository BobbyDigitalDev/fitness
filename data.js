// CLAUDE REMINDER: This is the single source of truth for all dashboard charts.
// Update these arrays whenever Bobby sends new data:
// - calorieData + proteinData → food logs / meal updates
// - weightData → morning weigh-ins
// - stepsData + walksData → Fitbit EOD stats or walk reports
// - sleepData → sleep screenshots
// - gymWorkoutsData → gym session logs (exercises, sets, weights) → Workouts card in index.html
//   STANDING CONVENTION (set 2026-08-26, per Bobby): if a JSONBin/app-logged workout session
//   conflicts with Fitbit's auto-detected activity data for the same day (e.g. Fitbit shows a
//   low Cardio Load / "rest day" but a real session was logged through the guide app), the
//   JSONBin/app-logged entry wins. Fitbit auto-detect is supplemental, not authoritative, for
//   workouts — it's known to miss sessions entirely. Correct any Fitbit-derived "rest day" /
//   "no workout" language elsewhere (sleepData/walksData/events notes) rather than leaving it stale.
// - meals array → Meals card in index.html
// - events array → Activity card in index.html
// Always keep data.js and index.html static sections in sync.

// Bobby's Fitness Data — THE SINGLE SOURCE OF TRUTH for the dashboard.
// index.html is a display engine only — it has no hardcoded facts about
// Bobby (no weights, dates, scores, gym pricing, activity text). Every
// fact on the dashboard is read from one of the arrays/objects below.
// To change what the dashboard shows, edit this file only.
//
// Dates are always full ISO ("YYYY-MM-DD") so they sort correctly across
// year boundaries — index.html converts them to a readable label like
// "Jul 24 '26" for display.
//
// How to add a new entry (one line each, append to the end of the array,
// oldest first so charts/sorting read correctly):
//
//   weightData:      { date: "2026-07-26", value: 205.1, note: "morning fasted" }
//                    → note "non-fasted" (any casing/substring) to exclude a reading from the trend line and the primary stat card
//   calorieData:     { date: "2026-07-26", value: 1850, note: "" }
//                    → note "partial" to mark a day still in progress (bar renders in blue, not green; card labels it "in progress")
//   proteinData:     { date: "2026-07-26", value: 194, note: "" }
//                    → note "partial" for in-progress day (bar renders blue); value: null if not tracked (e.g. party day)
//   sleepData:       { date: "2026-07-26", hours: 7.1, score: 82, readiness: 75, note: "" }
//                    → score/readiness: null if not yet synced from Fitbit; note "self-reported" if manual.
//                      Optional once Fitbit confirms: bedtime ("HH:MM"), wake ("HH:MM"), deep/rem/light/awake
//                      (minutes), oxygenVariation ("Low"/"Normal"/"High" per Fitbit's SpO2 variation reading).
//   stepsData:       { date: "2026-07-26", value: 9120, distance: 4.3, calories: 2400, floors: 12, zoneMin: 40 }
//                    → `distance` MUST be read from the "Distance" gauge/tile on the Fitbit daily view screenshot
//                      (the one showing steps/zone min/distance/calories together, e.g. "6.57 mi") — never derived,
//                      computed, or approximated from steps count or any other tile. This is the root number
//                      everything else (walksData's per-day sum, the "Distance Traversed" chart) has to reconcile
//                      against, so getting it from the wrong place breaks the chain silently. Confirmed explicitly
//                      by Bobby 2026-09-15 after pointing at this exact tile in a screenshot.
//   walksData:       { date: "2026-07-26", distance: 4.3, note: "" }
//                    → the day's GENERAL walking distance for the "Walks" chart. Add an entry every day Fitbit
//                      EOD stats come in — if there's no dedicated tracked walk, just use that day's total
//                      Fitbit distance (same number as stepsData.distance) and note why, e.g. "gym day" /
//                      "fishing day". Richer fields (duration, pace, elevation, hrZones, cardioLoad, name) are
//                      optional, for when Strava or Fitbit's own walk-detection gives more detail.
//                      Do NOT put dedicated GPS-tracked runs here — those go in runsData instead (separate chart).
//                      IMPORTANT (clarified 2026-08-11): the Walks chart sums every walksData entry sharing a
//                      date, and that sum should always equal the day's total Fitbit distance (stepsData.distance)
//                      — not just whatever specific walk(s) got auto-detected or GPS-tracked. If a day has a
//                      named/detailed walk that's smaller than the day's total, add a second entry for that same
//                      date named "Remainder of day's Fitbit distance" covering the gap (day total minus the
//                      already-logged walk(s)), so the chart reflects full-day distance traveled. Do NOT subtract
//                      a same-day run's distance from this remainder (reconfirmed 2026-08-11) — the Walks chart's
//                      daily total is simply "how far Bobby traveled that day," full stop, independent of what
//                      the separate Strava/Runs chart shows. See the 2026-07-26 entry (run day) as the example:
//                      its remainder is the full day-total-minus-walk gap, run distance included, not excluded.
//   runsData:        { date: "2026-07-26", name: "Prospect Park Loop", distance: 4.48, distanceFitbit: 3.70,
//                       movingTime: "56:01", elapsedTime: "1:00:03", avgPace: "12:29", fastestSplit: "10:24",
//                       calories: 793, elevationGain: 200, maxElevation: 163, avgHR: 143,
//                       hrZones: { peak: {min:7,pct:12}, vigorous: {min:44,pct:81}, moderate: {min:3,pct:5}, light: {min:0,pct:0} },
//                       cardioLoad: 99, zoneMin: 100, laps: ["14:21/mi", ...], note: "" }
//                    → distance/pace/calories from Strava (usually the complete track); distanceFitbit + HR/zone
//                      data from Fitbit (sometimes a partial capture if the watch started late — note it when so)
//   measurementData: { date: "2026-07-26", neck, shoulders, chest, waist, hips, bicepL, bicepR, thigh, calf, note: "" }
//                    → bicepL/bicepR (flexed) instead of a single bicep value, since Bobby's arms measure
//                      differently side to side — always log both.
//                    → tailor's-tape measurements in inches; leave a field null until measured
//   meals:           { date: "2026-07-26", time: "12:00", description: "grilled chicken + rice", photo: "food-photos/2026-07-26-grilled-chicken.jpeg",
//                       calories: 520, protein: 40, carbs: 45, fat: 15, sodium: 380, sodiumNote: "" }
//                    → one entry per photographed meal (see WORKFLOW.md for the full food-photo SOP).
//                      photo path is relative to site/index.html. sodiumNote: short flag text
//                      when an ingredient is notably high-sodium (blank/omit otherwise) — Bobby is on
//                      BP meds, so sodium gets called out same as calories.
//                      time: 24-hour "HH:MM", REQUIRED going forward (added 2026-08-03) — the
//                      Meals feed sorts by date+time so the most recent meal lands on top and same-day
//                      meals group in the right order. If the exact time isn't known, use your best
//                      estimate rather than omitting it — a missing time sorts before all others on
//                      that day and throws the grouping off, which is worse than an approximate time.
//   gymWorkoutsData: { date: "2026-08-01", gym: "Gym", label: "Day 1", startTime: "08:35", endTime: "09:34",
//                       duration: 59, exercises: [ { name: "Machine Chest Press", equipment: "",
//                       sets: [ { reps: 12, weight: 60, feel: "" }, ... ], note: "" } ], note: "" }
//                    → one entry per gym session, feeds the full-width Workouts card (added
//                      2026-08-03). exercises[].sets[] entries use either reps+weight (weighted/
//                      bodyweight sets) or duration (seconds, for planks/holds) — never both.
//                      Per-exercise note and the top-level session note both display inline; the
//                      session note is for whole-session context (e.g. a Fitbit auto-detect
//                      discrepancy), the exercise note is for exercise-specific context (see below).
//                      Scoped to the month-selector dropdown like the Meals/Activity feeds.
//                      exercises[].sets[].feel: one of "Easy" / "Just right" / "Hard" / "Too much" —
//                      captured per SET (moved here from per-exercise 2026-08-15, so a session that
//                      starts easy and falls apart by set 3 shows exactly where) via a dropdown next
//                      to each set's reps/weight or duration in the interactive HTML workout guides
//                      in workout_guides/, which log directly through the same JSONBin pending-queue
//                      pattern as Quick Log (see WORKFLOW.md). Leave null if not set (older sessions
//                      logged before the per-set version existed carry a single exercises[].feel
//                      instead — don't silently migrate old entries, just note the schema predates
//                      the split if it comes up).
//                      exercises[].note: doubles as a free-text "modifications" box in the guide UI
//                      (added 2026-08-15) — e.g. "did push-ups on my knees, varied hand angle, used
//                      the dumbbells as handles to keep my wrist straight" for the old snowboarding
//                      wrist injury. Same field also used for any other exercise-specific context a
//                      Cowork session adds by hand.
//                      startTime/endTime/duration: added 2026-08-08 — the guide pages now have a
//                      "Start Session" button (tap right before set 1) and capture the save-time as
//                      the end, so the JSONBin queue entry carries real startedAt/endedAt ISO
//                      timestamps. When merging a queue entry, prefer those over inferring the
//                      window from Fitbit's auto-detected walks (which have been off by 30+ min —
//                      see the Aug 8 Full-Body B session note for an example of the old, fuzzier
//                      approach). startedAt may be null if Bobby forgot to tap Start; duration in
//                      that case has to fall back to the old Fitbit-bookend estimate, flagged as such.
//   events:          { date: "2026-07-26", text: "Whatever happened, in one line. <strong>tags</strong> ok for emphasis." }
//                    → the Activity feed. Newest-looking-first is automatic (sorted by date,
//                      same-day entries shown in reverse of the order you added them). Both this
//                      feed and the Meals feed are scoped to the month-selector dropdown (added
//                      2026-08-03) — an entry only shows once its month is selected.
//                      Do NOT log meals/food here — that's what the meals[] array + Meals
//                      feed is for. Five meal-restating entries got removed 2026-08-03 for exactly
//                      this reason (pure duplication, no info the meals[] entry didn't already have).
//                      Same logic for gym sessions: don't summarize a workout here — that's what
//                      gymWorkoutsData + the Workouts card is for. The one existing gym-session
//                      event got removed 2026-08-03 when the Workouts card was built, since it was
//                      a strict subset of the same session's full exercise/set detail. Fitbit/walk
//                      narrative and genuine exceptions (e.g. "nutrition not logged today") still
//                      belong here.
//   meta.goalsSummary: edit the string directly. (Gym status and medications used to
//                    live here too — removed 2026-08-03, dashboard-display-only info that
//                    duplicated what's already tracked in gym/options.md and
//                    health/medications.md. Those .md files remain the real source of
//                    truth; Cowork sessions should keep reading them directly rather than
//                    expecting this file to carry that context.)

// Pre-tracking historical weigh-ins (May-Jun 2026), from a Fitbit Weight
// page screenshot sent 2026-09-11 — predates weightData's Jul 23 start.
// Reference only: NOT wired into any chart or the "inMonth" dashboard
// filter (Bobby doesn't want this surfaced on the dashboard even if May/Jun
// is selected from the month dropdown) — kept here purely so future
// before/after comparisons have real numbers to point to. Weekly averages
// per the screenshot: May 17-23 avg 203.5, May 24-30 avg 203.7, Jun 7-13
// avg 204.8, Jun 14-20 avg 204.9 (the stretch's peak), Jun 21-27 avg 203.5.
const preTrackingWeightData = [
  { date: "2026-05-23", value: 201.8 },
  { date: "2026-05-24", value: 202.4 },
  { date: "2026-05-27", value: 204.2 },
  { date: "2026-05-28", value: 204.8 },
  { date: "2026-06-08", value: 205 },
  { date: "2026-06-09", value: 206 },
  { date: "2026-06-10", value: 204.8 },
  { date: "2026-06-12", value: 203.8 },
  { date: "2026-06-15", value: 206.2 },
  { date: "2026-06-16", value: 204.4 },
  { date: "2026-06-17", value: 204.6 },
  { date: "2026-06-18", value: 205.2 },
  { date: "2026-06-19", value: 205 },
  { date: "2026-06-20", value: 204.6 },
  { date: "2026-06-22", value: 200.6 },
  { date: "2026-06-23", value: 203.2 },
  { date: "2026-06-25", value: 205.6 }
];

const weightData = [
  { date: "2026-07-23", value: 203.2, note: "morning fasted" },
  { date: "2026-07-25", value: 204.6, note: "afternoon non-fasted — exclude from trend" },
  { date: "2026-07-26", value: 202.2, note: "morning fasted" },
  { date: "2026-07-27", value: 201.8, note: "morning fasted" },
  { date: "2026-07-28", value: 202.2, note: "morning fasted" },
  { date: "2026-07-30", value: 203.8, note: "morning fasted" },
  { date: "2026-07-31", value: 204.6, note: "morning" },
  { date: "2026-08-01", value: 203.8, note: "morning fasted" },
  { date: "2026-08-02", value: 202.4, note: "morning fasted (via Fitbit sync, fishing day)" },
  { date: "2026-08-03", value: 203.4, note: "morning fasted" },
  { date: "2026-08-04", value: 203.8, note: "morning fasted" },
  { date: "2026-08-06", value: 204.2, note: "backfilled via Fitbit sync, fasted status unconfirmed" },
  { date: "2026-08-07", value: 202.6, note: "morning fasted" },
  { date: "2026-08-08", value: 203.8, note: "via Fitbit smart scale sync, timing unspecified" },
  { date: "2026-08-09", value: 203.2, note: "via Fitbit smart scale sync, timing unspecified" },
  { date: "2026-08-10", value: 204.8, note: "morning fasted" },
  { date: "2026-08-11", value: 204.2, note: "via Fitbit smart scale sync, timing unspecified" },
  { date: "2026-08-12", value: 202.2, note: "morning fasted" },
  { date: "2026-08-13", value: 202.8, note: "via Fitbit smart scale sync, timing unspecified" },
  { date: "2026-08-24", value: 203, note: "via Fitbit smart scale sync, timing unspecified — first weigh-in logged since Aug 13, back in NYC" },
  { date: "2026-08-25", value: 202.2, note: "via Fitbit smart scale sync, morning weigh-in — down 0.8 lb from yesterday" },
  { date: "2026-08-26", value: 200.6, note: "via Fitbit smart scale sync, morning weigh-in — down 1.6 lb from yesterday, lowest reading logged since Aug 12" },
  { date: "2026-08-27", value: 199.8, note: "via Fitbit app (Weight Trends screen), timing/fasted status unspecified — down 0.8 lb from yesterday, first sub-200 reading and the lowest value on file since tracking started Jul 23 (previous low: 201.8 on Jul 27). 4th straight down day (203 → 202.2 → 200.6 → 199.8, -3.2 lb over 4 days)." },
  { date: "2026-08-28", value: 202.2, note: "via Fitbit app (Weight Trends screen), timing/fasted status unspecified — up 2.4 lb from yesterday's 199.8 low, back to the same value as Aug 25/26 combined average. Confirms the read given at the time: the 199.8 reading was likely a partial water-weight flush layered on top of real progress, not a stable new baseline — this bounce-back is the expected correction." },
  { date: "2026-08-29", value: 201, note: "via Fitbit app (Weight Trends screen), fasted morning weigh-in — down 1.2 lb from yesterday's 202.2. This week's daily average sits at 201.4 lb, and the 30-day trend line (Weight Trend) is still sloping down despite the day-to-day bounce between the 199.8 low and the 202.2 high." },
  { date: "2026-08-30", value: 201.2, note: "via Fitbit 'You' tab daily summary (not the Weight Trends screen), fasted status not specified — screenshot sent 2026-08-31 for the prior day. Essentially flat vs. Aug 29's 201." },
  { date: "2026-08-31", value: 201.6, note: "via Fitbit 'You' tab daily summary, fasted status not specified — screenshot sent 2026-09-01 for the prior day. Up 0.4 lb from Aug 30's 201.2, within normal day-to-day noise." },
  { date: "2026-09-01", value: 201.8, note: "via Fitbit 'You' tab daily summary, fasted status not specified — screenshot sent 2026-09-02 for the prior day. Up 0.2 lb from Aug 31's 201.6, within normal day-to-day noise." },
  { date: "2026-09-02", value: 200.8, note: "via Fitbit 'You' tab daily summary, fasted status not specified — screenshot sent 2026-09-03 for the prior day. Down 1.0 lb from Sep 1's 201.8, first sub-201 reading since Aug 29's 201." },
  { date: "2026-09-03", value: 201.2, note: "via Fitbit 'You' tab daily summary, fasted status not specified — screenshot sent 2026-09-04 for the prior day. Up 0.4 lb from Sep 2's 200.8, within normal day-to-day noise." },
  { date: "2026-09-04", value: 201.6, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from a Sep 4 screenshot. Up 0.4 lb from Sep 3's 201.2, within normal day-to-day noise." },
  { date: "2026-09-05", value: 200.8, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from a Sep 5 screenshot. Down 0.8 lb from Sep 4's 201.6." },
  { date: "2026-09-06", value: 204.0, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from a Sep 6 screenshot. Up 3.2 lb from Sep 5's 200.8, a bigger jump than the usual day-to-day noise — holiday weekend, meals not logged." },
  { date: "2026-09-08", value: 202.6, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from a Sep 9 screenshot labeled 'Yesterday'. Down 1.4 lb from Sep 6's 204.0 (no new weigh-in shown Sep 7), back close to the pre-holiday-weekend range. Meals resumed logging this day." },
  { date: "2026-09-09", value: 201.6, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from a Sep 10 screenshot labeled 'Yesterday'. Down 1.0 lb from Sep 8's 202.6." },
  { date: "2026-09-10", value: 201.6, note: "via Fitbit Weight page 30-day trend/weekly list, fasted status not specified — backfilled from a Sep 11 screenshot. Flat vs. Sep 9's 201.6." },
  { date: "2026-09-11", value: 201, note: "via Fitbit Weight page 30-day trend/weekly list, fasted status not specified — same-day entry. Down 0.6 lb from Sep 10's 201.6." },
  { date: "2026-09-14", value: 201, note: "via Fitbit Weight page weekly list, fasted status not specified — backfilled from a Sep 15 screenshot. No weigh-in shown for Sep 12 or Sep 13 (real gap in the Fitbit data, not just missing from the log — those two days have no entry to backfill). Flat vs. Sep 11's 201." },
  { date: "2026-09-15", value: 201.2, note: "via Fitbit Weight page weekly list, fasted status not specified — same-day entry. Up 0.2 lb from Sep 14's 201, within normal day-to-day noise." },
  { date: "2026-09-17", value: 199.2, note: "via Fitbit Weight Log entry screen, fasted status not specified — same-day entry, BMI 24.3 per the app. Down 2.0 lb from Sep 15's 201.2 (no weigh-in shown Sep 16, confirmed gap — see stepsData note for that day). First sub-200 reading since Aug 27's 199.8. Bigger than the recent day-to-day swings (mostly ±0.2-1.0 lb), so worth confirming with the next weigh-in before reading too much into a single data point, though it's consistent with the flat-to-down drift since early September." },
  { date: "2026-09-18", value: 200.6, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from a Sep 20 screenshot viewing the Sep 18 date page directly. Up 1.4 lb from Sep 17's 199.2 — the bounce-back the Sep 17 note flagged as likely, given how much bigger that single-day drop was than the usual noise. Still down slightly from Sep 15's 201.2, so the overall drift stays flat-to-down." },
  { date: "2026-09-19", value: 200.8, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from a Sep 20 screenshot labeled 'Yesterday'. Up 0.2 lb from Sep 18's 200.6, essentially flat and within normal noise." },
  { date: "2026-09-21", value: 201.6, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from a Sep 22 screenshot labeled 'Yesterday'. No weigh-in shown for Sep 20 (real gap — see stepsData note for that day). Up 0.8 lb from Sep 19's 200.8, within normal noise." },
  { date: "2026-09-23", value: 199.6, note: "via Fitbit 'You' tab daily summary weight tile, fasted status not specified — backfilled from an Oct 3 screenshot viewing the Sep 27 date page directly (the tile still showed this Sep 23 reading as the most recent, meaning no new weigh-in synced Sep 24-27). Down 2.0 lb from Sep 21's 201.6 — bigger than the usual day-to-day noise but in line with the overall flat-to-down drift since early September." },
  { date: "2026-09-28", value: 201, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from an Oct 3 screenshot viewing the Sep 28 date page directly. Up 1.4 lb from Sep 23's 199.6 (last known reading — no scale during the Sep 24-27 Dallas trip, so this isn't a clean day-to-day comparison)." },
  { date: "2026-09-29", value: 198.2, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from an Oct 3 screenshot viewing the Sep 29 date page directly. Down 2.8 lb from Sep 28's 201 — a bigger single-day drop than the usual noise, worth a glance but not alarming on its own." },
  { date: "2026-09-30", value: 197.8, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from an Oct 3 screenshot viewing the Sep 30 date page directly. Down 0.4 lb from Sep 29's 198.2. Lowest reading logged so far." },
  { date: "2026-10-01", value: 198.2, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from an Oct 3 screenshot viewing the Oct 1 date page directly. Up 0.4 lb from Sep 30's 197.8, within normal noise. Still well down from Sep 21's 201.6." },
  { date: "2026-10-02", value: 199.6, note: "via Fitbit 'You' tab daily summary, fasted status not specified — backfilled from an Oct 3 screenshot labeled 'Yesterday'. Up 1.4 lb from Oct 1's 198.2, within normal noise. Still down 2.0 lb from Sep 21's 201.6, the last reading before that gap." },
  { date: "2026-10-03", value: 198.6, note: "via Fitbit Weight page weekly list, morning weigh-in — backfilled from an Oct 4 screenshot of the Weight log. Down 1.0 lb from Oct 2's 199.6." },
  { date: "2026-10-04", value: 200.8, note: "via Fitbit Weight page, morning weigh-in, same-day entry. Up 2.2 lb from Oct 3's 198.6." },
  { date: "2026-10-05", value: 200.8, note: "via Fitbit Weight page weekly list, morning weigh-in — backfilled from an Oct 7 screenshot of the Weight log. Same as Oct 4's 200.8." },
  { date: "2026-10-06", value: 200.4, note: "via Fitbit, morning weigh-in, backfilled from an Oct 7 screenshot labeled 'Yesterday'. Down 0.4 lb from Oct 5's 200.8." },
  { date: "2026-10-07", value: 199, note: "via Fitbit Weight page weekly list, morning weigh-in, same-day entry (displayed as 199 with no decimal, like Sep 28's 201). Down 1.4 lb from Oct 6's 200.4." },
  { date: "2026-10-08", value: 198.8, note: "via Fitbit, morning weigh-in, backfilled from an Oct 13 screenshot viewing the Oct 8 date page directly. Down 0.2 lb from Oct 7's 199." },
  { date: "2026-10-09", value: 200.2, note: "via Fitbit, morning weigh-in, backfilled from an Oct 13 screenshot viewing the Oct 9 date page directly. Up 1.4 lb from Oct 8's 198.8." },
  { date: "2026-10-11", value: 199.2, note: "via Fitbit, morning weigh-in, backfilled from an Oct 13 screenshot viewing the Oct 11 date page directly. Down 1.0 lb from Oct 9's 200.2 (no Oct 10 weigh-in)." },
  { date: "2026-10-12", value: 201, note: "via Fitbit Weight page weekly list, morning weigh-in, backfilled from an Oct 13 screenshot. Up 1.8 lb from Oct 11's 199.2." },
  { date: "2026-10-13", value: 201.6, note: "via Fitbit Weight page weekly list, morning weigh-in, same-day entry. Up 0.6 lb from Oct 12's 201." },
  { date: "2026-10-14", value: 201, note: "via Fitbit, backfilled from an Oct 15 screenshot of the Oct 14 date page, where the Weight tile read 201 lb labeled 'Yesterday' (a tile labeled with the same day, not an older date, so treated as a genuine Oct 14 weigh-in rather than a carried-forward value; the Weight log list itself wasn't in the screenshot). Down 0.6 lb from Oct 13's 201.6." },
  { date: "2026-10-15", value: 200, note: "via Fitbit, backfilled from an Oct 16 screenshot of the Oct 15 date page, where the Weight tile read 200 lb labeled 'Yesterday' (same-day label, so treated as a genuine Oct 15 weigh-in rather than a carried-forward value; the Weight log list itself wasn't in the screenshot). Down 1.0 lb from Oct 14's 201 and 1.6 lb from Oct 13's 201.6, despite Oct 15 being a 3,000+ cal day by the food log (the weigh-in is a morning reading, so it predates that day's eating)." },
  { date: "2026-10-16", value: 200.6, note: "via Fitbit, morning weigh-in, backfilled from an Oct 19 screenshot viewing the Oct 16 date page directly (the tile was labeled Oct 16, so a genuine same-day entry). Up 0.6 lb from Oct 15's 200." },
  { date: "2026-10-17", value: 201.2, note: "via Fitbit, morning weigh-in, backfilled from an Oct 19 screenshot viewing the Oct 17 date page directly (tile labeled Oct 17, so a genuine same-day entry). Up 0.6 lb from Oct 16's 200.6." },
  { date: "2026-10-18", value: 201.6, note: "via Fitbit, morning weigh-in, backfilled from an Oct 19 screenshot of the Oct 18 date page, where the Weight tile read 201.6 lb labeled 'Yesterday' (a same-day label, so treated as a genuine Oct 18 weigh-in rather than a carried-forward value; the Weight log list itself wasn't in the screenshot). Up 0.4 lb from Oct 17's 201.2, and equal to Oct 13's 201.6, the high of the past three weeks." },
  { date: "2026-10-19", value: 202.2, note: "via Fitbit Weight page weekly list, morning weigh-in, same-day entry. Up 0.6 lb from Oct 18's 201.6 and the highest weigh-in since Sep 28 at least (Oct 4-18 ranged 198.8-201.6). The same screenshot's list matches the logged Oct 11-18 values. This Week average 201.9 lbs, Last Week 200.6 lbs, Oct 4-10 200 lbs, so the weekly average has risen about 1-2 lb over two weeks, with the pie slices and the heavier-eating days of Oct 15-17 in that window." },
  { date: "2026-11-29", value: 202.6, note: "via Google Health (Fitbit) Weight list screen (week of Nov 29-Dec 5), read on 2026-12-14. Oct 20 to Nov 28 weigh-ins are not yet logged." },
  { date: "2026-11-30", value: 200.4, note: "via Google Health (Fitbit) Weight list screen (week of Nov 29-Dec 5), read on 2026-12-14. Down 2.2 lb vs the previous day (202.6). Oct 20 to Nov 28 weigh-ins are not yet logged." },
  { date: "2026-12-01", value: 200.0, note: "via Google Health (Fitbit) Weight list screen (week of Nov 29-Dec 5), read on 2026-12-14. Down 0.4 lb vs the previous day (200.4). Oct 20 to Nov 28 weigh-ins are not yet logged." },
  { date: "2026-12-02", value: 201.0, note: "via Google Health (Fitbit) Weight list screen (week of Nov 29-Dec 5), read on 2026-12-14. Up 1.0 lb vs the previous day (200.0). Oct 20 to Nov 28 weigh-ins are not yet logged." },
  { date: "2026-12-03", value: 201.6, note: "via Google Health (Fitbit) Weight list screen (week of Nov 29-Dec 5), read on 2026-12-14. Up 0.6 lb vs the previous day (201.0). Oct 20 to Nov 28 weigh-ins are not yet logged." },
  { date: "2026-12-04", value: 201.0, note: "via Google Health (Fitbit) Weight list screen (week of Nov 29-Dec 5), read on 2026-12-14. Down 0.6 lb vs the previous day (201.6). Oct 20 to Nov 28 weigh-ins are not yet logged." },
  { date: "2026-12-05", value: 201.8, note: "via Google Health (Fitbit) Weight list screen (week of Nov 29-Dec 5), read on 2026-12-14. Up 0.8 lb vs the previous day (201.0). Oct 20 to Nov 28 weigh-ins are not yet logged." },
  { date: "2026-12-06", value: 201.6, note: "via Google Health (Fitbit) Weight list screen (week of Dec 6-12), read on 2026-12-14. Down 0.2 lb vs Dec 5 (201.8). The list has no Dec 7 weigh-in. Oct 20 to Nov 28 weigh-ins are not yet logged." },
  { date: "2026-12-08", value: 201.8, note: "via Google Health (Fitbit) Weight list screen (week of Dec 8-14), read on 2026-12-14. Down 0.4 lb vs the previous logged weigh-in (202.2). Oct 20 to Nov 28 weigh-ins are not yet logged. The Dec 6-12 list has no Dec 7 weigh-in." },
  { date: "2026-12-09", value: 202.6, note: "via Google Health (Fitbit) Weight list screen (week of Dec 8-14), read on 2026-12-14. Up 0.8 lb vs the previous logged weigh-in (201.8). Oct 20 to Nov 28 weigh-ins are not yet logged. The Dec 6-12 list has no Dec 7 weigh-in." },
  { date: "2026-12-10", value: 201.8, note: "via Google Health (Fitbit) Weight list screen (week of Dec 8-14), read on 2026-12-14. Down 0.8 lb vs the previous logged weigh-in (202.6). Oct 20 to Nov 28 weigh-ins are not yet logged. The Dec 6-12 list has no Dec 7 weigh-in." },
  { date: "2026-12-11", value: 202.4, note: "via Google Health (Fitbit) Weight list screen (week of Dec 8-14), read on 2026-12-14. Up 0.6 lb vs the previous logged weigh-in (201.8). Oct 20 to Nov 28 weigh-ins are not yet logged. The Dec 6-12 list has no Dec 7 weigh-in." },
  { date: "2026-12-12", value: 201.8, note: "via Google Health (Fitbit) Weight list screen (week of Dec 8-14), read on 2026-12-14. Down 0.6 lb vs the previous logged weigh-in (202.4). Oct 20 to Nov 28 weigh-ins are not yet logged. The Dec 6-12 list has no Dec 7 weigh-in." },
  { date: "2026-12-13", value: 201.0, note: "via Google Health (Fitbit) Weight list screen (week of Dec 8-14), read on 2026-12-14. Down 0.8 lb vs the previous logged weigh-in (201.8). Oct 20 to Nov 28 weigh-ins are not yet logged. The Dec 6-12 list has no Dec 7 weigh-in." },
  { date: "2026-12-14", value: 201.0, note: "via Google Health (Fitbit) Weight list screen (week of Dec 8-14), read on 2026-12-14. Unchanged vs the previous logged weigh-in (201.0). Oct 20 to Nov 28 weigh-ins are not yet logged. The Dec 6-12 list has no Dec 7 weigh-in. Logged on the day, from the Today row of the list." },
];

const calorieData = [
  { date: "2026-07-24", value: 1600, note: "Mets game night" },
  { date: "2026-07-25", value: 2225, note: "final — ~225 cal over the 2,000 target" },
  { date: "2026-07-26", value: 2335, note: "final — ~1,836 cal net deficit (burned 4,171, consumed ~2,335)" },
  { date: "2026-07-27", value: 2845, burned: 3011, note: "final — first day hitting 180g+ protein target (~199g). Burned corrected 2026-08-03 from 2,825 to 3,011 per final Fitbit sync." },
  { date: "2026-07-29", value: 2722, note: "final — ~322 over 2,400 target; protein 194g ✅" },
  { date: "2026-07-30", value: 2818, note: "final — meals[] entries for this day sum to only 2,478 (checked 2026-08-18); the meals list was backfilled from memory on 2026-08-03, well after the fact, and this total predates that system entirely (likely from Bobby's own tracking at the time). Gap of ~340 cal is presumably a forgotten item from that far back — leaving the original total as authoritative rather than fabricating a meal to force a match." },
  { date: "2026-07-31", value: 2675, note: "final — meals[] entries for this day sum to only 2,385 (checked 2026-08-18); same root cause as Jul 30 — the meals list here is a 2026-08-03 memory reconstruction (see the 'time estimated — not logged' notes on those entries) and undercounts by ~290 cal. Not something Fitbit data can resolve since it doesn't track food; left as a known, unreconciled gap." },
  { date: "2026-08-01", value: 1935, note: "final" },
  { date: "2026-08-02", value: null, note: "not logged — fishing day, off pattern" },
  { date: "2026-08-03", value: 2435, note: "final — ~35 cal over the 2,400 target" },
  { date: "2026-08-04", value: 1945, note: "final — corrected after chicken label" },
  { date: "2026-08-05", value: 2850, note: "final — well over the 2,400 target, driven mostly by the restaurant dinner" },
  { date: "2026-08-06", value: 2183, note: "final — includes a retroactively-logged concert bratwurst + beer" },
  { date: "2026-08-07", value: 2110, note: "partial — breakfast+shake, lunch, and fig bar/crisps snack so far" },
  { date: "2026-08-08", value: 2210, note: "partial — pre-workout meal, post-workout Gai bowl, and afternoon shake so far" },
  { date: "2026-08-09", value: null, note: "not logged — family day, cemetery visit, off pattern" },
  { date: "2026-08-10", value: 2825, note: "final — breakfast, morning shake, lunch, dinner, and banana chip dessert; ~425 over the 2,400 target, mostly from the dessert" },
  { date: "2026-08-11", value: 2255, note: "partial — breakfast, morning shake, lunch, fig bar snack, and dinner so far" },
  { date: "2026-08-12", value: 1965, note: "breakfast, lunch + chips, Sun Chips snack, and dinner now logged (lunch/chips/dinner backfilled 2026-08-13) — treating as complete unless Bobby flags another missed meal" },
  { date: "2026-08-13", value: 2305, note: "partial — breakfast, Sun Chips snack, Little Beet lunch, and afternoon shake so far" },
  { date: "2026-08-14", value: 2265, note: "final — fast-food breakfast box (pre-flight), cereal/coconut milk/trail mix, ribeye salad dinner, and popcorn snack; flight day down to Cape Coral" },
  { date: "2026-08-15", value: 1540, note: "final — cereal+banana breakfast and BBQ ribs lunch, confirmed that's all he ate that day; ~860 cal under the 2,400 target" },
  { date: "2026-08-16", value: 2530, note: "final — cereal+banana, Chobani yogurt, ribeye+salad dinner, 2 mini cherry pies, and a post-dinner trail mix handful; final full day in Cape Coral" },
  { date: "2026-08-17", value: 4112, note: "final — brunch, a Chobani yogurt + trail mix snack, a full cup of trail mix, a cereal+banana snack, and a cheat-day Outback dinner (Rockhampton Ribeye & Gold Coast Coconut Shrimp)" },
  { date: "2026-08-18", value: 2230, note: "final — cereal+banana breakfast, an Epsa Orangeade, a beef & lamb shawarma wrap with fries, and a small baklava slice" },
  { date: "2026-08-19", value: 2345, note: "cereal+banana breakfast, a Chobani blueberry yogurt, a grilled ribeye lunch, an Entenmann's mini cherry pie, a half-ribeye dinner with a large dressed spring mix salad, and stovetop popcorn (olive oil) before bed" },
  { date: "2026-08-20", value: 2015, note: "final — ribeye steak + spinach-herb omelette brunch, a trail mix snack, and a bacon burger patty dinner with 2 mini Coronitas at Dad's" },
  { date: "2026-08-21", value: 3170, note: "final — ribeye steak + spring mix omelette breakfast, a cereal/coconut milk/banana bowl, and a cheat-day dinner (whole 12\" no-cheese Domino's Meatzza + a 20oz Coke) logged retroactively 2026-08-24; ~770 cal over the 2,400 target, driven almost entirely by the pizza dinner" },
  { date: "2026-08-22", value: 2369, note: "final — company fishing/grilling day, logged retroactively 2026-08-24 from Bobby's recollection and a grocery purchase photo: 3 Sweet Italian sausage links, a thick-cut ribeye (~1/3 eaten) and salad in the day, a separate thinner ribeye (~half eaten) and a 4th beer at night, 4 Modelo Negra total. No breakfast, confirmed. Sodium is a rough built-up estimate, not label-exact." },
  { date: "2026-08-23", value: 2565, note: "final — travel/flight-home day, logged retroactively 2026-08-24: 2 bowls of cereal+coconut milk with dried strawberries, plantain chips + Biscoff cookies on the JetBlue flight, and a large Chinese takeout dinner (house special fried rice + boneless ribs, no sauce) once home. Dinner portions are a rough visual estimate (no receipt/menu); sodium is very high (~4,445mg total) driven almost entirely by the takeout." },
  { date: "2026-08-24", value: 2239, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast, a tuna salad and hard boiled egg lunch, a Chobani Blueberry Greek Yogurt after-walk snack, a ribeye + sweet potato dinner, and a stovetop popcorn snack so far; day likely complete but not explicitly confirmed" },
  { date: "2026-08-25", value: 2025, note: "partial — takeout eggs-over-easy and sausage patty breakfast, a Chobani strawberry Greek yogurt snack, a tuna salad and hard boiled egg lunch, a Sun Chips snack, a Whole Foods Sonoma Chicken Salad Wrap after-workout dinner, a whole container of coconut water, and a bakery coffee caramel cookie for dessert so far; day likely complete but not explicitly confirmed" },
  { date: "2026-08-26", value: 1954, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast (takeout), a tuna salad and hard boiled egg lunch, a Chobani blueberry Greek yogurt, a Sun Chips snack, a Chobani strawberry Greek yogurt, and an after-gym Gai Chicken & Rice dinner so far; day likely complete but not explicitly confirmed" },
  { date: "2026-08-27", value: 2623, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast, a Sun Chips snack, a Chobani strawberry Greek yogurt, a tuna salad and hard boiled egg lunch, a Berry Yogurt Parfait with Granola, a second Sun Chips + Nature's Bakery Blueberry Fig Bar before leaving work, a pork cutlet/romaine/steamed sweet potato dinner, and a PB banana almond milk shake (no protein powder) for dessert so far; day likely complete but not explicitly confirmed" },
  { date: "2026-08-28", value: 1860, note: "partial — breakfast + ginger beef wrap lunch + Chobani yogurt + Sun Chips + after-gym Gai Roasted Chicken Bowl dinner so far" },
  { date: "2026-08-29", value: 914, note: "partial — post-Pilates Whole Foods jerk chicken + a 2-cookie treat so far" },
  { date: "2026-08-31", value: 1460, note: "partial — Whole Foods jerk chicken thigh, a full bottle of coconut water sipped through the Full-Body B workout, an after-gym Gai Roasted Chicken Bowl dinner, and half a Canada Dry ginger ale; day likely complete but not explicitly confirmed" },
  { date: "2026-09-01", value: 2380, note: "final — usual eggs-over-hard-and-sausage-patty breakfast, a Chobani strawberry Greek yogurt, a SunChips Garden Salsa snack, a tuna salad/crackers (3 packs)/Chobani blueberry yogurt lunch, a That's It Apple + Cinnamon Crisps treat, a late ribeye/romaine/sweet potato dinner, and a before-bed stovetop popcorn snack" },
  { date: "2026-09-02", value: 2750, note: "partial — Los Tacos No. 1 lunch (2 adobada + 1 carne asada), eggs-over-hard-and-sausage-patty breakfast (later than usual, ~2:35 PM), a SunChips Garden Salsa snack, an afternoon gummy bears/fruit crisps/Chobani yogurt snack, and an after-gym Gai Roasted Chicken Bowl dinner; day likely complete but not explicitly confirmed" },
  { date: "2026-09-03", value: 2420, note: "final — grab-and-go PB&J sandwich + Chobani strawberry yogurt for breakfast (usual office cafe breakfast unavailable, kitchen closed), a tuna salad + 2 hard boiled eggs lunch, a rice protein/PB/banana shake, a reduced-sodium popcorn snack, and a grilled pork chop/sweet potato/corn/broccoli/salad dinner; ~20 over the 2,400 target" },
  { date: "2026-09-04", value: 2612, note: "final — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani blueberry yogurt, a tuna salad + 2 hard boiled eggs lunch, a Sun Chips Garden Salsa snack, 2 pouches of Black Forest Organic Gummy Bears, and an Oh Taisho's yakitori dinner with a Sapporo beer, logged retroactively 2026-09-18 — fills what had been a known dinner gap for this day." },
  { date: "2026-09-08", value: 1588, note: "final — usual eggs-over-hard-and-sausage-patty breakfast, a small popcorn snack, lunch (shrimp, hard boiled eggs, Chobani yogurt), and dinner (panko-crusted self-caught fluke with a spring mix salad). Sep 5-7 (holiday weekend) not logged, by request." },
  { date: "2026-09-09", value: 3179, note: "final — no breakfast; a Dainobu (56th St) chicken karaage over rice with spicy mayo, a Sesame Dango (5 pieces), and a Chobani blueberry yogurt for lunch; a small popcorn snack (3 cups); a Trader Joe's trail mix snack; a rice protein/PB/almond milk shake (no banana); and a steak/avocado/broccoli/sweet potato/naan dinner. A big day, driven mainly by the shake and dinner." },
  { date: "2026-09-10", value: 2200, note: "final — usual eggs-over-hard-and-sausage-patty breakfast, a rice protein/PB/banana shake, and 2 Mamoun's Falafel shawarma sandwiches for dinner." },
  { date: "2026-09-11", value: 2800, note: "final — usual eggs-over-hard-and-sausage-patty breakfast, a Chobani strawberry yogurt, a Sun Chips Garden Salsa bag, a lunch of chicken salad, jerk shrimp, and a second Chobani strawberry yogurt, an afternoon PB/banana/rice protein shake (with creatine), and a ribeye steak/avocado/broccoli/sweet potato dinner logged retroactively." },
  { date: "2026-09-12", value: 1460, note: "partial — a single grilled jerk chicken leg/thigh (grocery hot bar) after the morning Pilates class, and an after-gym double-chicken Gai Chicken & Rice bowl (Fulton St) so far." },
  { date: "2026-09-13", value: 1940, note: "partial — 2 deli hero sandwiches (Boar's Head lower-sodium ham, honey turkey, salami, no mayo, no photo) during the fishing trip, plus the self-caught panko fluke & salad dinner; beer and chips from the fishing day still not detailed or logged." },
  { date: "2026-09-14", value: 2095, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt, a Chick-fil-A 4-count Chicken Strips meal with a Chobani blueberry yogurt for lunch, and an afternoon PB/banana/rice protein shake (with creatine) so far." },
  { date: "2026-09-15", value: 2070, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt, a BBQ shrimp/2 hard boiled eggs/Chobani blueberry yogurt/Sun Chips/gummy bears lunch, a Smash Foods Jam-Packed Bites snack, and half a Whole Foods rotisserie chicken for dinner, logged retroactively 2026-09-18. Day likely complete but not explicitly confirmed." },
  { date: "2026-09-16", value: 2205, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips bag, a company BBQ lunch (brisket, pulled pork, green beans, cornbread), and a Whole Foods rotisserie chicken leg quarter with a side salad for dinner, all logged retroactively 2026-09-18. Day likely complete but not explicitly confirmed." },
  { date: "2026-09-17", value: 2049, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips bag, a shrimp/2 hard boiled eggs/Chobani raspberry yogurt/Lemon Raspberry Cheesecake (60% eaten) lunch, and a Gai Chicken & Rice dinner, all logged retroactively 2026-09-18. Anything else from the day (snacks) not logged." },
  { date: "2026-09-19", value: 2007, note: "final — no breakfast (confirmed skipped), a Whole Foods hot bar Roasted Pork with Grilled Pineapple & Lime (0.64lb, scale-weighed) plus an Apple Pie Cookie for lunch, and 4 slices of a family-dinner sausage/pepperoni/ham pizza (no cheese — ate from the cheese-free half of the pie), logged retroactively 2026-09-20. High sodium day (~4,200mg combined) — see meals for detail." },
  { date: "2026-09-20", value: 1803, note: "partial — a Whole Foods hot bar Oven Roasted Turkey (~4oz) with 2 hard boiled eggs for lunch, ~1 cup ground beef with onions, half a baked sweet potato, and half an avocado for dinner (no photo, described only), and a standard rice protein/PB/banana shake in the evening, same-day entries. Breakfast not confirmed either way — day may be complete if he skipped it like Sept 19, but not stated." },
  { date: "2026-09-21", value: 1636, note: "final — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani raspberry yogurt, a Tandori Shrimp (0.34lb, scale-weighed)/2 hard boiled eggs/Sun Chips lunch, a pork chop with spring mix salad/avocado/red wine vinegar dressing for dinner, and a Trader Joe's PB granola bar. Bobby confirmed these are the final totals — the planned protein shake never happened, so the day landed at 132g protein, 48g short of the 180g target." },
  { date: "2026-10-03", value: 2185, note: "final — a 2-egg spring mix omelette with 4 strips thin bacon for brunch, 2 onigiri (tuna mayo + karaage, estimated) for lunch, a PayDay Peanut Caramel Bar snack, and a Chipotle carnitas burrito (brown rice, pinto beans, two salsas, sour cream, fajita veggies, romaine) for dinner. Bobby confirmed he's done with meals for the day. First meals logged since Sep 21, a 12-day gap in food logging. Landed at 96g protein, 84g short of the 180g target, with ~4,190mg sodium (about 1.8x the 2,300mg ceiling, driven mostly by the burrito)." },
  { date: "2026-10-04", value: 2185, note: "partial — an after-gym Gai Chicken & Rice double-chicken bowl, a PayDay Peanut Caramel Bar, and a rice protein/whole peanut shake (no banana or peanut butter) so far; no earlier meals logged yet today." },
  { date: "2026-10-05", value: 1911, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, a Community Snacks Sour Cream & Onion chips bag at ~11 AM, a 0.47 lb tuna salad with 2 hard boiled eggs and a Chobani blueberry yogurt for lunch, and a Boar's Head oven roasted turkey spinach wrap for dinner (described only, rough estimate). Not explicitly confirmed as the final meal of the day." },
  { date: "2026-10-06", value: 1776, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, a 0.34 lb tuna salad with 2 hard boiled eggs and a Chobani raspberry yogurt for lunch, and 0.60 lb of Whole Foods grilled jerk chicken (boneless thighs) for dinner. Not explicitly confirmed as the final meals of the day." },
  { date: "2026-10-07", value: 2824, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani raspberry yogurt and a Sun Chips Garden Salsa bag, a Community Snacks Sour Cream & Onion chips bag midday, a 0.45 lb tuna salad with 2 hard boiled eggs, a Chobani raspberry yogurt and a Nature's Bakery Blueberry Fig Bar for lunch, and 1.5 ribeye steaks for dinner. Not explicitly confirmed as the final meals of the day." },
  { date: "2026-10-13", value: 600, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag. Later meals (including any pie slices) not yet logged." },
  { date: "2026-10-14", value: 2427, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, a Community Snacks Sour Cream & Onion chips bag at ~11 AM, a 0.37 lb tuna salad with 2 hard boiled eggs and a Chobani raspberry yogurt for lunch, and 1 whole no-salt ribeye with a small side salad for dinner. Any pie slices after dinner not yet logged." },
  { date: "2026-10-15", value: 3081, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, lunch of an unlabeled Cuban sandwich with no cheese (rough visual estimate), a pickle spear, a Chobani strawberry yogurt, a Sun Chips Garden Salsa bag and a Nature's Bakery Blueberry Fig Bar, an afternoon rice protein/2 tbsp PB/almond milk shake, and a post-workout 0.52 lb Whole Foods hot bar chicken thighs plus a Whole Foods pumpkin pie slice. Breakfast not logged (may have been skipped, not confirmed); day not confirmed complete." },
  { date: "2026-10-16", value: 2075, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, plus a lunch of an unlabeled Cuban sandwich with no cheese (rough visual estimate), a pickle spear, a Chobani strawberry yogurt and a Community Snacks Sour Cream & Onion chips bag. Dinner was a plain no-cheese smash burger with pickles (rough visual estimate). Not explicitly confirmed as the final meal of the day." },
  { date: "2026-10-17", value: 1317, note: "partial — post-Pilates 0.55 lb Whole Foods grilled jerk chicken (boneless thighs) and an after-weight-training 0.69 lb Whole Foods chimichurri roasted chicken legs (boneless thighs); breakfast and other meals not yet logged." },
  { date: "2026-10-19", value: 1325, note: "partial — usual breakfast plus a 0.38 lb tuna salad, 2 hard boiled eggs, Chobani strawberry yogurt and Sun Chips Garden Salsa for lunch; dinner and any other meals not logged yet." },
  { date: "2026-10-23", value: 460, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with Chobani strawberry yogurt only (no chips); no other Oct 23 meals logged yet." },
  { date: "2026-11-14", value: 1800, note: "partial — from Food Inbox photos: grilled chicken, rice/beans/ribs and a pumpkin pie slice (all estimates); other meals not logged." },
  { date: "2026-11-16", value: 539, note: "partial — only the steak and broccoli dinner (weighed) was photographed; other meals not logged." },
  { date: "2026-11-17", value: 1660, note: "partial — breakfast, a gummy bear snack (rough estimate), a tuna salad lunch, and a salad and bran cereal dinner (estimates); any other food not logged." },
  { date: "2026-11-18", value: 1551, note: "partial — usual breakfast, a pastrami sandwich lunch (estimate) and a steak and salad dinner (weighed steak); no other meals logged." },
  { date: "2026-11-19", value: 600, note: "partial — breakfast was just yogurt and Sun Chips (confirmed), lunch was chips and a fig bar; dinner and any other food not logged." },
  { date: "2026-11-20", value: 740, note: "partial — usual breakfast plus a second bag of Sun Chips (confirmed); no other meals logged." },
  { date: "2026-11-21", value: 603, note: "partial — only the Whole Foods hot bar jerk chicken was photographed; other meals not logged." },
  { date: "2026-11-23", value: 1831, note: "partial — breakfast without chips, a pastrami sandwich and chips lunch (estimate) and a 262 g steak dinner; no sides or other food logged." },
  { date: "2026-11-24", value: 600, note: "partial — usual breakfast only; other meals not logged." },
  { date: "2026-11-25", value: 1380, note: "partial — usual breakfast and a takeout chicken and rice dinner (estimate); lunch and other food not logged." }
];

const sleepData = [
  { date: "2026-07-24", hours: 5.58, score: 88, readiness: 80 },
  { date: "2026-07-25", hours: 6.67, score: 85, readiness: 80 },
  { date: "2026-07-26", hours: 6.52, score: 84, bedtime: "02:03", wake: "09:41", deep: 125, rem: 59, light: 207, awake: 66, oxygenVariation: "Low", note: "late night gaming (RDR2) — bedtime issue not sleep quality issue" },
  { date: "2026-07-27", hours: 6.2, score: 89, bedtime: "23:58", wake: "06:45", deep: 81, rem: 67, light: 224, awake: 35, note: "bedtime improvement from 2:03 AM Sat → 11:58 PM Sun; awake time (35 min) from partner coming to bed later" },
  { date: "2026-07-28", hours: 6.67, score: 86, bedtime: "23:04", wake: "06:47", deep: 106, rem: 67, light: 227, awake: 63 },
  { date: "2026-07-29", hours: 5.72, score: 76 },
  { date: "2026-07-30", hours: 7.1, score: 92, bedtime: "23:07", wake: "06:44", deep: 98, rem: 85, light: 242, awake: 31 },
  { date: "2026-07-31", hours: 7.37, score: 87, bedtime: "22:58", wake: "07:12", deep: 107, rem: 73, light: 261, awake: 52 },
  { date: "2026-08-01", hours: 5.7, score: 82, readiness: 68, bedtime: "00:44", wake: "07:05", deep: 97, rem: 65, light: 179, awake: 39 },
  { date: "2026-08-02", hours: 5.4, score: 81, readiness: 67, note: "summary only, no stage breakdown available" },
  { date: "2026-08-03", hours: 6.58, score: 88, bedtime: "23:31", wake: "06:44", deep: 88, rem: 80, light: 227, awake: 38 },
  { date: "2026-08-04", hours: 7.35, score: 93, readiness: 67, bedtime: "22:45", wake: "06:42", deep: 99, rem: 84, light: 257, awake: 36, oxygenVariation: "Low" },
  { date: "2026-08-05", hours: 6.93, score: 86, bedtime: "23:43", wake: "07:10", deep: 77, rem: 81, light: 258, awake: 31, oxygenVariation: "Low", note: "bedtime ~1hr later than usual — got home later than a normal rest day (gym night), pushed the whole night back; deep sleep down to 77min from 99min the night before, likely just the delayed first sleep cycle" },
  { date: "2026-08-06", hours: 5.42, score: 79, bedtime: "00:52", wake: "07:07", deep: 103, rem: 50, light: 171, awake: 50, oxygenVariation: "Low", note: "backfilled — this is the night before the Yoasobi concert (concert itself was Aug 6 evening, that night's sleep is logged under Aug 7). Lowest score of the week (Fair vs the recent string of Good), driven by short total sleep and high awake time (50min), not poor deep sleep (103min was actually solid)" },
  { date: "2026-08-07", hours: 6.47, score: 89, readiness: 69, bedtime: "00:07", wake: "07:02", deep: 101, rem: 85, light: 202, awake: 27, oxygenVariation: "Low", note: "night after the Yoasobi concert (late night out, one beer) — still landed a Good score with the most deep sleep in the past week (101min)" },
  { date: "2026-08-08", hours: 5.95, score: 76, readiness: 37, note: "Fair score, Moderate readiness (37) — lowest readiness of the week. No bedtime/wake or stage breakdown available from this screenshot." },
  { date: "2026-08-09", hours: 6.8, score: 85, readiness: 78, note: "Good score, High readiness (78) — rebounded well off Aug 8's low. No bedtime/wake or stage breakdown available from this screenshot." },
  { date: "2026-08-10", hours: 6.78, score: 87, readiness: 59, bedtime: "23:27", wake: "06:52", deep: 109, rem: 80, light: 218, awake: 37, oxygenVariation: "Low", note: "Good score, second night in a row of solid recovery." },
  { date: "2026-08-11", hours: 5.18, score: 72, readiness: 90, bedtime: "23:59", wake: "06:41", deep: 94, rem: 42, light: 175, awake: 90, oxygenVariation: "Low", note: "Fair sleep score — shortest sleep of the week (5h11m) with the most awake time (1h30m), a step down from the last two nights' Good scores. Despite that, Daily Readiness came in at 90 (High) — RHR 61bpm ran below personal range and HRV 57ms ran above personal range, both good-direction outliers that pulled the readiness score up regardless of the rough sleep." },
  { date: "2026-08-12", hours: 6.4, score: 88, readiness: 99, bedtime: "00:03", wake: "07:01", deep: 117, rem: 73, light: 193, awake: 34, oxygenVariation: "Low", note: "Good score, bounced back from Aug 11's Fair night — most deep sleep of the week (1h57m). Daily Readiness came in at 99 (High), the week's best — RHR 59bpm ran below personal range and HRV 61ms ran above personal range, same good-direction pattern as Aug 11." },
  { date: "2026-08-13", hours: 6.72, score: 83, readiness: 60, note: "Good score, down a bit from Aug 12's 88 but still solid. Readiness dropped to 60 (Moderate) from Aug 12's week-best 99 — all 5 health metrics (RHR, HRV, breathing rate, SpO2, skin temp) came back in personal range this time, no outliers pulling the score either direction. No bedtime/wake or stage breakdown available from this screenshot." },
  { date: "2026-08-14", hours: 4.38, score: 76, readiness: 58, note: "Shortest sleep logged all week by a wide margin (4h23m vs. 5h11m the next-shortest) — Fair score, explained by an unusually early wake-up for the flight down to Cape Coral, not a sign of poor sleep quality otherwise. Readiness still landed Moderate (58) rather than dropping further, and all 5 health metrics stayed in personal range despite the short night. No bedtime/wake or stage breakdown available from this screenshot." },
  { date: "2026-08-15", hours: 7.43, score: 92, readiness: 58, note: "Best sleep score of the stretch (7h26m, score 92), first full night in Cape Coral — but readiness still only came in Moderate (58), same as the short-sleep night before it. All 5 health metrics stayed in personal range, so there's no single flagged outlier explaining the gap between a great sleep score and a middling readiness score. No bedtime/wake or stage breakdown available from this screenshot." },
  { date: "2026-08-16", hours: 6.83, score: 86, readiness: 67, note: "Good score and High readiness, bounced back further from the readiness dip earlier in the week. All 5 health metrics in personal range. This was also a high-activity day — 158 zone min and a cardio load of 121 (both well above the rest of the week), driven by 34 strenuous minutes mowing the lawn that evening (Fitbit auto-detected it as an 'Outdoor Bike Ride,' but Bobby confirmed it was yard work). No bedtime/wake or stage breakdown available from this screenshot." },
  { date: "2026-08-17", hours: 6.02, score: 87, readiness: 45, note: "Good sleep score (6h01m, score 87) but Readiness dropped to 45 (Moderate), lowest of the week — all 5 health metrics still in personal range (RHR 65 bpm resting, range 56-143), so no single flagged outlier explains the dip; likely reflects the much lower activity day (6,092 steps, 3 mi, 45 zone min — a fraction of the prior few days) plus the cheat-day Outback dinner. No bedtime/wake or stage breakdown available from this screenshot." },
  { date: "2026-08-18", hours: 7.45, score: 91, readiness: 43, note: "Best sleep score of the recent stretch (7h27m, score 91) but Readiness dropped further to 43 (Moderate), even lower than Aug 17's 45. All 5 health metrics still in personal range (RHR 67 bpm resting, range 56-135), so nothing's individually flagged — most likely explanation is residual training stress from that day's 55-min Home B strength session (Cardio Load 57, the week's highest), which can suppress next-day readiness even after a great night's sleep. Another instance of the sleep-score-vs-readiness gap seen earlier this week. No bedtime/wake or stage breakdown available from this screenshot." },
  { date: "2026-08-19", hours: 7.32, score: 90, readiness: 52, note: "Excellent sleep score (7h19m, score 90; 12:49 AM-9:09 AM — Awake 1h, REM 1h37m, Light 3h38m, Deep 2h4m), but Readiness only 52 (Moderate) — the same sleep-score-vs-readiness gap seen all week. All 5 health metrics in personal range (RHR 68 bpm resting, range 54-108). Cardio Load dropped to just 1 (a genuine rest day, no workout), so this dip isn't training-driven like Aug 18's — more likely a lingering pattern from the string of late/inconsistent nights this week rather than any single flagged cause." },
  { date: "2026-08-20", hours: 7.08, note: "Backfilled 2026-08-24 — sleep duration only (7h05m), no sleep score shown. Daily Readiness read 'No score' this day rather than a number. 4 of 5 health metrics in personal range (SpO2, RHR, HRV, skin temp variation); breathing rate had some data unavailable. RHR 68 bpm resting, range 49-115. Cardio Load 3, 2 of 5 exercise days last week — bacon-burger dinner day at Dad's. Fitbit's Cardio Load reads low here, but Bobby did do a Home C dumbbell session this day (11:25 AM-12:20 PM, logged via the guide app and confirmed 2026-08-26) — Fitbit just missed auto-detecting it. See gymWorkoutsData for the real session." },
  { date: "2026-08-21", hours: 8.17, note: "Backfilled 2026-08-24 — sleep duration only (8h10m), no sleep score shown. Daily Readiness read 'No score' again. 3 of 5 health metrics in personal range (SpO2, RHR, skin temp variation); breathing rate and HRV had some data unavailable. RHR 68 bpm resting, range 52-124. Cardio Load jumped to 20 (vs 3 the day before), still 2 of 5 exercise days last week." },
  { date: "2026-08-22", hours: 5.88, note: "Backfilled 2026-08-24 — sleep duration only (5h53m, shortest of this backfilled stretch), no sleep score shown. Daily Readiness read 'No score' again. 3 of 5 health metrics in personal range (SpO2, RHR, skin temp variation); breathing rate and HRV had some data unavailable. RHR 69 bpm resting, range 47-114. Cardio Load jumped further to 47, still 2 of 5 exercise days last week — highest-activity day of the stretch (12,810 steps, 6.36mi)." },
  { date: "2026-08-23", hours: 6.03, note: "Backfilled 2026-08-24 — sleep duration only (6h02m), no sleep score shown. Daily Readiness read 'No score' again. 3 of 5 health metrics in personal range (SpO2, RHR, skin temp variation); breathing rate and HRV had some data unavailable. RHR 68 bpm resting, range 56-114. Cardio Load 7. New Fitbit week (resets Sunday) — 1 of 5 exercise days so far, from a 24-min tracked walk. Flew home to NYC this day." },
  { date: "2026-08-24", hours: 7.18, bedtime: "23:30", wake: "07:02", awake: 3, note: "First full night back in NYC. 7h11m asleep (11:30 PM-7:02 AM), 3 min awake, 18 min restless — no sleep score or readiness shown in this view." },
  { date: "2026-08-25", hours: 7.08, score: 93, readiness: 97, bedtime: "22:59", wake: "06:42", awake: 37, note: "Excellent sleep score (93). 7h05m asleep (10:59 PM-6:42 AM) — Awake 37 min, REM 1h35m, Light 3h53m, Deep 1h37m. Best sleep score logged in weeks. Daily Readiness 97 (High), the week's best — all 5 health metrics (RHR, HRV, breathing rate, SpO2, skin temp) in personal range; resting HR 64 bpm, HR range 47-127 bpm for the day." },
  { date: "2026-08-26", hours: 5.87, score: 85, readiness: 69, bedtime: "00:41", wake: "07:07", deep: 92, rem: 66, light: 193, awake: 34, oxygenVariation: "Low", note: "Good sleep score (85), but a late bedtime (12:41 AM) cut duration to just 5h52m — Awake 34 min, REM 1h06m, Light 3h13m, Deep 1h32m. Shortest sleep since the Aug 22 backfilled night. Daily Readiness 69 (High) — all 5 health metrics (RHR, HRV, breathing rate, SpO2, skin temp) in personal range; resting HR 62 bpm, HR range 49-163 bpm for the day." },
  { date: "2026-08-27", hours: 6.67, score: 84, readiness: 59, bedtime: "23:54", wake: "07:20", deep: 98, rem: 84, light: 217, awake: 46, note: "Good sleep score (84), close to Aug 26's 85. 6h40m asleep (11:54 PM-7:20 AM) — Awake 46 min (highest of the week), REM 1h24m, Light 3h37m, Deep 1h38m (best deep-sleep total logged this stretch). Daily Readiness 59 (Moderate) — all 5 health metrics (RHR, HRV, breathing rate, SpO2, skin temp) in personal range; resting HR 61 bpm, HR range 49-115 bpm for the day." },
  { date: "2026-08-28", hours: 5.67, score: 81, readiness: 80, bedtime: "00:23", wake: "07:03", deep: 88, rem: 60, light: 191, awake: 59, note: "Good score (81), but bedtime crept later again (12:23 AM) — 4th night in a row past midnight or close to it (Aug 25 10:59 PM, Aug 26 12:41 AM, Aug 27 11:54 PM, tonight 12:23 AM), cutting duration to 5h40m. Awake time (59 min) also the highest of the stretch. Bobby flagged this himself — bedtime is still the sticking point, not sleep quality once he's actually down. Daily Readiness came in at 80 (High) despite the shorter night — all 5 health metrics (BR, SpO2, RHR, HRV, skin temp variation) in personal range; resting HR 60 bpm, HR range 48-141 bpm for the day." },
  { date: "2026-08-29", hours: 6.22, score: 85, bedtime: "01:59", wake: "09:10", deep: 80, rem: 62, light: 231, awake: 57, note: "Best sleep score of the stretch (85, 'Good'), but bedtime kept sliding — 5th night in a row later than the one before (Aug 25 10:59 PM, Aug 26 12:41 AM, Aug 27 11:54 PM, Aug 28 12:23 AM, tonight 1:59 AM). The later bedtime pushed wake time out too (9:10 AM, latest of the stretch), which is why duration (6h13m) still landed higher than Aug 27/28 despite the later start — sleeping in covered for it. Readiness/health-metrics screen not sent for this one." },
  { date: "2026-08-30", hours: 9.32, score: 93, readiness: 69, note: "Best sleep score of the stretch (93) and by far the longest duration (9h19m) — a real rebound after several nights of late bedtimes. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-08-31", hours: 8.3, score: 89, readiness: 56, note: "8h18m, Good score (89), but Daily Readiness dropped to 56 (Moderate) despite the solid sleep — Cardio Load 95 from the Full-Body B gym session likely the driver. Resting HR 63 bpm, HR range 53-140 bpm for the day. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-01", hours: 5.67, score: 89, readiness: 56, note: "5h40m, Good score (89), but Daily Readiness only 56 (Moderate) — Cardio Load 7, 3 of 5 exercise days this week. All 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 63 bpm, HR range 54-123 bpm for the day. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-02", hours: 6.23, score: 87, readiness: 67, note: "6h14m, Great score (87), Daily Readiness 67 (High) — Cardio Load 63, 5 of 5 exercise days this week (full-week streak, new Fitbit week started Aug 30). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 62 bpm, HR range 50-135 bpm for the day. Screenshot only showed duration/score, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-03", hours: 6.67, score: 88, readiness: 67, bedtime: "23:44", wake: "06:59", deep: 110, rem: 77, light: 212, awake: 35, note: "6h40m, Good score (88), Daily Readiness 67 (High). 11:44 PM-6:59 AM — Awake 35 min, REM 1h17m, Light 3h32m, Deep 1h50m." },
  { date: "2026-09-04", hours: 6.95, score: 88, readiness: 68, note: "6h57m, Good score (88), Daily Readiness 68 (High). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-05", hours: 8.82, score: 89, readiness: 56, note: "8h49m, Great score (89), best duration of the recent stretch, but Daily Readiness only 56 (Moderate) despite the long sleep. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-06", hours: 6.38, score: 90, readiness: 98, note: "6h23m, Great score (90), and Daily Readiness spiked to 98 (High) — the week's best despite a shorter night than Sep 5's 8h49m. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-07", hours: 3.72, score: 83, readiness: 99, note: "Only 3h43m asleep, by far the shortest of the recent stretch — still a Good sleep score (83) and Daily Readiness actually hit 99 (High), the week's best, likely because HRV read 65ms (above personal range, a good-direction outlier) even with the short duration. Only 1 of 5 health metrics in personal range this time — HRV was the flagged one (above range); BR, SpO2, RHR, and skin temp variation were all in range. Screenshot only showed duration/score/readiness, no bedtime, wake time, or sleep-stage breakdown this time." },
  { date: "2026-09-08", hours: 7.87, score: 93, readiness: 70, note: "7h52m, Great score (93), Daily Readiness 70 (High) — a solid rebound after Sep 7's short 3h43m night. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-09", hours: 6.03, score: 89, readiness: 69, note: "6h02m, Great score (89), Daily Readiness 69 (High). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-10", hours: 6.1, score: 87, readiness: 68, note: "6h06m, Great score (87), Daily Readiness 68 (High) — backfilled from a Sep 11 screenshot labeled 'Yesterday'. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-11", hours: 7.3, score: 90, readiness: 57, bedtime: "23:16", wake: "07:07", deep: 122, rem: 85, light: 230, awake: 32, note: "7h18m (11:16 PM-7:07 AM), Excellent score (90) — best score of the recent stretch. Full sleep-stage breakdown shown this time (2h02m deep, 1h25m REM, 3h50m light, 32 min awake). Daily Readiness 57 (Moderate) backfilled from a Sep 12 screenshot labeled 'Yesterday' — a notably lower readiness than the sleep score alone would suggest." },
  { date: "2026-09-12", hours: 7.75, score: 91, readiness: 67, note: "7h45m, Excellent score (91), Daily Readiness 67 (High) — same-day entry from a Sep 12 screenshot. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-13", hours: 6.77, score: 86, readiness: 67, note: "6h46m, Good score (86), Daily Readiness 67 (High) — backfilled from a Sep 15 screenshot. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-14", hours: 6.32, score: 86, readiness: 55, note: "6h19m, Good score (86), Daily Readiness only 55 (Moderate) despite the same 86 sleep score as Sep 13 — backfilled from a Sep 15 screenshot labeled 'Yesterday'. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-15", hours: 6.27, score: 85, readiness: 66, note: "6h16m, Good score (85), Daily Readiness 66 (High) — backfilled from a Sep 17 screenshot. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-16", hours: 5.98, score: 83, readiness: 66, note: "5h59m, Good score (83), Daily Readiness 66 (High) — backfilled from a Sep 17 screenshot labeled 'Yesterday'. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-17", hours: 5.83, score: 81, readiness: 53, note: "5h50m, Good score (81), Daily Readiness only 53 (Moderate) — lower than the recent stretch of 66s. Backfilled from a Sep 20 screenshot viewing the Sep 17 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-18", hours: 6.82, score: 83, readiness: 52, note: "6h49m, Good score (83), Daily Readiness 52 (Moderate) — second day in a row in the low 50s (Sep 17 was 53), down from the mid-60s stretch before that despite sleep scores staying solid (81, 83) both days. Backfilled from a Sep 20 screenshot viewing the Sep 18 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation this time." },
  { date: "2026-09-19", hours: 5.18, score: 83, readiness: 53, note: "5h11m, Good score (83), Daily Readiness 53 (Moderate) — third day running in the low-to-mid 50s (Sep 17: 53, Sep 18: 52), despite sleep scores staying solid (81, 83, 83) all three days. Shortest duration of the recent stretch. Backfilled from a Sep 20 screenshot labeled 'Yesterday'. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-20", hours: 9.52, score: 87, readiness: 42, note: "9h31m, Excellent score (87) — longest and best-scored sleep of the recent stretch by a wide margin. Daily Readiness only 42 (Moderate) despite the great sleep, lower than the whole Sep 17-19 stretch (52-53) — likely pulled down by the Full-Body B gym session's Cardio Load (59) rather than sleep quality. Backfilled from a Sep 21 screenshot labeled 'Yesterday'. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-21", hours: 5.42, score: 76, readiness: 53, note: "5h25m, Fair score (76) — shortest and lowest-scored sleep since the Sep 19 stretch. Daily Readiness 53 (Moderate), back up from Sep 20's 42 despite the shorter sleep, likely reflecting the quiet, low-Cardio-Load day (3) after Sunday's gym session. Backfilled from a Sep 22 screenshot labeled 'Yesterday'. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-23", hours: 5.62, score: 82, readiness: 67, note: "5h37m, Good score (82), Daily Readiness 67 (High). Cardio Load 0 (no target), quietest day of the recent stretch. Backfilled from Oct 3 screenshots viewing the Sep 23 date page directly. Screenshots only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-22", hours: 7.55, score: 88, readiness: 76, note: "7h33m, Good score (88), Daily Readiness 76 (High) — best sleep and readiness of the Sep 22-28 stretch. Cardio Load 16 (no target). Backfilled from an Oct 3 screenshot viewing the Sep 22 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-24", hours: 5.9, score: 71, readiness: 35, note: "5h54m, Fair score (71), Daily Readiness 35 (Moderate). Cardio Load 44 (no target) — Dallas trip day, no gym session logged but high zone min/cardio load from travel and walking. Backfilled from an Oct 3 screenshot viewing the Sep 24 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-25", hours: 6.15, score: 86, readiness: 31, note: "6h9m, Good score (86), Daily Readiness 31 (Moderate). Cardio Load 38 (no target) — Dallas trip day with the Full-Body B gym session (see gymWorkoutsData). Backfilled from an Oct 3 screenshot viewing the Sep 25 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-26", hours: 6.63, score: 78, readiness: 15, note: "6h38m, Good score (78), Daily Readiness 15 (Low) — well below the recent stretch, despite a longer-than-usual sleep. Cardio Load 18 (no target); resting HR 67 bpm flagged above personal range this day, which likely explains the low readiness score. Backfilled from an Oct 3 screenshot viewing the Sep 26 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-27", hours: 5.07, score: 81, readiness: 51, note: "5h4m, Good score (81), Daily Readiness 51 (Moderate), Cardio Load 6 (no target). Backfilled from an Oct 3 screenshot viewing the Sep 27 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-28", hours: 5.45, score: 85, readiness: 65, note: "5h27m, Good score (85), Daily Readiness 65 (High) despite the short night, up from Sep 27's 51. Cardio Load 9 (no target). Backfilled from an Oct 3 screenshot viewing the Sep 28 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-29", hours: 6.5, score: 88, readiness: 56, note: "6h30m, Great score (88), Daily Readiness 56 (Moderate) — down from Sep 28's 65 despite the longer, better-scored sleep. Cardio Load 20 (no target) — a Pilates class this evening (6:34 PM, 53 min, 195 cal per Fitbit — see events) is the likely driver. Backfilled from an Oct 3 screenshot viewing the Sep 29 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-09-30", hours: 7.08, score: 90, readiness: 55, note: "7h5m, Excellent score (90), Daily Readiness 55 (Moderate). Cardio Load 13 (no target). Backfilled from an Oct 3 screenshot viewing the Sep 30 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-01", hours: 6.23, score: 87, readiness: 87, note: "6h14m, Great score (87), Daily Readiness 87 (High) — jumped from Sep 30's 55 despite shorter sleep, best readiness of the recent stretch by a wide margin. Cardio Load 27 (no target). Backfilled from an Oct 3 screenshot viewing the Oct 1 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-02", hours: 5.98, score: 82, readiness: 56, note: "5h59m, Great score (82), Daily Readiness 56 (Moderate) — down sharply from Oct 1's 87, likely the Full-Body C gym session's Cardio Load (33 vs. Oct 1's 27). Backfilled from an Oct 3 screenshot labeled 'Yesterday'. Fitbit's weekly exercise-day tracker showed 5 of 5 for the week of Sun Sep 27-Sat Oct 3 (checks on Sun/Mon/Tue/Thu/Fri, blank Wed) — Sep 27-30 aren't backfilled yet, so this is a preview of a busy week, not confirmation of what happened those days. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-03", hours: 7.48, score: 80, readiness: 55, note: "7h29m, Good score (80), Daily Readiness 55 (Moderate). Cardio Load 10 (no target). Backfilled from an Oct 4 screenshot labeled 'Yesterday'. Longest night since Sep 22's 7h33m, after several short ones (5h59m on Oct 2). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-04", hours: 8.37, score: 90, readiness: 66, note: "8h22m, Excellent score (90), Daily Readiness 66 (High). Cardio Load 78 (no target). Backfilled from an Oct 7 screenshot viewing the Oct 4 date page directly. Longest night of the recent stretch (Oct 3 was 7h29m). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-05", hours: 6.03, score: 89, readiness: 66, note: "6h2m, Good score (89), Daily Readiness 66 (High). Cardio Load 4 (no target). Backfilled from an Oct 7 screenshot viewing the Oct 5 date page directly. Down from Oct 4's 8h22m. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-06", hours: 6.52, score: 85, readiness: 78, note: "6h31m, Good score (85), Daily Readiness 78 (High). Cardio Load 2 (no target). Backfilled from an Oct 7 screenshot labeled 'Yesterday'. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-07", hours: 6.5, score: 85, readiness: 79, note: "6h30m, Good score (85), Daily Readiness 79 (High). Cardio Load 9 (no target). Backfilled from an Oct 13 screenshot viewing the Oct 7 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-08", hours: 6.07, score: 82, readiness: 68, note: "6h4m, Good score (82), Daily Readiness 68 (High). Cardio Load 3 (no target). Backfilled from an Oct 13 screenshot viewing the Oct 8 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-09", hours: 4.28, score: 69, readiness: 45, note: "4h17m, Fair score (69), Daily Readiness 45 (Moderate). Cardio Load 26 (no target). Backfilled from an Oct 13 screenshot viewing the Oct 9 date page directly. Shortest night since Sep 7 (3h43m) and the lowest readiness score since Sep 26 (Oct 8 was 6h4m). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-10", hours: 6.57, score: 70, readiness: 13, note: "6h34m, Fair score (70), Daily Readiness 13 (Low). Cardio Load 29 (no target). Backfilled from an Oct 13 screenshot viewing the Oct 10 date page directly. HRV 18 ms, Below personal range. The lowest readiness score in the log (Sep 26 was 15), following Oct 9's 4h17m night (readiness 45). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-11", hours: 7.33, score: 84, readiness: 76, note: "7h20m, Good score (84), Daily Readiness 76 (High). Cardio Load 47 (no target). Backfilled from an Oct 13 screenshot viewing the Oct 11 date page directly. A strong rebound after Oct 9's 4h17m and Oct 10's readiness of 13, and the longest night since Oct 4 (8h22m). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-12", hours: 6.82, score: 80, readiness: 67, note: "6h49m, Good score (80), Daily Readiness 67 (High). Cardio Load 4 (no target). Backfilled from an Oct 13 screenshot labeled 'Yesterday'. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-13", hours: 5.67, score: 86, readiness: 89, note: "5h40m, Good score (86), Daily Readiness 89 (High). Cardio Load 13 (no target). Backfilled from an Oct 15 screenshot viewing the Oct 13 date page directly. The shortest night since Oct 9 (4h17m), but it still scored 86 and readiness was the highest in this stretch (Oct 9-12 ranged 13-76). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-14", hours: 6.62, score: 80, readiness: 68, note: "6h37m, Good score (80), Daily Readiness 68 (High). Cardio Load 4 (no target). Backfilled from an Oct 15 screenshot labeled 'Yesterday'. Readiness fell from Oct 13's 89 after a 5h40m night. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-15", hours: 6.83, score: 87, readiness: 68, note: "6h50m, Good score (87), Daily Readiness 68 (High). Cardio Load 30 (no target). Backfilled from an Oct 16 screenshot labeled 'Yesterday'. The best sleep score since Oct 5 (89); readiness is the same 68 as Oct 14. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-16", hours: 6.15, score: 84, readiness: 67, note: "6h9m, Good score (84), Daily Readiness 67 (High). Cardio Load 5 (no target). Backfilled from an Oct 19 screenshot viewing the Oct 16 date page directly. Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-17", hours: 7.75, score: 91, readiness: 67, note: "7h45m, Excellent score (91), Daily Readiness 67 (High). Cardio Load 43 (no target). Backfilled from an Oct 19 screenshot viewing the Oct 17 date page directly. The longest night since Oct 4 (8h22m) and the best sleep score since at least Sep 20 (the previous high was 90). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-18", hours: 5.98, score: 78, readiness: 55, note: "5h59m, Fair score (78), Daily Readiness 55 (Moderate). Cardio Load 3 (no target). Backfilled from an Oct 19 screenshot labeled 'Yesterday'. Down from Oct 17's 7h45m, and the lowest readiness since Oct 10 (13), the only Moderate reading since then (Oct 11-17 were 67-89, all High). Screenshot only showed duration/score/readiness, no bedtime, wake time, sleep-stage breakdown, or oxygen variation." },
  { date: "2026-10-19", hours: 6.43, score: 85, readiness: null, note: "6h26m, Good score (85), asleep 12:04-7:09 AM per the sleep timeline (No sleep schedule set). Stages: Awake 38 min, REM 1h 23m, Light 3h 28m, Deep 1h 35m. Same-day entry from an Oct 19 screenshot of the Sleep page; Daily Readiness and Cardio Load weren't in the screenshots, so readiness is null." },
  { date: "2026-11-29", hours: 6.03, score: 74, readiness: null, note: "Fair sleep score (74), read from the Google Health (Fitbit) Sleep Score list screen (week of Nov 29-Dec 5, Versa 4) on 2026-12-14. Main sleep duration 6h2m read from the Google Health Sleep list screen (Main sleep tab, week of Nov 29-Dec 5) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-11-30", hours: 7.27, score: 73, readiness: null, note: "Fair sleep score (73), read from the Google Health (Fitbit) Sleep Score list screen (week of Nov 29-Dec 5, Versa 4) on 2026-12-14. Main sleep duration 7h16m read from the Google Health Sleep list screen (Main sleep tab, week of Nov 29-Dec 5) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-01", hours: 5.55, score: 72, readiness: null, note: "Fair sleep score (72), read from the Google Health (Fitbit) Sleep Score list screen (week of Nov 29-Dec 5, Versa 4) on 2026-12-14. Main sleep duration 5h33m read from the Google Health Sleep list screen (Main sleep tab, week of Nov 29-Dec 5) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-02", hours: 6.78, score: 83, readiness: null, note: "Good sleep score (83), read from the Google Health (Fitbit) Sleep Score list screen (week of Nov 29-Dec 5, Versa 4) on 2026-12-14. Main sleep duration 6h47m read from the Google Health Sleep list screen (Main sleep tab, week of Nov 29-Dec 5) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-03", hours: 6.07, score: 76, readiness: null, note: "Fair sleep score (76), read from the Google Health (Fitbit) Sleep Score list screen (week of Nov 29-Dec 5, Versa 4) on 2026-12-14. Main sleep duration 6h4m read from the Google Health Sleep list screen (Main sleep tab, week of Nov 29-Dec 5) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-04", hours: 7.27, score: 84, readiness: null, note: "Good sleep score (84), read from the Google Health (Fitbit) Sleep Score list screen (week of Nov 29-Dec 5, Versa 4) on 2026-12-14. Main sleep duration 7h16m read from the Google Health Sleep list screen (Main sleep tab, week of Nov 29-Dec 5) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-05", hours: 6.78, score: 83, readiness: null, note: "Good sleep score (83), read from the Google Health (Fitbit) Sleep Score list screen (week of Nov 29-Dec 5, Versa 4) on 2026-12-14. Main sleep duration 6h47m read from the Google Health Sleep list screen (Main sleep tab, week of Nov 29-Dec 5) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-06", hours: 6.72, score: 84, readiness: null, note: "6h43m main sleep, read from the Google Health (Fitbit) Sleep list screen (week of Dec 6-12, Main sleep tab, Versa 4) on 2026-12-14. Sleep score 84 (Good) read from the Google Health Sleep Score list screen (week of Dec 6-12) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-07", hours: 6.8, score: 83, readiness: null, note: "6h48m main sleep, read from the Google Health (Fitbit) Sleep list screen (week of Dec 6-12, Main sleep tab, Versa 4) on 2026-12-14. Sleep score 83 (Good) read from the Google Health Sleep Score list screen (week of Dec 6-12) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-08", hours: 6.53, score: 75, readiness: null, note: "6h32m main sleep, read from the Google Health (Fitbit) Sleep list screen (week of Dec 8-14, Main sleep tab, Versa 4) on 2026-12-14. Sleep score 75 (Fair) read from the Google Health Sleep Score list screen (week of Dec 6-12) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-09", hours: 7.0, score: 85, readiness: null, note: "7h main sleep, read from the Google Health (Fitbit) Sleep list screen (week of Dec 8-14, Main sleep tab, Versa 4) on 2026-12-14. Sleep score 85 (Good) read from the Google Health Sleep Score list screen (week of Dec 6-12) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-10", hours: 7.82, score: 86, readiness: null, note: "7h49m main sleep, read from the Google Health (Fitbit) Sleep list screen (week of Dec 8-14, Main sleep tab, Versa 4) on 2026-12-14. Sleep score 86 (Good) read from the Google Health Sleep Score list screen (week of Dec 6-12) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-11", hours: 7.1, score: 81, readiness: null, note: "7h6m main sleep, read from the Google Health (Fitbit) Sleep list screen (week of Dec 8-14, Main sleep tab, Versa 4) on 2026-12-14. Sleep score 81 (Good) read from the Google Health Sleep Score list screen (week of Dec 6-12) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-12", hours: 5.35, score: 68, readiness: null, note: "5h21m main sleep, read from the Google Health (Fitbit) Sleep list screen (week of Dec 8-14, Main sleep tab, Versa 4) on 2026-12-14. Sleep score 68 (Fair) read from the Google Health Sleep Score list screen (week of Dec 6-12) on 2026-12-14. Readiness, bedtime, wake time and stage breakdown were not captured, so readiness is left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-13", hours: 6.75, score: null, readiness: null, note: "6h45m main sleep, read from the Google Health (Fitbit) Sleep list screen (week of Dec 8-14, Main sleep tab, Versa 4) on 2026-12-14. Sleep score, readiness, bedtime, wake time and stage breakdown were not captured, so those are left null rather than guessed. Oct 20 to Nov 28 sleep is not yet logged." },
  { date: "2026-12-14", hours: 4.53, score: null, readiness: null, note: "4h32m main sleep, read from the Google Health (Fitbit) Sleep list screen (week of Dec 8-14, Main sleep tab, Versa 4) on 2026-12-14. Sleep score, readiness, bedtime, wake time and stage breakdown were not captured, so those are left null rather than guessed. Logged on the morning of Dec 14 for last night's main sleep; it would change if another main sleep were added later. Oct 20 to Nov 28 sleep is not yet logged." },
];

const stepsData = [
  { date: "2026-07-24", value: 15375, distance: 7.37, calories: 3738, floors: 34, zoneMin: 78 },
  { date: "2026-07-25", value: 10737, distance: 5.19, calories: 3040, floors: 15, zoneMin: 7 },
  { date: "2026-07-26", value: 20523, distance: 10.29, calories: 4171, floors: 30, zoneMin: 305 },
  { date: "2026-07-27", value: 10765, distance: 5.14, calories: 3011, floors: 13, zoneMin: 40, note: "burned corrected 2026-08-03 from 2,825 to 3,011 per final Fitbit sync" },
  { date: "2026-07-29", value: 11875, distance: 5.7, calories: 3162, floors: 19, note: "burned corrected 2026-08-03 from 3,021 to 3,162 per final Fitbit sync" },
  { date: "2026-07-30", value: 15425, distance: 7.47, calories: 3434, floors: 20, zoneMin: 8, note: "burned corrected 2026-08-03 from 3,337 to 3,434 per final Fitbit sync" },
  { date: "2026-07-31", value: 9723, distance: 4.65, calories: 2853, floors: 12, zoneMin: 3, note: "burned corrected 2026-08-03 from 2,871 to 2,853 per final Fitbit sync" },
  { date: "2026-08-01", value: 8136, distance: 3.84, calories: 2986, floors: 17, zoneMin: 0 },
  { date: "2026-08-02", value: 5059, distance: 2.51, calories: 3346, floors: 3, zoneMin: 0 },
  { date: "2026-08-03", value: 7908, distance: 3.85, calories: 2792, floors: 11, zoneMin: 0 },
  { date: "2026-08-04", value: 16419, distance: 7.76, calories: 3585, floors: 20, zoneMin: 39, note: "corrected 2026-08-11 from 16,370/7.74mi/3,545cal/40 zone min per final Fitbit sync" },
  { date: "2026-08-05", value: 14654, distance: 7.05, calories: 3257, floors: 17, zoneMin: 12 },
  { date: "2026-08-06", value: 11760, distance: 5.7, calories: 3054, floors: 12, zoneMin: 17, note: "backfilled" },
  { date: "2026-08-07", value: 10845, distance: 5.19, calories: 3053, floors: 12, zoneMin: 56 },
  { date: "2026-08-08", value: 12830, distance: 6.15, calories: 2798, floors: 19, zoneMin: 92, note: "as of 4:55 PM — day in progress, not final" },
  { date: "2026-08-09", value: 9370, distance: 4.39, calories: 3133, floors: 10, zoneMin: 27 },
  { date: "2026-08-10", value: 11300, distance: 5.47, calories: 2996, floors: 16, zoneMin: 2 },
  { date: "2026-08-11", value: 12516, distance: 5.99, calories: 3256, floors: 15, zoneMin: 7 },
  { date: "2026-08-12", value: 10642, distance: 5.23, calories: 3488, floors: 10, zoneMin: 16 },
  { date: "2026-08-13", value: 10497, distance: 5.07, calories: 3137, floors: 12, zoneMin: 28 },
  { date: "2026-08-14", value: 9487, distance: 4.62, calories: 3223, floors: 5, zoneMin: 7 },
  { date: "2026-08-15", value: 11482, distance: 5.21, calories: 3404, floors: 0, zoneMin: 62 },
  { date: "2026-08-16", value: 12547, distance: 5.94, calories: 3825, floors: 0, zoneMin: 158 },
  { date: "2026-08-17", value: 6092, distance: 3, calories: 2962, floors: 2, zoneMin: 45 },
  { date: "2026-08-18", value: 5366, distance: 2.51, calories: 3154, floors: 0, zoneMin: 75 },
  { date: "2026-08-19", value: 5158, distance: 2.56, calories: 2779, floors: 0, zoneMin: 1 },
  { date: "2026-08-20", value: 4803, distance: 2.39, calories: 2698, floors: 0, zoneMin: 5, note: "backfilled 2026-08-24" },
  { date: "2026-08-21", value: 7012, distance: 3.43, calories: 3068, floors: 1, zoneMin: 16, note: "backfilled 2026-08-24" },
  { date: "2026-08-22", value: 12810, distance: 6.36, calories: 3818, floors: 0, zoneMin: 17, note: "backfilled 2026-08-24" },
  { date: "2026-08-23", value: 8405, distance: 4.01, calories: 2799, floors: 8, zoneMin: 4, note: "backfilled 2026-08-24 — flew home to NYC" },
  { date: "2026-08-24", value: 10361, distance: 5.04, calories: 2835, floors: 11, zoneMin: 0, note: "final EOD numbers via Fitbit app — Cardio Load 3, 4 of 5 exercise days this week (from the 36-min tracked walk, see walksData). Only 1 of 5 health metrics in personal range: blood oxygen read 93% (below personal range), RHR and skin temp variation in range, breathing rate and HRV unavailable. Heart rate 51-122 bpm, 66 bpm resting. First full day back in NYC." },
  { date: "2026-08-25", value: 9105, distance: 4.28, calories: 3069, floors: 17, zoneMin: 56, note: "final EOD numbers via Fitbit app — Cardio Load 39, 4 of 5 exercise days this week (Pilates, 6:39 PM, 369 cal, 1h05m — see events/gymWorkoutsData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation). Heart rate 47-127 bpm, 64 bpm resting." },
  { date: "2026-08-26", value: 13169, distance: 6.36, calories: 3641, floors: 15, zoneMin: 156, note: "final EOD numbers via Fitbit app, viewed 2026-08-27 — 4 of 5 exercise days this week, Cardio Load 105." },
  { date: "2026-08-27", value: 8294, distance: 4.04, calories: 2860, floors: 13, zoneMin: 1, note: "final EOD numbers via Fitbit app, viewed 2026-08-28 — 5 of 5 exercise days this week (full week streak), Cardio Load 1, Daily Readiness 59 (Moderate). Confirms the day's calorie intake (2,623 logged) was a ~237 cal deficit against this burn number." },
  { date: "2026-08-28", value: 14067, distance: 6.6, calories: 3387, floors: 12, zoneMin: 26, note: "final EOD numbers via Fitbit app, viewed 2026-08-29 — 7 of 5 exercise days this week (goal exceeded), Cardio Load 40, Daily Readiness 80 (High). Includes the Full-Body A gym session (see gymWorkoutsData) and a tracked evening walk (see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 48-141 bpm for the day." },
  { date: "2026-08-30", value: 4576, distance: 2.21, calories: 2447, floors: 11, zoneMin: 8, note: "final EOD numbers via Fitbit app, viewed 2026-08-31 (new Fitbit week, day 1) — Cardio Load 6, 2 of 5 exercise days this week, Daily Readiness 69 (High). Low-key day, no gym session or meals logged. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 48-124 bpm for the day." },
  { date: "2026-08-31", value: 14567, distance: 6.97, calories: 3508, floors: 15, zoneMin: 131, note: "final EOD numbers via Fitbit app, viewed 2026-09-01 — Cardio Load 95, 2 of 5 exercise days this week, Daily Readiness 56 (Moderate). Includes the Full-Body B gym session (see gymWorkoutsData) and the pre/post-workout treadmill + gym-to-dinner walks (see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 63 bpm, HR range 53-140 bpm for the day." },
  { date: "2026-09-01", value: 9789, distance: 4.7, calories: 2901, floors: 18, zoneMin: 9, note: "final EOD numbers via Fitbit app, viewed 2026-09-02 — Cardio Load 7 (no target), 3 of 5 exercise days this week, Daily Readiness 56 (Moderate). Includes a 1.39mi tracked walk at 5:00 PM (38 min, see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 63 bpm, HR range 54-123 bpm for the day." },
  { date: "2026-09-02", value: 17779, distance: 8.44, calories: 3712, floors: 13, zoneMin: 67, note: "final EOD numbers via Fitbit app, viewed 2026-09-03 — Cardio Load 63, 5 of 5 exercise days this week (full-week streak), Daily Readiness 67 (High). Includes the Full-Body B gym session (see gymWorkoutsData), a treadmill warm-up/cool-down bracketing it, and several tracked walks (see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 62 bpm, HR range 50-135 bpm for the day." },
  { date: "2026-09-03", value: 9277, distance: 4.38, calories: 2803, floors: 15, zoneMin: 3, note: "final EOD numbers via Fitbit app, viewed 2026-09-04 — Cardio Load 3 (no target), 5 of 5 exercise days this week (full-week streak). Includes an 11:32 AM tracked walk (1.2 mi, 44 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 61 bpm, HR range 50-117 bpm for the day. Daily Readiness 67 (High)." },
  { date: "2026-09-04", value: 14715, distance: 7.07, calories: 3463, floors: 14, zoneMin: 10, note: "final EOD numbers via Fitbit app, backfilled from a Sep 4 screenshot — Cardio Load 21 (no target), 6 of 5 exercise days this week (goal exceeded). Includes a 12:21 PM tracked walk (2.31 mi, 52 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 61 bpm, HR range 50-109 bpm for the day. Daily Readiness 68 (High)." },
  { date: "2026-09-05", value: 7090, distance: 3.39, calories: 2894, floors: 17, zoneMin: 8, note: "final EOD numbers via Fitbit app, backfilled from a Sep 5 screenshot — Cardio Load 8 (no target), 6 of 5 exercise days this week (goal exceeded). No individual tracked walk shown. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 62 bpm, HR range 53-131 bpm for the day. Daily Readiness 56 (Moderate). Holiday weekend — meals not logged, by request." },
  { date: "2026-09-06", value: 9570, distance: 4.61, calories: 2987, floors: 10, zoneMin: 2, note: "final EOD numbers via Fitbit app, backfilled from a Sep 6 screenshot — Cardio Load 6 (no target), 2 of 5 exercise days this week (new Fitbit week, resets Sunday). No individual tracked walk shown. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 46-111 bpm for the day. Daily Readiness 98 (High), the week's best so far. Holiday weekend — meals not logged, by request." },
  { date: "2026-09-07", value: 8265, distance: 3.98, calories: 3303, floors: 13, zoneMin: 46, note: "final EOD numbers via Fitbit app, backfilled from a Sep 7 screenshot — Cardio Load 32 (no target, highest of the week so far), 2 of 5 exercise days this week. No individual tracked walk shown. Only 1 of 5 health metrics in personal range: HRV 65 ms read above personal range (BR, SpO2, RHR, skin temp variation all in range); resting HR 58 bpm, HR range 46-118 bpm for the day. Daily Readiness 99 (High), the week's best despite only 3h43m of sleep the night before. No new weigh-in shown — Weight tile still displayed Sep 6's 204 lb. Holiday weekend — meals not logged, by request." },
  { date: "2026-09-08", value: 13499, distance: 6.5, calories: 3295, floors: 16, zoneMin: 11, note: "final EOD numbers via Fitbit app, backfilled from a Sep 9 screenshot labeled 'Yesterday' — Cardio Load 19 (no target), 2 of 5 exercise days this week. Includes a 2:07 PM tracked walk (2.21 mi, 51 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 57 bpm, HR range 44-142 bpm for the day. Daily Readiness 70 (High)." },
  { date: "2026-09-09", value: 11206, distance: 5.35, calories: 3110, floors: 10, zoneMin: 4, note: "final EOD numbers via Fitbit app, backfilled from a Sep 10 screenshot labeled 'Yesterday' — Cardio Load 7 (no target), 2 of 5 exercise days this week. Includes a 6:42 PM tracked walk (0.71 mi, 31 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 58 bpm, HR range 47-109 bpm for the day. Daily Readiness 69 (High)." },
  { date: "2026-09-10", value: 13303, distance: 6.37, calories: 3574, floors: 17, zoneMin: 95, note: "final EOD numbers via Fitbit app, backfilled from a Sep 11 screenshot labeled 'Yesterday' — Cardio Load 76 (no target), 3 of 5 exercise days this week. Includes a 7:24 PM tracked walk (0.87 mi, 33 min — see walksData). Only 1 of 5 health metrics out of personal range: blood oxygen 92% (below personal range); BR, RHR, HRV, skin temp variation all in range. Resting HR 59 bpm, HR range 50-132 bpm for the day. Daily Readiness 68 (High)." },
  { date: "2026-09-11", value: 6544, distance: 3.17, calories: 2669, floors: 12, zoneMin: 5, note: "final EOD numbers via Fitbit app, backfilled from a Sep 12 screenshot labeled 'Yesterday' — Cardio Load 5 (no target), 4 of 5 exercise days this week. No individual tracked walk shown. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 52-108 bpm for the day. Daily Readiness 57 (Moderate) — lower than expected given the strong 90 sleep score the night before. Lower step/mile day overall, consistent with an office/desk day (matches the food photos' desk backgrounds)." },
  { date: "2026-09-12", value: 14085, distance: 6.57, calories: 4057, floors: 18, zoneMin: 209, note: "final EOD numbers via Fitbit app, same-day entry — Cardio Load 131 (no target), 4 of 5 exercise days this week (Tue/Wed/Thu/Sat checked). Includes the Pilates class, Full-Body C gym session, and 3 tracked walks (see events/gymWorkoutsData/walksData) — a big day overall, the highest calorie burn and step count of the recent stretch. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 48-145 bpm for the day. Daily Readiness 67 (High). Weight tile still showed Sep 11's 201 lb — no new weigh-in synced this day." },
  { date: "2026-09-13", value: 7354, distance: 3.62, calories: 3135, floors: 30, zoneMin: 10, note: "final EOD numbers via Fitbit app, backfilled from a Sep 15 screenshot — Cardio Load 16 (no target). No individual tracked walk shown, consistent with the fishing day (boat time doesn't register as Fitbit steps/distance the same way walking does — the sandwiches/fluke dinner logged this day line up with a day mostly off-foot despite 30 floors climbed). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 61 bpm, HR range 50-126 bpm for the day. Daily Readiness 67 (High). Weight tile still showed Sep 11's 201 lb — confirms no weigh-in Sep 12 or Sep 13, matching the gap already noted in weightData." },
  { date: "2026-09-14", value: 10081, distance: 4.84, calories: 3008, floors: 13, zoneMin: 12, note: "final EOD numbers via Fitbit app, backfilled from a Sep 15 screenshot labeled 'Yesterday' — Cardio Load 15 (no target), 1 of 5 exercise days this week (new Fitbit week, resets Sunday). Includes a 1:12 PM tracked walk (0.65mi, 32 min — see walksData). Only 1 of 5 health metrics out of personal range: blood oxygen 92% (below personal range); BR, RHR, HRV, skin temp variation all in range. Resting HR 62 bpm, HR range 51-142 bpm for the day. Daily Readiness 55 (Moderate). Weight 201 lb, matches weightData." },
  { date: "2026-09-15", value: 10871, distance: 5.24, calories: 3123, floors: 19, zoneMin: 24, note: "final EOD numbers via Fitbit app, backfilled from a Sep 17 screenshot — Cardio Load 29 (no target), 3 of 5 exercise days this week (Mon/Tue/Wed checked). Includes a 5:57 PM pre-workout treadmill warm-up walk (0.65mi, 12 min 5 sec, avg pace 18'29\"/mi — see walksData for full detail; Fitbit auto-labeled it 'Treadmill run' but the pace is walking speed, so logged as a walk to match how Bobby actually did it, same pattern as other Fitbit-mislabeled treadmill sessions). Gym session that followed not yet logged. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 61 bpm, HR range 49-122 bpm for the day. Daily Readiness 66 (High). Weight 201.2 lb, matches weightData." },
  { date: "2026-09-16", value: 11055, distance: 5.35, calories: 3386, floors: 16, zoneMin: 14, note: "final EOD numbers via Fitbit app, backfilled from a Sep 17 screenshot labeled 'Yesterday' — Cardio Load 27 (no target), 3 of 5 exercise days this week (Mon/Tue/Wed checked, same as Sep 15's tally). Includes a 5:31 PM tracked walk (0.63mi, 23 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 61 bpm, HR range 50-115 bpm for the day. Daily Readiness 66 (High). Weight tile still showed Sep 15's 201.2 lb — no new weigh-in synced this day." },
  { date: "2026-09-17", value: 9388, distance: 4.49, calories: 2836, floors: 17, zoneMin: 29, note: "final EOD numbers via Fitbit app, backfilled from a Sep 20 screenshot viewing the Sep 17 date page directly (not labeled 'Yesterday') — Cardio Load 19 (no target), 5 of 5 exercise days last week (full completed week). Includes an 8:00 PM tracked walk (0.61mi, 32 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 63 bpm, HR range 52-138 bpm for the day. Daily Readiness 53 (Moderate) — lower than the recent 66s. Weight 199.2 lb, matches weightData." },
  { date: "2026-09-18", value: 7815, distance: 3.73, calories: 2730, floors: 14, zoneMin: 0, note: "final EOD numbers via Fitbit app, backfilled from a Sep 20 screenshot viewing the Sep 18 date page directly — Cardio Load 3 (no target), 5 of 5 exercise days last week (same full week as Sep 17's tally). No individual tracked walk shown this time — full day's distance is untracked movement. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 64 bpm, HR range 53-152 bpm for the day. Daily Readiness 52 (Moderate), similar to Sep 17's 53. Weight 200.6 lb, matches weightData — up 1.4 lb from Sep 17's 199.2, normal bounce-back after that bigger single-day drop." },
  { date: "2026-09-19", value: 13067, distance: 6.12, calories: 3330, floors: 40, zoneMin: 12, note: "final EOD numbers via Fitbit app, backfilled from a Sep 20 screenshot labeled 'Yesterday' — Cardio Load 19 (no target), 5 of 5 exercise days last week (same full week as Sep 17/18). Includes a 2:54 PM tracked walk (0.25mi, 21 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 63 bpm, HR range 48-124 bpm for the day. Daily Readiness 53 (Moderate), essentially flat with Sep 17/18's 52-53 — third day running in that range. Weight 200.8 lb, matches weightData. Biggest step/floor day of the recent stretch (40 floors, well above the mid-teens typical lately). Pilates class this morning, 10:31 AM, 52m59s, 117 cal (see events)." },
  { date: "2026-09-20", value: 13845, distance: 6.52, calories: 3423, floors: 39, zoneMin: 68, note: "final EOD numbers via Fitbit app, backfilled from a Sep 21 screenshot labeled 'Yesterday' — Cardio Load 59 (no target), 1 of 5 exercise days this week (new Fitbit week reset Sunday; matches the Full-Body B gym session logged this day — see gymWorkoutsData). Includes a 4:04 PM tracked walk (0.56mi, 26 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 63 bpm, HR range 51-132 bpm for the day. Daily Readiness 42 (Moderate) — lower than the recent 52-53 stretch, likely reflecting the gym session's load. Weight tile still showed Sep 19's 200.8 lb — no new weigh-in synced this day. Highest step/distance/Zone Min day of the recent stretch, driven by the gym session." },
  { date: "2026-09-21", value: 7717, distance: 3.69, calories: 2706, floors: 12, zoneMin: 0, note: "final EOD numbers via Fitbit app, backfilled from a Sep 22 screenshot labeled 'Yesterday' — Cardio Load 3 (no target), 1 of 5 exercise days this week (same Sunday gym session as Sep 20's tally, no new exercise day since). No tracked walk shown, no individual walk entry this time — full day's distance is untracked movement. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 63 bpm, HR range 50-103 bpm for the day — narrowest range of the recent stretch, quiet day overall. Daily Readiness 53 (Moderate), back up from Sep 20's 42. Weight 201.6 lb, matches weightData — up 0.8 lb from Sep 20's 200.8 (no new weigh-in that day, so really vs. Sep 19's last real reading)." },
  { date: "2026-09-23", value: 7729, distance: 3.69, calories: 2969, floors: 10, zoneMin: 0, note: "final EOD numbers via Fitbit app, backfilled from Oct 3 screenshots viewing the Sep 23 date page directly — Cardio Load 0 (no target), 5 of 5 exercise days last week. No individual tracked walk shown this day — full day's distance is untracked movement. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 49-101 bpm for the day — narrowest range of the recent stretch, quiet day overall. Daily Readiness 67 (High). Weight 199.6 lb, matches weightData." },
  { date: "2026-09-22", value: 7946, distance: 3.81, calories: 2919, floors: 8, zoneMin: 15, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot viewing the Sep 22 date page directly — Cardio Load 16 (no target), 5 of 5 exercise days last week. No individual tracked walk shown this day — full day's distance is untracked movement, apart from an evening Pilates class (6:32 PM, 1h14m, 318 cal — see events). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 46-118 bpm for the day. Daily Readiness 76 (High), best of the Sep 22-28 stretch by a wide margin. Weight tile still showed Sep 21's 201.6 lb — no new weigh-in synced this day (see weightData)." },
  { date: "2026-09-24", value: 12257, distance: 5.62, calories: 3687, floors: 19, zoneMin: 41, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot viewing the Sep 24 date page directly — Cardio Load 44 (no target), 5 of 5 exercise days last week. High zone min/cardio load despite no gym session logged this day — likely the Dallas trip travel and walking around. Includes a 1:20 PM tracked walk (0.65mi, 35 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 62 bpm, HR range 61-117 bpm for the day. Daily Readiness 35 (Moderate). Weight tile showed 199.6 lb dated Sep 23 — no weigh-in Sep 24-27 since this was the Dallas trip and Bobby's scale wasn't with him (see weightData)." },
  { date: "2026-09-25", value: 12412, distance: 5.9, calories: 3482, floors: 6, zoneMin: 39, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot viewing the Sep 25 date page directly — Cardio Load 38 (no target), 5 of 5 exercise days last week. This is the Dallas trip day with the Full-Body B gym session at Life Time Dallas - Highland Park, 11:47 AM-1:09 PM (see gymWorkoutsData) — the day's 39 zone min and 38 cardio load, both well above the recent stretch, line up with that session. Includes a 10:40 PM tracked walk (0.43mi, 26 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 64 bpm, HR range 56-140 bpm for the day. Daily Readiness 31 (Moderate). Weight tile showed 199.6 lb dated Sep 23 — no weigh-in Sep 24-27, Dallas trip, scale not with him (see weightData)." },
  { date: "2026-09-26", value: 11774, distance: 5.53, calories: 3426, floors: 6, zoneMin: 14, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot viewing the Sep 26 date page directly — Cardio Load 18 (no target), 5 of 5 exercise days last week. Includes an 8:41 PM tracked walk (1.67mi, 1h3m — see walksData), the longest single tracked walk of the recent stretch. Only 1 of 5 health metrics in personal range this day — resting HR 67 bpm flagged above personal range (BR, SpO2, HRV, skin temp variation still normal). Daily Readiness 15 (Low), easily the lowest reading of the recent stretch. Weight tile showed 199.6 lb dated Sep 23 — no weigh-in Sep 24-27, Dallas trip, scale not with him (see weightData)." },
  { date: "2026-09-27", value: 7132, distance: 3.45, calories: 2614, floors: 7, zoneMin: 9, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot viewing the Sep 27 date page directly — Cardio Load 6 (no target), 5 of 5 exercise days that week. Includes a 1:38 PM tracked walk (0.56mi, 26 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 65 bpm, HR range 52-136 bpm for the day. Daily Readiness 51 (Moderate), up sharply from Sep 26's 15 (Low). Weight tile showed 199.6 lb dated Sep 23 — no weigh-in Sep 24-27, Dallas trip, scale not with him (see weightData). Quietest step/distance day of the recent stretch so far." },
  { date: "2026-09-28", value: 17664, distance: 8.48, calories: 3231, floors: 21, zoneMin: 1, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot viewing the Sep 28 date page directly — Cardio Load 9 (no target). Includes a 7:59 PM tracked walk (0.42mi, 22 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 62 bpm, HR range 51-107 bpm for the day. Daily Readiness 65 (High). Weight 201 lb, matches weightData. Big jump from Sep 27's 7132 — more than double. Second-highest step/distance day of the recent stretch after Sep 30." },
  { date: "2026-09-29", value: 11307, distance: 5.38, calories: 3192, floors: 18, zoneMin: 10, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot viewing the Sep 29 date page directly — Cardio Load 20 (no target). No individual tracked walk shown this day — full day's distance is untracked movement, apart from the evening Pilates class (6:34 PM, 53 min, 195 cal — see events). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 61 bpm, HR range 51-118 bpm for the day. Daily Readiness 56 (Moderate). Weight 198.2 lb, matches weightData." },
  { date: "2026-09-30", value: 15468, distance: 7.52, calories: 3665, floors: 9, zoneMin: 0, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot viewing the Sep 30 date page directly — Cardio Load 13 (no target). No individual tracked walk shown this day despite the high step count — zone min 0 all day, so this reads as a long day of sustained lower-intensity walking rather than any workout. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 62 bpm, HR range 52-104 bpm for the day — narrowest range of the recent stretch, matching the zero zone-min reading. Daily Readiness 55 (Moderate). Weight 197.8 lb, matches weightData. Highest step/distance/calorie day of the recent stretch despite zero exercise-day credit — Fitbit's exercise-day flag tracks Active Zone Minutes, not steps." },
  { date: "2026-10-01", value: 10590, distance: 5.03, calories: 3160, floors: 19, zoneMin: 28, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot viewing the Oct 1 date page directly — Cardio Load 27 (no target). Includes a 10:28 PM tracked walk (0.47mi, 24 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 44-143 bpm for the day — widest range of the recent stretch. Daily Readiness 87 (High), best of the recent stretch by a wide margin. Weight 198.2 lb, matches weightData." },
  { date: "2026-10-02", value: 11327, distance: 5.43, calories: 3225, floors: 14, zoneMin: 30, note: "final EOD numbers via Fitbit app, backfilled from an Oct 3 screenshot labeled 'Yesterday' — Cardio Load 33 (no target), 5 of 5 exercise days for the week of Sep 27-Oct 3 (see sleepData note — most of that week still isn't backfilled). Includes a 7:47 PM tracked walk (0.73mi, 28 min — see walksData), timed right after this day's Full-Body C gym session (ended ~7:41 PM — see gymWorkoutsData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 61 bpm, HR range 53-124 bpm for the day. Daily Readiness 56 (Moderate) — down from Oct 1's 87, likely the gym session. Weight 199.6 lb, matches weightData." },
  { date: "2026-10-03", value: 5473, distance: 2.56, calories: 2649, floors: 7, zoneMin: 9, note: "final EOD numbers via Fitbit app, backfilled from an Oct 4 screenshot labeled 'Yesterday' — Cardio Load 10 (no target), 6 of 5 exercise days last week (Sep 27-Oct 3, Wed the only miss). Includes a 4:34 PM tracked walk (0.3mi, 19 min — see walksData). 4 of 5 health metrics in personal range (BR, RHR, HRV, skin temp variation); SpO2 showed 'some data unavailable', so it wasn't scored. Resting HR 62 bpm, HR range 53-122 bpm for the day. Daily Readiness 55 (Moderate). Weight 198.6 lb, matches weightData. Lowest step and distance day of the whole Sep 21-Oct 3 stretch, a quiet rest day." },
  { date: "2026-10-04", value: 11177, distance: 5.39, calories: 3227, floors: 16, zoneMin: 115, note: "final EOD numbers via Fitbit app, backfilled from an Oct 7 screenshot viewing the Oct 4 date page directly — Cardio Load 78 (no target). Includes the Full-Body B gym session, the two treadmill sessions (warm-up and cool-down, see runsData) and a 2:50 PM tracked walk (0.71mi, 27 min — see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 61 bpm, HR range 50-138 bpm for the day. Daily Readiness 66 (High). Weight 200.8 lb, matches weightData. Highest zone-minute day of the recent stretch (115)." },
  { date: "2026-10-05", value: 9112, distance: 4.38, calories: 2867, floors: 13, zoneMin: 3, note: "final EOD numbers via Fitbit app, backfilled from an Oct 7 screenshot viewing the Oct 5 date page directly — Cardio Load 4 (no target). No exercise session or tracked walk this day (a rest day between the Oct 4 gym session and Oct 6 Pilates). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 49-106 bpm for the day. Daily Readiness 66 (High). Weight 200.8 lb, matches weightData (the Weight log has a separate Oct 5 entry, same value as Oct 4). Lowest zone-minute day since Oct 3." },
  { date: "2026-10-06", value: 10293, distance: 4.96, calories: 3074, floors: 13, zoneMin: 2, note: "final EOD numbers via Fitbit app, backfilled from an Oct 7 screenshot labeled 'Yesterday' — Cardio Load 2 (no target), 2 of 5 exercise days for the week of Oct 4-10 as of Oct 7 (Sun and Wed checked, Tue not credited). Bobby's ~6:30 PM Pilates class this day was not tracked (he forgot to start the watch; see events), so there is no exercise session or tracked walk, but the movement may be inside the step and calorie totals. 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 59 bpm, HR range 48-117 bpm for the day. Daily Readiness 78 (High). Weight 200.4 lb, matches weightData." },
  { date: "2026-10-07", value: 10652, distance: 5.06, calories: 3064, floors: 18, zoneMin: 4, note: "final EOD numbers via Fitbit app, backfilled from an Oct 13 screenshot viewing the Oct 7 date page directly — Cardio Load 9 (no target). Fitbit auto-detected the Full-Body A gym session as Strength training: 6:08 PM, 200 cal, 58 min (see gymWorkoutsData). Exercise days strip for the week of Oct 4-10 reads 5 of 5 (Sun, Wed, Thu, Fri, Sat checked), so Oct 8, 9 and 10 each had a Fitbit-credited workout (not yet in the log). Health metrics showed 3 of 5 in personal range (BR, SpO2, RHR); HRV and skin temp variation showed 'No data yet'. Resting HR 59 bpm, HR range 49-117 bpm for the day. Daily Readiness 79 (High). Weight 199 lb, matches weightData." },
  { date: "2026-10-08", value: 12743, distance: 5.99, calories: 3217, floors: 10, zoneMin: 0, note: "final EOD numbers via Fitbit app, backfilled from an Oct 13 screenshot viewing the Oct 8 date page directly — Cardio Load 3 (no target), Zone Min 0 despite 4 tracked activities (3 walks and a Fitbit-labeled treadmill run, see walksData). 5 of 5 health metrics in personal range (BR, SpO2, RHR, HRV, skin temp variation); resting HR 60 bpm, HR range 50-103 bpm for the day. Daily Readiness 68 (High). Weight 198.8 lb, matches weightData. No gym session logged this day." },
  { date: "2026-10-09", value: 10038, distance: 4.76, calories: 3119, floors: 15, zoneMin: 31, note: "final EOD numbers via Fitbit app, backfilled from an Oct 13 screenshot viewing the Oct 9 date page directly — Cardio Load 26 (no target). Includes a 6:01 PM tracked walk (0.8mi, 33 min — see walksData). 4 of 5 health metrics in personal range (BR, SpO2, RHR, HRV); skin temp variation showed 'No data yet'. Resting HR 62 bpm, HR range 53-132 bpm for the day. Daily Readiness 45 (Moderate) after a 4h17m night. Weight 200.2 lb, matches weightData. No gym session logged this day." },
  { date: "2026-10-10", value: 11156, distance: 5.3, calories: 3350, floors: 22, zoneMin: 24, note: "final EOD numbers via Fitbit app, backfilled from an Oct 13 screenshot viewing the Oct 10 date page directly — Cardio Load 29 (no target). Includes a 6:51 PM tracked walk (0.71mi, 30 min — see walksData). Health metrics read 1 of 5 'Out of personal range': Heart rate variability 18 ms was Below personal range; BR, SpO2, RHR were in range; skin temp variation showed 'No data yet'. Resting HR 63 bpm, HR range 56-118 bpm for the day. Daily Readiness 13 (Low). Weight tile still showed Oct 9's 200.2 lb (labeled 'Oct 9'), so no new weigh-in this day. No gym session logged this day." },
  { date: "2026-10-11", value: 15933, distance: 7.48, calories: 3565, floors: 21, zoneMin: 61, note: "final EOD numbers via Fitbit app, backfilled from an Oct 13 screenshot viewing the Oct 11 date page directly — Cardio Load 47 (no target). Includes a 4:26 PM tracked walk (0.69mi, 28 min — see walksData), timed shortly after the day's Full-Body C gym session ended (JSONBin logged it at ~3:54 PM; not yet merged into gymWorkoutsData). Fitbit did not auto-detect the strength session itself as an exercise. 4 of 5 health metrics in personal range (BR, SpO2, RHR, HRV); skin temp variation showed 'No data yet'. Resting HR 62 bpm, HR range 48-149 bpm for the day. Daily Readiness 76 (High). Weight 199.2 lb, matches weightData. Most steps since Sep 28 (17,664) and the highest calorie burn since Sep 30 (3,665)." },
  { date: "2026-10-12", value: 9547, distance: 4.55, calories: 2813, floors: 18, zoneMin: 1, note: "final EOD numbers via Fitbit app, backfilled from an Oct 13 screenshot labeled 'Yesterday' — Cardio Load 4 (no target), 2 of 5 exercise days for the week of Oct 11-17 so far (Sun and Mon checked; the Oct 12 credit is the walk below). Includes a 1:37 PM tracked walk (1.12mi, 23 min — see walksData). 4 of 5 health metrics in personal range (BR, SpO2, RHR, HRV); skin temp variation showed 'No data yet'. Resting HR 62 bpm, HR range 50-116 bpm for the day. Daily Readiness 67 (High). Weight 201 lb, matches weightData. A quiet recovery day after Oct 11's big 15,933-step day." },
  { date: "2026-10-13", value: 12502, distance: 5.9, calories: 3171, floors: 18, zoneMin: 6, note: "final EOD numbers via Fitbit app, backfilled from an Oct 15 screenshot viewing the Oct 13 date page directly. Cardio Load 13 (no target). Includes a 1:52 PM tracked walk (0.78mi, 24 min — see walksData). Distance is Fitbit's 1-decimal display (5.9 mi), so the walksData remainder is accurate to about +/-0.05 mi. 4 of 5 health metrics in personal range (BR, SpO2, RHR, HRV); skin temp variation showed 'No data yet'. Resting HR 60 bpm, HR range 46-111 bpm for the day. Daily Readiness 89 (High). Weight 201.6 lb, matches weightData. The exercise-days widget (5 of 5, Sun-Thu checked) in the screenshot is the current week as of Oct 15, so it isn't attributed to this day." },
  { date: "2026-10-14", value: 9244, distance: 4.44, calories: 2987, floors: 14, zoneMin: 3, note: "final EOD numbers via Fitbit app, backfilled from an Oct 15 screenshot labeled 'Yesterday' — Cardio Load 4 (no target). Includes a 6:21 PM tracked walk (0.66mi, 22 min — see walksData). 4 of 5 health metrics in personal range (BR, SpO2, RHR, HRV); skin temp variation showed 'No data yet'. Resting HR 60 bpm, HR range 48-117 bpm for the day. Daily Readiness 68 (High). Weight 201 lb, matches weightData. No lifting session is logged for this day (the JSONBin queue had sessions on Oct 11 and Oct 15 only)." },
  { date: "2026-10-15", value: 12540, distance: 5.45, calories: 3202, floors: 19, zoneMin: 32, note: "final EOD numbers via Fitbit app, backfilled from an Oct 16 screenshot labeled 'Yesterday' — Cardio Load 30 (no target), 5 of 5 exercise days for the week of Oct 11-17 so far (Sun-Thu checked). The day had the 6:01 PM treadmill walk (1.31 mi, see runsData; Fitbit mislabeled it as a Bike) and the 6:27-7:35 PM Full-Body B session (see gymWorkoutsData), then a 7:42 PM tracked walk (0.41mi, 21 min — see walksData). The Exercise list in this screenshot showed only that 7:42 PM walk, not the treadmill walk or the lifting session. (A later Oct 19 screenshot of the Exercise list still shows the 6:01 PM Bike entry, 1.31 mi in 23 min, so it was not deleted.) 4 of 5 health metrics in personal range (BR, SpO2, RHR, HRV); skin temp variation showed 'No data yet'. Resting HR 60 bpm, HR range 51-116 bpm for the day. Daily Readiness 68 (High). Weight 200 lb, matches weightData. The most steps since Oct 11 (15,933) and 32 zone min, the most since Oct 11 (61)." },
  { date: "2026-10-16", value: 10702, distance: 5.07, calories: 3018, floors: 24, zoneMin: 4, note: "final EOD numbers via Fitbit app, backfilled from an Oct 19 screenshot viewing the Oct 16 date page directly. Cardio Load 5 (no target). No tracked exercise appears for this day (the exercise-days widget shows Friday unchecked), so the whole distance is untracked movement. 4 of 5 health metrics in personal range (BR, SpO2, RHR, HRV); skin temp variation showed 'No data yet'. Resting HR 60 bpm, HR range 50-112 bpm for the day. Daily Readiness 67 (High). Weight 200.6 lb, matches weightData. 24 floors is above every day from Oct 4 through Oct 15 (max 22 on Oct 10), with only 4 zone minutes." },
  { date: "2026-10-17", value: 13535, distance: 6.19, calories: 3458, floors: 29, zoneMin: 40, note: "final EOD numbers via Fitbit app, backfilled from an Oct 19 screenshot viewing the Oct 17 date page directly. Cardio Load 43 (no target). A Pilates class (10:32 AM, about 50 min actual), a 12:39 PM treadmill warm-up (0.56mi, runsData), the Full-Body A session (12:54 PM, Fitbit-detected as Strength training, 9 zone min) and a 2:05 PM tracked walk (0.38mi, 21 min, walksData). Health metrics 3 of 5 in personal range (BR, RHR, HRV in range; SpO2 and skin temp variation showed 'Some data unavailable'). Resting HR 60 bpm, HR range 49-130 bpm for the day. Daily Readiness 67 (High). Weight 201.2 lb, matches weightData. The most steps since Oct 11 (15,933), the most zone minutes since Oct 11 (61) and the most floors in the log this month (29, previous high 24 on Oct 16)." },
  { date: "2026-10-18", value: 8242, distance: 4.09, calories: 3124, floors: 6, zoneMin: 0, note: "final EOD numbers via Fitbit app, backfilled from an Oct 19 screenshot labeled 'Yesterday' — Cardio Load 3 (no target). No tracked exercise appears for this day, so the whole distance is untracked movement. The fewest steps since Oct 3 (5,473) and the fewest floors this month (6), a rest day after Oct 17's big one. Health metrics 3 of 5 in personal range (BR, RHR, HRV in range; SpO2 and skin temp variation showed 'Some data unavailable'). Resting HR 62 bpm, HR range 52-150 bpm for the day; the 150 bpm peak has no logged exercise to explain it (cause unknown). Daily Readiness 55 (Moderate). Weight 201.6 lb, matches weightData." },
  { date: "2026-11-29", value: 21542, distance: 10.2, calories: 4157, note: "Sun Nov 29: steps and distance, read from the Google Health (Fitbit) Steps and Distance list screens (week of Nov 29-Dec 5) on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen (week of Nov 29-Dec 5) on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had the Full-Body C gym session (10:26 AM-12:00 PM EST). The Steps screen showed a checkmark for this day; no tracked walks or runs reported." },
  { date: "2026-11-30", value: 10505, distance: 5.09, calories: 3161, note: "Mon Nov 30: steps and distance, read from the Google Health (Fitbit) Steps and Distance list screens (week of Nov 29-Dec 5) on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen (week of Nov 29-Dec 5) on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had no gym session logged; no tracked walks or runs reported." },
  { date: "2026-12-01", value: 12788, distance: 6.05, calories: 3299, note: "Tue Dec 1: steps and distance, read from the Google Health (Fitbit) Steps and Distance list screens (week of Nov 29-Dec 5) on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen (week of Nov 29-Dec 5) on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had no gym session logged; no tracked walks or runs reported." },
  { date: "2026-12-02", value: 14006, distance: 6.72, calories: 3231, note: "Wed Dec 2: steps and distance, read from the Google Health (Fitbit) Steps and Distance list screens (week of Nov 29-Dec 5) on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen (week of Nov 29-Dec 5) on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had no gym session logged; no tracked walks or runs reported." },
  { date: "2026-12-03", value: 9085, distance: 4.38, calories: 3140, note: "Thu Dec 3: steps and distance, read from the Google Health (Fitbit) Steps and Distance list screens (week of Nov 29-Dec 5) on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen (week of Nov 29-Dec 5) on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had a Full-Body A gym session (6:06-7:29 PM EST); no tracked walks or runs reported." },
  { date: "2026-12-04", value: 7259, distance: 3.5, calories: 2763, note: "Fri Dec 4: steps and distance, read from the Google Health (Fitbit) Steps and Distance list screens (week of Nov 29-Dec 5) on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen (week of Nov 29-Dec 5) on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had no gym session logged; no tracked walks or runs reported." },
  { date: "2026-12-05", value: 12041, distance: 5.69, calories: 3585, note: "Sat Dec 5: steps and distance, read from the Google Health (Fitbit) Steps and Distance list screens (week of Nov 29-Dec 5) on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen (week of Nov 29-Dec 5) on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had no gym session logged; no tracked walks or runs reported." },
  { date: "2026-12-06", value: 26555, distance: 13.16, calories: 5092, note: "Sun Dec 6: steps and distance only, read from the Google Health (Fitbit) Steps and Distance list screens on 2026-12-14 (week of Dec 6-12). 26,555 steps and 13.16mi are whole-day totals; Bobby confirmed this distance is just the day's total for the daily distance graph, not a single run. His Full-Body C gym note for this day says he ran over 5 miles before the session (leg press was half depth because of it); the run was later logged in runsData from Strava screenshots (5.08 mi, 12:22 /mi, moving time 1:02:48). The day also had the Full-Body C gym session (2:19-3:58 PM EST). Energy Burned (calories) read from the Google Health Energy Burned list screen (week of Dec 6-12) on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. The Steps screen showed a checkmark for this day." },
  { date: "2026-12-07", value: 11645, distance: 5.53, calories: 3094, note: "Mon Dec 7: steps and distance only, read from the Google Health (Fitbit) Steps and Distance list screens on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen (week of Dec 6-12) on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. No gym session logged; no tracked walks or runs reported. Knees were still sore from the Dec 6 run, per Bobby's Dec 8 gym note." },
  { date: "2026-12-08", value: 11021, distance: 5.35, calories: 3107, note: "Tue Dec 8: steps and distance only, read from the Google Health (Fitbit) Steps and Distance list screens on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had a Full-Body D gym session (6:06-7:32 PM EST); no tracked walks or runs reported." },
  { date: "2026-12-09", value: 6751, distance: 3.25, calories: 2787, note: "Wed Dec 9: steps and distance only, read from the Google Health (Fitbit) Steps and Distance list screens on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had no gym session logged; no tracked walks or runs reported." },
  { date: "2026-12-10", value: 8103, distance: 3.72, calories: 2823, note: "Thu Dec 10: steps and distance only, read from the Google Health (Fitbit) Steps and Distance list screens on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had a Full-Body B gym session (6:01-7:26 PM EST); no tracked walks or runs reported." },
  { date: "2026-12-11", value: 11608, distance: 5.56, calories: 3092, note: "Fri Dec 11: steps and distance only, read from the Google Health (Fitbit) Steps and Distance list screens on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had no gym session logged; no tracked walks or runs reported." },
  { date: "2026-12-12", value: 11838, distance: 5.23, calories: 3392, note: "Sat Dec 12: steps and distance only, read from the Google Health (Fitbit) Steps and Distance list screens on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had a Full-Body C gym session (2:01-3:26 PM EST); no tracked walks or runs reported." },
  { date: "2026-12-13", value: 13831, distance: 6.54, calories: 3416, note: "Sun Dec 13: steps and distance only, read from the Google Health (Fitbit) Steps and Distance list screens on 2026-12-14. Energy Burned (calories) read from the Google Health Energy Burned list screen on 2026-12-14. Floors, zone minutes and other tiles were not captured, so those fields are left off rather than guessed. Day had no gym session logged; no tracked walks or runs reported." }
];

// Tracked runs. distance/pace/calories are from Strava (usually the full
// track); distanceFitbit + HR/zone data are from Fitbit, which sometimes
// starts late and captures a partial distance — see note when that happens.
const runsData = [
  {
    date: "2026-07-19",
    name: "Prospect Park Loop",
    distance: 3.60,
    movingTime: "44:33",
    elapsedTime: "46:18",
    avgPace: "12:22",       // per mi
    fastestSplit: "10:49",  // per mi
    calories: 631,
    elevationGain: 123,     // ft
    maxElevation: 166,      // ft
    note: "First run back — \"Back at it.\" No HR data (Fitbit not used). Run/walk pattern, significant pace variation."
  },
  {
    date: "2026-07-26",
    name: "Prospect Park Loop",
    distance: 4.48,          // mi, Strava (full run)
    distanceFitbit: 3.70,    // mi, Fitbit (started late)
    movingTime: "56:01",
    elapsedTime: "1:00:03",
    avgPace: "12:29",        // per mi
    fastestSplit: "10:24",   // per mi
    calories: 793,           // Strava
    elevationGain: 200,      // ft
    maxElevation: 163,       // ft
    avgHR: 143,              // bpm, Fitbit's captured 52-min portion
    hrZones: {
      peak: { min: 7, pct: 12 },
      vigorous: { min: 44, pct: 81 },
      moderate: { min: 3, pct: 5 },
      light: { min: 0, pct: 0 }
    },
    cardioLoad: 99,
    zoneMin: 100,
    laps: ["14:21/mi", "11:47/mi", "13:43/mi", "17:00/mi (0.74 mi)"],
    note: "Fitbit started 8 min late at 11:06 AM, missed first 0.78 mi. Strava captured full run from 10:58 AM."
  },
  {
    date: "2026-08-26",
    name: "Treadmill Warm-Up (Lifetime Gym)",
    distance: 0.74,          // mi, Fitbit (indoor treadmill, no Strava/GPS track)
    movingTime: "9:37",
    elapsedTime: "9:37",
    avgPace: "13:00",        // per mi
    calories: 125,
    avgHR: 136,               // bpm
    hrZones: {
      peak: { min: 4, pct: 36 },
      vigorous: { min: 4, pct: 36 },
      moderate: { min: 1, pct: 9 },
      light: { min: 2, pct: 18 }
    },
    cardioLoad: 18,
    zoneMin: 15,
    note: "Warm-up on the treadmill before tonight's Full-Body C session at Lifetime, 5:58-6:08 PM — 1,394 steps. Fitbit-only (indoor, no Strava/GPS track). Immediately followed by the Full-Body C gym session (see gymWorkoutsData, started 6:09 PM)."
  },
  {
    date: "2026-08-26",
    name: "Treadmill Cool-Down (Lifetime Gym)",
    distance: 0.77,          // mi, Fitbit (indoor treadmill, no Strava/GPS track)
    movingTime: "10:17",
    elapsedTime: "10:17",
    avgPace: "13:19",        // per mi
    calories: 141,
    avgHR: 146,               // bpm
    hrZones: {
      peak: { min: 5, pct: 45 },
      vigorous: { min: 4, pct: 36 },
      moderate: { min: 2, pct: 18 },
      light: { min: 0, pct: 0 }
    },
    cardioLoad: 23,
    zoneMin: 18,
    note: "Second treadmill run tonight, right after the Full-Body C session — 7:17-7:27 PM, 1,460 steps. Fitbit-only (indoor, no Strava/GPS track). Higher-intensity than the pre-workout warm-up (45% peak zone vs. 0%) despite being after a full lifting session."
  },
  {
    date: "2026-10-04",
    name: "Treadmill Warm-Up (Lifetime Gym)",
    distance: 0.86,          // mi, Fitbit (indoor treadmill, no Strava/GPS track)
    movingTime: "15:05",
    elapsedTime: "15:05",
    avgPace: "17:38",        // per mi
    calories: 148,
    avgHR: 104,               // bpm
    hrZones: {
      peak: { min: 0, pct: 0 },
      vigorous: { min: 2, pct: 12 },
      moderate: { min: 5, pct: 31 },
      light: { min: 9, pct: 56 }
    },
    cardioLoad: 7,
    zoneMin: 7,
    note: "Warm-up on the treadmill before today's Full-Body B session, 12:46-1:01 PM — 1,758 steps. The gym session started at 1:02 PM (see gymWorkoutsData). Fitbit-only (indoor, no Strava/GPS track). Fitbit labels it a 'Treadmill run', but the ~3.4 mph pace is closer to a brisk walk. Heart rate stayed in the light zone for the first ~9 minutes and only climbed into moderate/vigorous over the last 6, a gradual ramp that fits an easy warm-up."
  },
  {
    date: "2026-10-04",
    name: "Treadmill Cool-Down (Lifetime Gym)",
    distance: 0.84,          // mi, Fitbit (indoor treadmill, no Strava/GPS track)
    movingTime: "15:05",
    elapsedTime: "15:05",
    avgPace: "17:58",        // per mi
    calories: 168,
    avgHR: 126,               // bpm
    hrZones: {
      peak: { min: 0, pct: 0 },
      vigorous: { min: 9, pct: 56 },
      moderate: { min: 7, pct: 43 },
      light: { min: 0, pct: 0 }
    },
    cardioLoad: 18,
    zoneMin: 23,
    note: "Second treadmill session today, 2:26-2:41 PM — 1,763 steps, right after the Full-Body B session ended at 2:24 PM. Fitbit-only (indoor, no Strava/GPS track). Same easy ~3.4 mph pace as the warm-up, but much harder on the heart: avg HR 126 vs. 104, 56% of the time in the vigorous zone vs. 12%, and 23 zone min vs. 7. Same pattern as the Aug 26 session, where the post-lift cool-down also ran at higher intensity than the pre-lift warm-up. A 27-minute walk followed at 2:50 PM (see walksData)."
  },
  {
    date: "2026-10-15",
    name: "Treadmill Warm-Up (Lifetime Gym)",
    distance: 1.31,          // mi, Fitbit (indoor treadmill, no Strava/GPS track)
    movingTime: "23:59",
    elapsedTime: "23:59",
    avgPace: "18:18",        // per mi, from 3.28 mph average speed
    calories: 135,
    avgHR: 94,               // bpm
    hrZones: {
      peak: { min: 0, pct: 0 },
      vigorous: { min: 0, pct: 0 },
      moderate: { min: 11, pct: 44 },
      light: { min: 14, pct: 56 }
    },
    cardioLoad: 5,
    zoneMin: 10,
    note: "Brisk treadmill walk before tonight's Full-Body B session, starting 6:01 PM and running 23:59 on the watch (the gym session started at 6:27 PM, see gymWorkoutsData). Bobby says it was about 22 minutes, so the watch's 24 minutes likely includes some lead-in or tail time (unconfirmed). Fitbit (Versa 4) mislabeled it as a Bike ride, so the activity type is wrong but the numbers are a plausible walk: 3.28 mph average over 1.31 mi, 2 ft elevation gain (flat, consistent with a treadmill). Laps: 3.8 mph for the first 1.00 mi, then 2.41 mph for the last 0.33 mi (a slower finish). Heart rate sat in the moderate zone for roughly the first 12 minutes (peaking around 115-120 bpm by eye on the chart) then dropped into the light zone for the rest, well below the 126 bpm vigorous line the whole time. Fitbit-only (indoor, no Strava/GPS track)."
  },
  {
    date: "2026-10-17",
    name: "Treadmill Warm-Up (Lifetime Gym)",
    distance: 0.56,          // mi, Fitbit (indoor treadmill, no Strava/GPS track)
    movingTime: "10:00",
    elapsedTime: "10:00",
    avgPace: "17:51",        // per mi, from 0.56 mi in 10 min
    note: "Warm-up on the treadmill before today's Full-Body A session, started 12:39 PM and ran about 10 min (the lifting started 12:53 PM, see gymWorkoutsData). Fitbit labeled it 'Treadmill run', but 0.56 mi in 10 min is a walking pace (~3.4 mph). Backfilled from an Oct 17 screenshot of the Exercise list, which showed only time, distance and duration, so there are no calorie, heart-rate, or zone-time figures for it."
  },
  { date: "2026-12-06", name: "Pre-pancakes", distance: 5.08, distanceFitbit: 5.6, movingTime: "1:02:48", elapsedTime: "1:16:40", avgPace: "12:22", fastestSplit: "11:06", calories: 882, caloriesFitbit: 940, elevationGain: 123, maxElevation: 167, avgHR: 140, maxHR: 174, hrZones: { peak: {min:29,pct:38}, vigorous: {min:20,pct:26}, moderate: {min:25,pct:32}, light: {min:3,pct:4} }, cardioLoad: 143, zoneMin: 124, laps: ["11:06/mi", "11:59/mi", "11:46/mi", "14:52/mi", "13:16/mi", "22:38/mi (0.60 mi)"], note: "Strava run titled 'Pre-pancakes', started Sun Dec 6, 2026 at 11:28 AM, Brooklyn, New York (route is a loop through a park; start and end hidden by Strava privacy). 5.08 mi at 12:22 /mi average, moving time 1:02:48, 882 Cal, elevation gain 123 ft, max elevation 167 ft (Strava activity detail screen). Strava flagged 4 achievements, including the fastest 5K of 2026 by 1m17s over the previous best. Strava figures come from its feed and activity detail screens (read 2026-12-14). Fitbit (Versa 4) recorded the same run from 11:29 AM: duration 1:16:40, 5.6 mi, 940 cal, average pace 13:41 /mi (over the full duration, so slower than Strava's moving pace), heart rate 140 bpm average and 174 max, cardio load 143, 124 zone minutes, elevation gain 129 ft (high 165 ft, low 34 ft), stride length 2.9 ft. Zones: peak 29 min, vigorous 20 min, moderate 25 min, light 3 min. Fitbit mile splits: 11:06, 11:59, 11:46, 14:52, 13:16, then 0.60 mi at 22:38 (the slow tail is likely walking at the end, inferred from the pace and the heart rate dropping into the moderate and light zones in the last 15 minutes; not confirmed). Fitbit's step count for the run was cut off in the screenshot, so it is not logged. Fitbit's longer duration and distance (1:16:40, 5.6 mi) vs Strava's (moving 1:02:48, 5.08 mi) is consistent with the watch recording through the post-run walk, but that is an inference. This is the run Bobby mentioned in his Full-Body C gym note for the same day (leg press was half depth because of it); the gym session started 2:19 PM. Per the walksData convention, the day's Fitbit distance (13.16 mi) stays whole in walksData and is not reduced by this run." },
];

// Tracked walks. distance/pace/calories from Strava; HR data from Fitbit.
const walksData = [
  { date: "2026-07-24", distance: 7.37, note: "Backfilled 2026-08-18 — no dedicated tracked walk on file; this is the day's total Fitbit distance from stepsData. Predates the named-activity-plus-remainder convention (started 2026-08-11) and no source screenshot exists to break it down further, so left as a single unattributed entry." },
  { date: "2026-07-25", distance: 5.19, note: "Backfilled 2026-08-18 — same situation as Jul 24: no dedicated tracked walk on file, this is the day's total Fitbit distance from stepsData." },
  {
    date: "2026-07-26",
    name: "Tacos del Barrio → Doughnut Plant (Sunset Park)",
    distance: 3.92,             // mi, Strava (authoritative)
    duration: 80.52,            // minutes
    avgPace: 20.52,             // min/mi
    elevationGain: 187,         // ft
    maxElevation: 177,          // ft
    steps: 7584,
    calories: 684,              // active cal, Strava
    caloriesTotal: 919,         // total cal, Fitbit
    avgHR: 133,                 // bpm, Fitbit
    hrZones: {
      vigorous: { pct: 73 },
      moderate: { pct: 26 }
    },
    cardioLoad: 106,
    zoneMin: 133,
    note: "Strava start 1:26 PM, Fitbit started 3 min late at 1:29 PM — Strava distance is authoritative. Vigorous HR from Sunset Park hills."
  },
  { date: "2026-07-26", name: "Remainder of day's Fitbit distance", distance: 6.37, note: "Backfilled 2026-08-11 — fills the gap between the Tacos del Barrio walk (3.92mi) and the day's total Fitbit distance (10.29mi from stepsData). Per Bobby's clarification, this total distance is NOT reduced for the Prospect Park run that also happened this day — the Walks chart's daily total is meant to be the full day's distance traveled, independent of the separate Strava/Runs chart." },
  { date: "2026-07-27", distance: 1.97, duration: 43.55, pace: 22.03, elevation: 26 },
  { date: "2026-07-27", name: "Evening walk (auto-detected)", distance: 0.67, duration: 26, pace: 38.8, elevation: 0, note: "Fitbit auto-detected, 6:04 PM" },
  { date: "2026-07-27", name: "Remainder of day's Fitbit distance", distance: 2.50, note: "Backfilled 2026-08-11 — fills the gap between the two tracked walks above (2.64mi combined) and the day's total Fitbit distance (5.14mi from stepsData)." },
  { date: "2026-07-29", distance: 1.58, duration: 35, pace: 22.15 },
  { date: "2026-07-29", name: "Remainder of day's Fitbit distance", distance: 4.12, note: "Backfilled 2026-08-11 — fills the gap between the tracked walk above (1.58mi) and the day's total Fitbit distance (5.7mi from stepsData)." },
  { date: "2026-07-30", distance: 0.74, duration: 17, pace: 22.97 },
  { date: "2026-07-30", name: "Remainder of day's Fitbit distance", distance: 6.73, note: "Backfilled 2026-08-11 — fills the gap between the tracked walk above (0.74mi) and the day's total Fitbit distance (7.47mi from stepsData)." },
  { date: "2026-07-31", distance: 1.44, duration: 29, pace: 20.14 },
  { date: "2026-07-31", name: "Remainder of day's Fitbit distance", distance: 3.21, note: "Backfilled 2026-08-11 — fills the gap between the tracked walk above (1.44mi) and the day's total Fitbit distance (4.65mi from stepsData)." },
  { date: "2026-08-01", distance: 3.84, note: "No dedicated tracked walk — this is the day's total Fitbit distance (gym day)" },
  { date: "2026-08-02", distance: 2.51, note: "No dedicated tracked walk — this is the day's total Fitbit distance (fishing day)" },
  { date: "2026-08-03", distance: 3.85, note: "No dedicated tracked walk — this is the day's total Fitbit distance (desk/computer day)" },
  { date: "2026-08-04", name: "Evening walk (auto-detected)", distance: 0.77, duration: 22, note: "Fitbit auto-detected, 7:43 PM — right after the Full-Body A gym session ended (7:38 PM), likely a cooldown walk" },
  { date: "2026-08-04", name: "Remainder of day's Fitbit distance", distance: 6.99, note: "Backfilled 2026-08-11 — fills the gap between the auto-detected walk above (0.77mi) and the day's total Fitbit distance (7.76mi from stepsData), per Bobby's clarification that the Walks chart should reflect the full day's distance, not just recorded walk segments." },
  {
    date: "2026-08-05",
    name: "Lunchtime walk",
    distance: 1.56,
    duration: 34.53,      // 34:32
    pace: 22.13,          // 22'08"/mi
    steps: 3270,
    calories: 277,
    avgHR: 97,
    hrZones: {
      light: { pct: 100, min: 36 }
    },
    cardioLoad: 3,
    note: "Fitbit (Versa 4), 12:56 PM — entirely light-intensity zone"
  },
  { date: "2026-08-05", name: "Evening walk (auto-detected)", distance: 0.33, duration: 21, note: "Fitbit auto-detected, 10:15 PM — right after the Japanese restaurant dinner" },
  { date: "2026-08-05", name: "Remainder of day's Fitbit distance", distance: 5.16, note: "Backfilled 2026-08-11 — fills the gap between the two tracked walks above (1.89mi combined) and the day's total Fitbit distance (7.05mi from stepsData)." },
  { date: "2026-08-06", name: "Lunchtime walk", distance: 2.31, duration: 49, note: "Backfilled, 12:18 PM" },
  { date: "2026-08-06", name: "Remainder of day's Fitbit distance", distance: 3.39, note: "Backfilled 2026-08-11 — fills the gap between the tracked walk above (2.31mi) and the day's total Fitbit distance (5.7mi from stepsData)." },
  { date: "2026-08-07", name: "Lunchtime walk", distance: 0.97, duration: 32, note: "Fitbit, 12:45 PM" },
  { date: "2026-08-07", name: "Remainder of day's Fitbit distance", distance: 4.22, note: "Backfilled 2026-08-11 — fills the gap between the tracked walk above (0.97mi) and the day's total Fitbit distance (5.19mi from stepsData)." },
  { date: "2026-08-08", name: "Pre-workout brisk treadmill walk", distance: 0.51, duration: 9, note: "Fitbit, 12:12 PM — warm-up before the Full-Body B gym session" },
  { date: "2026-08-08", name: "Post-workout brisk treadmill walk", distance: 0.56, duration: 10, note: "Fitbit, 1:51 PM — cool-down after the Full-Body B gym session" },
  { date: "2026-08-08", name: "Afternoon walk", distance: 0.54, duration: 18, note: "Fitbit auto-detected, 3:59 PM — unrelated to the gym session" },
  { date: "2026-08-08", name: "Remainder of day's Fitbit distance (provisional)", distance: 4.54, note: "Backfilled 2026-08-11 against the last known stepsData total (6.15mi), which is itself still flagged partial (\"as of 4:55 PM\") — revisit this remainder once a final Aug 8 Fitbit sync comes in." },
  { date: "2026-08-09", distance: 4.39, note: "No dedicated tracked walk — this is the day's total Fitbit distance (family day, visiting the cemetery)" },
  {
    date: "2026-08-10",
    name: "Lunchtime walk",
    distance: 2.17,
    duration: 47.38,      // 47:23
    pace: 21.85,          // 21'51"/mi
    steps: 4510,
    calories: 385,
    avgHR: 99,
    hrZones: {
      light: { pct: 95, min: 46 },
      moderate: { pct: 4, min: 2 },
      vigorous: { pct: 0, min: 0 },
      peak: { pct: 0, min: 0 }
    },
    cardioLoad: 8,
    zoneMin: 2,
    note: "Fitbit (Versa 4), 12:16 PM"
  },
  { date: "2026-08-10", name: "Remainder of day's Fitbit distance", distance: 3.30, note: "Backfilled 2026-08-11 — fills the gap between the tracked lunchtime walk above (2.17mi) and the day's total Fitbit distance (5.47mi from stepsData)." },
  { date: "2026-08-11", name: "Walk", distance: 2.05, duration: 50, note: "Fitbit, 11:54 AM" },
  { date: "2026-08-11", name: "Remainder of day's Fitbit distance", distance: 3.94, note: "Fills the gap between the tracked walk above (2.05mi) and the day's total Fitbit distance (5.99mi from stepsData)." },
  { date: "2026-08-12", distance: 5.23, note: "No dedicated tracked walk — this is the day's total Fitbit distance" },
  { date: "2026-08-13", name: "Walk", distance: 0.88, duration: 19, note: "Fitbit, 12:23 PM" },
  { date: "2026-08-13", name: "Remainder of day's Fitbit distance", distance: 4.19, note: "Fills the gap between the tracked walk above (0.88mi) and the day's total Fitbit distance (5.07mi from stepsData)." },
  { date: "2026-08-14", distance: 4.62, note: "No dedicated tracked walk — this is the day's total Fitbit distance" },
  { date: "2026-08-15", name: "Walk", distance: 0.52, duration: 29, note: "Fitbit, 3:43 PM" },
  { date: "2026-08-15", name: "Remainder of day's Fitbit distance", distance: 4.69, note: "Fills the gap between the tracked walk above (0.52mi) and the day's total Fitbit distance (5.21mi from stepsData)." },
  { date: "2026-08-16", name: "Mowed the lawn", distance: 1.22, duration: 34, note: "Fitbit auto-detected this 34-min, 1.22mi effort at 6:36 PM as an 'Outdoor Bike Ride' — Bobby confirmed he actually mowed the lawn (strenuous), not biked. Distance/duration kept as Fitbit measured them; only the activity label was wrong." },
  { date: "2026-08-16", name: "Remainder of day's Fitbit distance", distance: 4.72, note: "Fills the gap between the lawn-mowing effort above (1.22mi) and the day's total Fitbit distance (5.94mi from stepsData)." },
  { date: "2026-08-17", distance: 3, note: "No dedicated tracked activity — this is the day's total Fitbit distance. Lowest-activity day of the stretch." },
  { date: "2026-08-18", distance: 2.51, note: "No dedicated tracked walk — day's total Fitbit distance. The 55-min Home B strength session (2:28-3:24 PM) is logged separately in gymWorkoutsData; indoor strength training doesn't register a distance component here." },
  { date: "2026-08-19", distance: 2.56, note: "No dedicated tracked walk — day's total Fitbit distance. Rest day (Cardio Load 1, no workout)." },
  { date: "2026-08-20", distance: 2.39, note: "Backfilled 2026-08-24 — no dedicated tracked walk on file, this is the day's total Fitbit distance. Bacon-burger dinner at Dad's. Fitbit read this as a low-activity/rest day (Cardio Load 3), but Bobby did do a Home C dumbbell session (11:25 AM-12:20 PM) that Fitbit failed to auto-detect — see gymWorkoutsData." },
  { date: "2026-08-21", distance: 3.43, note: "Backfilled 2026-08-24 — no dedicated tracked walk on file, this is the day's total Fitbit distance." },
  { date: "2026-08-22", distance: 6.36, note: "Backfilled 2026-08-24 — no dedicated tracked walk on file, this is the day's total Fitbit distance." },
  { date: "2026-08-23", name: "Walk", distance: 0.46, duration: 24, note: "Backfilled 2026-08-24 — Fitbit, 4:11 PM" },
  { date: "2026-08-23", name: "Remainder of day's Fitbit distance", distance: 3.55, note: "Backfilled 2026-08-24 — fills the gap between the tracked walk above (0.46mi) and the day's total Fitbit distance (4.01mi from stepsData). Flight-home day to NYC." },
  { date: "2026-08-24", name: "Walk", distance: 1.83, duration: 37, note: "Fitbit (Versa 4), 12:14 PM — 36:53, avg pace 20'07\"/mi, avg HR 93 bpm (100% Light zone, 38 min), Cardio Load 2, 3,760 steps, 304 cal." },
  { date: "2026-08-24", name: "Remainder of day's Fitbit distance", distance: 3.21, note: "Fills the gap between the tracked walk above (1.83mi) and the day's total Fitbit distance (5.04mi from stepsData, final EOD numbers)." },
  { date: "2026-08-25", distance: 4.28, note: "No dedicated tracked walk on file — this is the day's total Fitbit distance (final EOD numbers). Includes the Pilates class (6:39 PM, 369 cal, 1h05m — logged separately in gymWorkoutsData/events), which doesn't register a distance component here." },
  {
    date: "2026-08-26",
    name: "Lifetime Gym (Battery Park) → Gai Chicken & Rice (Fulton St)",
    distance: 0.78,
    duration: 30.57,           // minutes (30:34)
    avgPace: 39.05,             // min/mi (39'03")
    steps: 1638,
    calories: 236,
    avgHR: 110,                 // bpm
    hrZones: {
      moderate: { min: 29, pct: 90 },
      light: { min: 3, pct: 9 }
    },
    cardioLoad: 12,
    zoneMin: 28,
    note: "Fitbit (Versa 4), 7:33-8:04 PM — walk from Lifetime Gym Battery Park to Gai Chicken & Rice on Fulton St for dinner, right after the treadmill cool-down (see runsData)."
  },
  { date: "2026-08-26", name: "Remainder of day's Fitbit distance", distance: 5.58, note: "Fills the gap between the tracked walk above (0.78mi) and the day's total Fitbit distance (6.36mi from stepsData, final EOD numbers). Per the standing rule, this is NOT reduced for the two treadmill runs also logged this day (see runsData) — the Walks chart's daily total is the full day's distance traveled, independent of the Runs chart." },
  { date: "2026-08-27", name: "Walk", distance: 0.6, duration: 21, note: "Fitbit, 6:00 PM." },
  { date: "2026-08-27", name: "Remainder of day's Fitbit distance", distance: 3.44, note: "Fills the gap between the tracked walk above (0.6mi) and the day's total Fitbit distance (4.04mi from stepsData, final EOD numbers)." },
  {
    date: "2026-08-28",
    name: "Likely Lifetime Gym (Battery Park) → Gai Chicken & Rice (Fulton St)",
    distance: 0.69,
    duration: 27.88,           // minutes (27:53)
    avgPace: 40.38,             // min/mi (40'23")
    steps: 1441,
    calories: 158,
    avgHR: 98,                  // bpm
    cardioLoad: 5,
    zoneMin: 10,
    note: "Fitbit (Versa 4), 7:43-8:11 PM. Timing and distance closely match the Aug 26 gym-to-dinner walk (7:33-8:04 PM, 0.78mi) and the Full-Body A session ended at 7:35 PM this day — very likely the same Lifetime Gym → Gai Chicken & Rice route, but not explicitly confirmed like Aug 26 was, so the name is qualified as \"Likely.\""
  },
  { date: "2026-08-28", name: "Remainder of day's Fitbit distance", distance: 5.91, note: "Fills the gap between the tracked walk above (0.69mi) and the day's total Fitbit distance (6.6mi from stepsData, final EOD numbers)." },
  { date: "2026-08-30", name: "Walk", distance: 0.33, duration: 21, note: "Fitbit, 8:16 PM. ~63.6 min/mi pace, notably slower than the usual walk pace logged — likely a leisurely walk rather than an exercise-paced one." },
  { date: "2026-08-30", name: "Remainder of day's Fitbit distance", distance: 1.88, note: "Fills the gap between the tracked walk above (0.33mi) and the day's total Fitbit distance (2.21mi from stepsData, final EOD numbers)." },
  { date: "2026-08-31", name: "Walk to Lifetime Gym (pre-workout)", distance: 0.65, duration: 27, note: "Fitbit, 3:43 PM — walking to the gym before today's Full-Body B session, per Bobby." },
  {
    date: "2026-08-31",
    name: "Treadmill Warm-Up Walk (Lifetime Gym, pre-workout)",
    distance: 0.55,
    movingTime: "10:08",
    avgPace: "18:35",        // per mi
    calories: 89,
    avgHR: 96,               // bpm
    hrZones: {
      peak: { min: 0, pct: 0 },
      vigorous: { min: 0, pct: 0 },
      moderate: { min: 0, pct: 0 },
      light: { min: 11, pct: 100 }
    },
    cardioLoad: 1,
    note: "Fitbit (Versa 4), 4:17 PM — warm-up treadmill walk before today's Full-Body B session, per Bobby. 1,126 steps, entirely in the Light HR zone."
  },
  {
    date: "2026-08-31",
    name: "Treadmill Incline Walk (Lifetime Gym, post-workout)",
    distance: 1.59,
    movingTime: "29:46",
    avgPace: "18:46",        // per mi
    calories: 346,
    avgHR: 132,              // bpm
    hrZones: {
      peak: { min: 0, pct: 0 },
      vigorous: { min: 23, pct: 74 },
      moderate: { min: 8, pct: 25 },
      light: { min: 0, pct: 0 }
    },
    cardioLoad: 40,
    zoneMin: 52,
    note: "Fitbit (Versa 4), 5:51 PM — closing incline walk after today's Full-Body B session, per Bobby's own description. Fitbit auto-labeled this activity \"Treadmill run,\" but it was walking (incline-driven HR, not running pace) — 18'46\"/mi average pace confirms it, so logged here in Walks rather than Runs despite Fitbit's label. 3,274 steps, mostly Vigorous zone (74%) from the incline grade rather than speed. No day-total Fitbit distance yet for 2026-08-31 (day in progress) — no remainder entry across the day's 3 walksData entries until EOD numbers come in."
  },
  { date: "2026-08-31", name: "Lifetime Gym (Battery Park) → Gai Chicken & Rice (Fulton St)", distance: 0.73, duration: 28, note: "Fitbit, 6:35 PM · 0.73 mi · 28 min — walk from Lifetime Gym Battery Park to Gai Chicken & Rice on Fulton St for dinner, right after the post-workout treadmill incline walk. Same route pattern as the Aug 26 (0.78mi) and Aug 28 (\"Likely\", 0.73mi) gym-to-dinner walks; timing lines up with the Gai Roasted Chicken Bowl dinner logged at 7:03 PM." },
  { date: "2026-08-31", name: "Remainder of day's Fitbit distance", distance: 3.45, note: "Fills the gap between the day's 4 tracked walksData entries (0.65 + 0.55 + 1.59 + 0.73 = 3.52mi) and the day's total Fitbit distance (6.97mi from stepsData)." },
  { date: "2026-09-01", name: "Walk", distance: 1.39, duration: 38, note: "Fitbit, 5:00 PM · 1.39 mi · 38 min." },
  { date: "2026-09-01", name: "Remainder of day's Fitbit distance", distance: 3.31, note: "Fills the gap between the day's 1 tracked walksData entry (1.39mi) and the day's total Fitbit distance (4.7mi from stepsData)." },
  { date: "2026-09-02", name: "Walk", distance: 0.62, duration: 26, note: "Fitbit, 12:08 PM · 0.62 mi · 26 min." },
  { date: "2026-09-02", name: "Walk", distance: 0.83, duration: 32, note: "Fitbit, 1:30 PM · 0.83 mi · 32 min." },
  { date: "2026-09-02", name: "Walk", distance: 1.02, duration: 37, note: "Fitbit, 2:04 PM · 1.02 mi · 37 min." },
  { date: "2026-09-02", name: "Treadmill warm-up walk", distance: 0.52, duration: 9, note: "Fitbit, 6:07 PM · 0.52 mi · 9 min — Fitbit auto-labeled this \"Treadmill run,\" but per Bobby it was a warm-up walk right before the Full-Body B gym session (started 6:18 PM, see gymWorkoutsData). Logged here in walksData rather than runsData to match how Bobby actually did it." },
  { date: "2026-09-02", name: "Treadmill cool-down walk", distance: 0.62, duration: 16, note: "Fitbit, 7:26 PM · 0.62 mi · 16 min — Fitbit auto-labeled this \"Treadmill run\" too, but per Bobby it was a cool-down walk right after the Full-Body B session ended (7:24 PM). Logged here in walksData rather than runsData to match how Bobby actually did it." },
  { date: "2026-09-02", name: "Lifetime Gym (Battery Park) → Gai Chicken & Rice (Fulton St)", distance: 0.71, duration: 17, note: "Fitbit, 7:45 PM · 0.71 mi · 17 min. Timing lines up with the Gai Roasted Chicken Bowl dinner logged at 8:06 PM — same route pattern as the Aug 26/28/31 gym-to-dinner walks." },
  { date: "2026-09-02", name: "Remainder of day's Fitbit distance", distance: 4.12, note: "Fills the gap between the day's 6 tracked walksData entries (0.62 + 0.83 + 1.02 + 0.52 + 0.62 + 0.71 = 4.32mi) and the day's total Fitbit distance (8.44mi from stepsData)." },
  { date: "2026-09-03", name: "Walk", distance: 1.2, duration: 44, note: "Fitbit, 11:32 AM · 1.2 mi · 44 min." },
  { date: "2026-09-03", name: "Remainder of day's Fitbit distance", distance: 3.18, note: "Fills the gap between the day's 1 tracked walksData entry (1.2mi) and the day's total Fitbit distance (4.38mi from stepsData)." },
  { date: "2026-09-04", name: "Walk", distance: 2.31, duration: 52, note: "Fitbit, 12:21 PM · 2.31 mi · 52 min." },
  { date: "2026-09-04", name: "Remainder of day's Fitbit distance", distance: 4.76, note: "Fills the gap between the day's 1 tracked walksData entry (2.31mi) and the day's total Fitbit distance (7.07mi from stepsData)." },
  { date: "2026-09-05", name: "Remainder of day's Fitbit distance", distance: 3.39, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (3.39mi from stepsData)." },
  { date: "2026-09-06", name: "Remainder of day's Fitbit distance", distance: 4.61, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (4.61mi from stepsData)." },
  { date: "2026-09-07", name: "Remainder of day's Fitbit distance", distance: 3.98, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (3.98mi from stepsData)." },
  { date: "2026-09-08", name: "Walk", distance: 2.21, duration: 51, note: "Fitbit, 2:07 PM · 2.21 mi · 51 min." },
  { date: "2026-09-08", name: "Remainder of day's Fitbit distance", distance: 4.29, note: "Fills the gap between the day's 1 tracked walksData entry (2.21mi) and the day's total Fitbit distance (6.5mi from stepsData)." },
  { date: "2026-09-09", name: "Walk", distance: 0.71, duration: 31, note: "Fitbit, 6:42 PM · 0.71 mi · 31 min." },
  { date: "2026-09-09", name: "Remainder of day's Fitbit distance", distance: 4.64, note: "Fills the gap between the day's 1 tracked walksData entry (0.71mi) and the day's total Fitbit distance (5.35mi from stepsData)." },
  { date: "2026-09-10", name: "Walk", distance: 0.87, duration: 33, note: "Fitbit, 7:24 PM · 0.87 mi · 33 min." },
  { date: "2026-09-10", name: "Remainder of day's Fitbit distance", distance: 5.50, note: "Fills the gap between the day's 1 tracked walksData entry (0.87mi) and the day's total Fitbit distance (6.37mi from stepsData)." },
  { date: "2026-09-11", name: "Remainder of day's Fitbit distance", distance: 3.17, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (3.17mi from stepsData)." },
  { date: "2026-09-12", name: "Treadmill warm-up walk", distance: 0.56, duration: 10, note: "Fitbit (Versa 4), 12:12 PM — 10:18, avg pace 18'15\"/mi, avg HR 120 bpm (46% Vigorous, 46% Moderate, 7% Light), Cardio Load 10, 1,156 steps, 106 cal. Fitbit auto-labeled this \"Treadmill run,\" but per Bobby it was a warm-up walk right before his strength training session at Lifetime Gym (following the 10:31 AM Pilates class — see events). Logged here in walksData rather than runsData to match how Bobby actually did it." },
  { date: "2026-09-12", name: "Treadmill incline walk", distance: 1.02, duration: 19, note: "Fitbit (Versa 4), 1:57 PM — 18:59, avg pace 18'32\"/mi, avg HR 132 bpm (71% Vigorous, 28% Moderate, 0% Light), Cardio Load 28, 2,138 steps, 233 cal. Fitbit auto-labeled this \"Treadmill run\" too, but per Bobby it was a brisk inclined walk right after the Full-Body C gym session (ended 1:49 PM, see gymWorkoutsData). Logged here in walksData rather than runsData to match how Bobby actually did it." },
  { date: "2026-09-12", name: "Walk", distance: 0.79, duration: 31, note: "Fitbit, 2:21 PM · 0.79 mi · 31 min." },
  { date: "2026-09-12", name: "Walk", distance: 0.63, duration: 26, note: "Fitbit, 3:46 PM · 0.63 mi · 26 min." },
  { date: "2026-09-12", name: "Remainder of day's Fitbit distance", distance: 3.57, note: "Fills the gap between the day's 4 tracked walksData entries (0.56 warm-up + 1.02 + 0.79 + 0.63 = 3.00mi total) and the day's total Fitbit distance (6.57mi from stepsData) — corrected 2026-09-15 after a verification script caught the original 4.13mi figure missing the pre-existing 0.56mi warm-up walk entry. A big day overall between Pilates, the gym, and general movement." },
  { date: "2026-09-13", name: "Remainder of day's Fitbit distance", distance: 3.62, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (3.62mi from stepsData), the fishing trip day." },
  { date: "2026-09-14", name: "Walk", distance: 0.65, duration: 32, note: "Fitbit, 1:12 PM · 0.65 mi · 32 min — backfilled from a Sep 15 screenshot labeled 'Yesterday'." },
  { date: "2026-09-14", name: "Remainder of day's Fitbit distance", distance: 4.19, note: "Fills the gap between the day's 1 tracked walksData entry (0.65mi) and the day's total Fitbit distance (4.84mi from stepsData)." },
  { date: "2026-09-15", name: "Treadmill warm-up walk", distance: 0.65, duration: 12, note: "Fitbit (Versa 4), 5:57 PM, 12 min 5 sec — pre-workout warm-up before Bobby's Tuesday gym session (gym session itself not yet logged — see gymWorkoutsData). Avg pace 18'29\"/mi, avg HR 99 bpm (61% Light/8m, 38% Moderate/5m, 0% Vigorous, 0% Peak), Cardio Load 4, Zone Min 4, 1,340 steps, 102 cal. Fitbit auto-labeled this 'Treadmill run,' but the pace is walking speed, so logged here in walksData rather than runsData to match how Bobby actually did it — full detail pulled directly from the Fitbit activity record 2026-09-17." },
  { date: "2026-09-15", name: "Remainder of day's Fitbit distance", distance: 4.59, note: "Fills the gap between the day's 1 tracked walksData entry (0.65mi) and the day's total Fitbit distance (5.24mi from stepsData)." },
  { date: "2026-09-16", name: "Walk", distance: 0.63, duration: 23, note: "Fitbit, 5:31 PM · 0.63 mi · 23 min — backfilled from a Sep 17 screenshot labeled 'Yesterday'." },
  { date: "2026-09-16", name: "Remainder of day's Fitbit distance", distance: 4.72, note: "Fills the gap between the day's 1 tracked walksData entry (0.63mi) and the day's total Fitbit distance (5.35mi from stepsData)." },
  { date: "2026-09-17", name: "Walk", distance: 0.61, duration: 32, note: "Fitbit, 8:00 PM · 0.61 mi · 32 min — backfilled from a Sep 20 screenshot viewing the Sep 17 date page directly." },
  { date: "2026-09-17", name: "Remainder of day's Fitbit distance", distance: 3.88, note: "Fills the gap between the day's 1 tracked walksData entry (0.61mi) and the day's total Fitbit distance (4.49mi from stepsData)." },
  { date: "2026-09-18", name: "Remainder of day's Fitbit distance", distance: 3.73, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (3.73mi from stepsData)." },
  { date: "2026-09-19", name: "Tracked walk", distance: 0.25, duration: 21, startTime: "14:54", note: "2:54 PM tracked walk via Fitbit, 0.25mi in 21 min. Backfilled from a Sep 20 screenshot labeled 'Yesterday'." },
  { date: "2026-09-19", name: "Remainder of day's Fitbit distance", distance: 5.87, note: "Untracked movement — 6.12mi total (from stepsData) minus the 0.25mi tracked walk." },
  { date: "2026-09-20", name: "Tracked walk", distance: 0.56, duration: 26, startTime: "16:04", note: "4:04 PM tracked walk via Fitbit, 0.56mi in 26 min. Backfilled from a Sep 21 screenshot labeled 'Yesterday'." },
  { date: "2026-09-20", name: "Remainder of day's Fitbit distance", distance: 5.96, note: "Untracked movement — 6.52mi total (from stepsData) minus the 0.56mi tracked walk. Most of this day's overall activity likely came from the Full-Body B gym session rather than general walking." },
  { date: "2026-09-21", name: "Remainder of day's Fitbit distance", distance: 3.69, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (3.69mi from stepsData). Quietest day of the recent stretch." },
  { date: "2026-09-23", name: "Remainder of day's Fitbit distance", distance: 3.69, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (3.69mi from stepsData), consistent with the 0 zone min reading." },
  { date: "2026-09-22", name: "Remainder of day's Fitbit distance", distance: 3.81, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (3.81mi from stepsData), apart from the evening Pilates class (see events)." },
  { date: "2026-09-24", name: "Walk", distance: 0.65, duration: 35, startTime: "13:20", note: "Fitbit, 1:20 PM · 0.65 mi · 35 min." },
  { date: "2026-09-24", name: "Remainder of day's Fitbit distance", distance: 4.97, note: "Fills the gap between the day's 1 tracked walksData entry (0.65mi) and the day's total Fitbit distance (5.62mi from stepsData)." },
  { date: "2026-09-25", name: "Walk", distance: 0.43, duration: 26, startTime: "22:40", note: "Fitbit, 10:40 PM · 0.43 mi · 26 min." },
  { date: "2026-09-25", name: "Remainder of day's Fitbit distance", distance: 5.47, note: "Fills the gap between the day's 1 tracked walksData entry (0.43mi) and the day's total Fitbit distance (5.9mi from stepsData). Most of this is the Full-Body B gym session walking around Life Time Dallas - Highland Park (see gymWorkoutsData)." },
  { date: "2026-09-26", name: "Walk", distance: 1.67, duration: 63, startTime: "20:41", note: "Fitbit, 8:41 PM · 1.67 mi · 1h3m. Longest single tracked walk of the recent stretch." },
  { date: "2026-09-26", name: "Remainder of day's Fitbit distance", distance: 3.86, note: "Fills the gap between the day's 1 tracked walksData entry (1.67mi) and the day's total Fitbit distance (5.53mi from stepsData)." },
  { date: "2026-09-27", name: "Walk", distance: 0.56, duration: 26, startTime: "13:38", note: "Fitbit, 1:38 PM · 0.56 mi · 26 min." },
  { date: "2026-09-27", name: "Remainder of day's Fitbit distance", distance: 2.89, note: "Fills the gap between the day's 1 tracked walksData entry (0.56mi) and the day's total Fitbit distance (3.45mi from stepsData)." },
  { date: "2026-09-28", name: "Walk", distance: 0.42, duration: 22, startTime: "19:59", note: "Fitbit, 7:59 PM · 0.42 mi · 22 min." },
  { date: "2026-09-28", name: "Remainder of day's Fitbit distance", distance: 8.06, note: "Fills the gap between the day's 1 tracked walksData entry (0.42mi) and the day's total Fitbit distance (8.48mi from stepsData)." },
  { date: "2026-09-29", name: "Remainder of day's Fitbit distance", distance: 5.38, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (5.38mi from stepsData), apart from the evening Pilates class (see events)." },
  { date: "2026-09-30", name: "Remainder of day's Fitbit distance", distance: 7.52, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (7.52mi from stepsData), the highest of the recent stretch, all at zero zone minutes (sustained lower-intensity movement rather than a single tracked walk)." },
  { date: "2026-10-01", name: "Walk", distance: 0.47, duration: 24, startTime: "22:28", note: "Fitbit, 10:28 PM · 0.47 mi · 24 min." },
  { date: "2026-10-01", name: "Remainder of day's Fitbit distance", distance: 4.56, note: "Fills the gap between the day's 1 tracked walksData entry (0.47mi) and the day's total Fitbit distance (5.03mi from stepsData)." },
  { date: "2026-10-02", name: "Walk", distance: 0.73, duration: 28, startTime: "19:47", note: "Fitbit, 7:47 PM · 0.73 mi · 28 min — right after this day's Full-Body C gym session (see gymWorkoutsData)." },
  { date: "2026-10-02", name: "Remainder of day's Fitbit distance", distance: 4.70, note: "Fills the gap between the day's 1 tracked walksData entry (0.73mi) and the day's total Fitbit distance (5.43mi from stepsData)." },
  { date: "2026-10-03", name: "Walk", distance: 0.3, duration: 19, startTime: "16:34", note: "Fitbit, 4:34 PM · 0.3 mi · 19 min." },
  { date: "2026-10-03", name: "Remainder of day's Fitbit distance", distance: 2.26, note: "Fills the gap between the day's 1 tracked walksData entry (0.3mi) and the day's total Fitbit distance (2.56mi from stepsData)." },
  { date: "2026-10-04", name: "Walk", distance: 0.71, duration: 27, startTime: "14:50", note: "Fitbit, 2:50 PM · 0.71 mi · 27 min — right after the 2:26 PM treadmill cool-down (see runsData). The day's remainder is in the next entry." },
  { date: "2026-10-04", name: "Remainder of day's Fitbit distance", distance: 4.68, note: "Fills the gap between the day's 1 tracked walksData entry (0.71mi) and the day's total Fitbit distance (5.39mi from stepsData). Includes the 0.86mi + 0.84mi treadmill warm-up/cool-down (see runsData) plus untracked daily movement." },
  { date: "2026-10-05", name: "Remainder of day's Fitbit distance", distance: 4.38, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (4.38mi from stepsData)." },
  { date: "2026-10-06", name: "Remainder of day's Fitbit distance", distance: 4.96, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (4.96mi from stepsData), including the untracked Pilates class (see events)." },
  { date: "2026-10-07", name: "Remainder of day's Fitbit distance", distance: 5.06, note: "No individual tracked walk shown for this day — this is the full day's Fitbit distance (5.06mi from stepsData), including the Full-Body A gym session period (see gymWorkoutsData)." },
  { date: "2026-10-08", name: "Walk", distance: 1.12, duration: 41, startTime: "17:32", note: "Fitbit, 5:32 PM · 1.12 mi · 41 min. Backfilled from an Oct 13 screenshot of the Fitbit Exercise list (week of Oct 4-10)." },
  { date: "2026-10-08", name: "Walk", distance: 0.44, duration: 13, startTime: "19:01", note: "Fitbit, 7:01 PM · 0.44 mi · 13 min." },
  { date: "2026-10-08", name: "Walk", distance: 0.26, duration: 21, startTime: "19:22", note: "Fitbit, 7:22 PM · 0.26 mi · 21 min." },
  { date: "2026-10-08", name: "Treadmill run (Fitbit-detected)", distance: 0.17, duration: 75, startTime: "22:45", note: "Fitbit labeled this a Treadmill run: 10:45 PM · 0.17 mi · 1h 15m. The distance is tiny for the duration, so this may be a misdetected activity (what it actually was is unconfirmed)." },
  { date: "2026-10-08", name: "Remainder of day's Fitbit distance", distance: 4.0, note: "Fills the gap between the day's 4 tracked walksData entries (1.99mi, including the 0.17mi Fitbit-labeled treadmill run) and the day's total Fitbit distance (5.99mi from stepsData)." },
  { date: "2026-10-09", name: "Walk", distance: 0.8, duration: 33, startTime: "18:01", note: "Fitbit, 6:01 PM · 0.8 mi · 33 min. Backfilled from an Oct 13 screenshot of the Fitbit Exercise list." },
  { date: "2026-10-09", name: "Remainder of day's Fitbit distance", distance: 3.96, note: "Fills the gap between the day's 1 tracked walksData entry (0.8mi) and the day's total Fitbit distance (4.76mi from stepsData)." },
  { date: "2026-10-10", name: "Walk", distance: 0.71, duration: 30, startTime: "18:51", note: "Fitbit, 6:51 PM · 0.71 mi · 30 min. Backfilled from an Oct 13 screenshot of the Fitbit Exercise list." },
  { date: "2026-10-10", name: "Remainder of day's Fitbit distance", distance: 4.59, note: "Fills the gap between the day's 1 tracked walksData entry (0.71mi) and the day's total Fitbit distance (5.3mi from stepsData)." },
  { date: "2026-10-11", name: "Walk", distance: 0.69, duration: 28, startTime: "16:26", note: "Fitbit, 4:26 PM · 0.69 mi · 28 min. Backfilled from an Oct 13 screenshot viewing the Oct 11 date page directly." },
  { date: "2026-10-11", name: "Remainder of day's Fitbit distance", distance: 6.79, note: "Fills the gap between the day's 1 tracked walksData entry (0.69mi) and the day's total Fitbit distance (7.48mi from stepsData)." },
  { date: "2026-10-12", name: "Walk", distance: 1.12, duration: 23, startTime: "13:37", note: "Fitbit, 1:37 PM · 1.12 mi · 23 min. Backfilled from an Oct 13 screenshot labeled 'Yesterday'." },
  { date: "2026-10-12", name: "Remainder of day's Fitbit distance", distance: 3.43, note: "Fills the gap between the day's 1 tracked walksData entry (1.12mi) and the day's total Fitbit distance (4.55mi from stepsData)." },
  { date: "2026-10-13", name: "Walk", distance: 0.78, duration: 24, startTime: "13:52", note: "Fitbit, 1:52 PM · 0.78 mi · 24 min. Backfilled from an Oct 15 screenshot viewing the Oct 13 date page directly." },
  { date: "2026-10-13", name: "Remainder of day's Fitbit distance", distance: 5.12, note: "Fills the gap between the day's 1 tracked walksData entry (0.78mi) and the day's total Fitbit distance (5.9mi from stepsData, shown to 1 decimal)." },
  { date: "2026-10-14", name: "Walk", distance: 0.66, duration: 22, startTime: "18:21", note: "Fitbit, 6:21 PM · 0.66 mi · 22 min. Backfilled from an Oct 15 screenshot labeled 'Yesterday'." },
  { date: "2026-10-14", name: "Remainder of day's Fitbit distance", distance: 3.78, note: "Fills the gap between the day's 1 tracked walksData entry (0.66mi) and the day's total Fitbit distance (4.44mi from stepsData)." },
  { date: "2026-10-15", name: "Walk", distance: 0.41, duration: 21, startTime: "19:42", note: "Fitbit, 7:42 PM · 0.41 mi · 21 min — shortly after the Full-Body B session ended at 7:35 PM. Backfilled from an Oct 16 screenshot labeled 'Yesterday'." },
  { date: "2026-10-15", name: "Remainder of day's Fitbit distance", distance: 5.04, note: "Fills the gap between the day's 1 tracked walksData entry (0.41mi) and the day's total Fitbit distance (5.45mi from stepsData). Includes the 1.31mi treadmill walk logged in runsData (6:01 PM) plus the gym session and untracked movement." },
  { date: "2026-10-16", name: "Remainder of day's Fitbit distance", distance: 5.07, note: "No tracked walks in walksData for this day (no exercise was logged on Fitbit), so this is the whole day's Fitbit distance (5.07mi from stepsData), all untracked movement." },
  { date: "2026-10-17", name: "Walk", distance: 0.38, duration: 21, startTime: "14:05", note: "Fitbit, 2:05 PM · 0.38 mi · 21 min — shortly after the Full-Body A session ended at 2:00 PM. Backfilled from an Oct 19 screenshot of the Fitbit Exercise list." },
  { date: "2026-10-17", name: "Remainder of day's Fitbit distance", distance: 5.81, note: "Fills the gap between the day's 1 tracked walksData entry (0.38mi) and the day's total Fitbit distance (6.19mi from stepsData). Includes the 0.56mi treadmill warm-up in runsData (12:39 PM) plus the Pilates class, the gym session and untracked movement." },
  { date: "2026-10-18", name: "Remainder of day's Fitbit distance", distance: 4.09, note: "No tracked walks in walksData for this day (no exercise was logged on Fitbit), so this is the whole day's Fitbit distance (4.09mi from stepsData), all untracked movement." },
  { date: "2026-11-29", name: "Remainder of day's Fitbit distance", distance: 10.2, note: "Sun Nov 29: whole-day Fitbit distance from the Google Health Distance list screen (week of Nov 29-Dec 5) on 2026-12-14. No tracked walk or run was reported, so the full day total is logged here to reconcile with the daily steps entry." },
  { date: "2026-11-30", name: "Remainder of day's Fitbit distance", distance: 5.09, note: "Mon Nov 30: whole-day Fitbit distance from the Google Health Distance list screen (week of Nov 29-Dec 5) on 2026-12-14. No tracked walk or run was reported, so the full day total is logged here to reconcile with the daily steps entry." },
  { date: "2026-12-01", name: "Remainder of day's Fitbit distance", distance: 6.05, note: "Tue Dec 1: whole-day Fitbit distance from the Google Health Distance list screen (week of Nov 29-Dec 5) on 2026-12-14. No tracked walk or run was reported, so the full day total is logged here to reconcile with the daily steps entry." },
  { date: "2026-12-02", name: "Remainder of day's Fitbit distance", distance: 6.72, note: "Wed Dec 2: whole-day Fitbit distance from the Google Health Distance list screen (week of Nov 29-Dec 5) on 2026-12-14. No tracked walk or run was reported, so the full day total is logged here to reconcile with the daily steps entry." },
  { date: "2026-12-03", name: "Remainder of day's Fitbit distance", distance: 4.38, note: "Thu Dec 3: whole-day Fitbit distance from the Google Health Distance list screen (week of Nov 29-Dec 5) on 2026-12-14. No tracked walk or run was reported, so the full day total is logged here to reconcile with the daily steps entry." },
  { date: "2026-12-04", name: "Remainder of day's Fitbit distance", distance: 3.5, note: "Fri Dec 4: whole-day Fitbit distance from the Google Health Distance list screen (week of Nov 29-Dec 5) on 2026-12-14. No tracked walk or run was reported, so the full day total is logged here to reconcile with the daily steps entry." },
  { date: "2026-12-05", name: "Remainder of day's Fitbit distance", distance: 5.69, note: "Sat Dec 5: whole-day Fitbit distance from the Google Health Distance list screen (week of Nov 29-Dec 5) on 2026-12-14. No tracked walk or run was reported, so the full day total is logged here to reconcile with the daily steps entry." },
  { date: "2026-12-06", name: "Remainder of day's Fitbit distance", distance: 13.16, note: "Whole-day distance from the Distance screen (13.16mi), logged as one entry because no separate tracked walk or run distance was provided. Bobby confirmed this is the day's total for the daily distance graph. Includes the run of over 5 miles mentioned in his Dec 6 gym note, but the split between the run and other activity is unknown." },
  { date: "2026-12-07", name: "Remainder of day's Fitbit distance", distance: 5.53, note: "No tracked walks or runs were reported for this day, so this is the whole day's distance from the Distance screen (5.53mi), all untracked." },
  { date: "2026-12-08", name: "Remainder of day's Fitbit distance", distance: 5.35, note: "No tracked walks or runs were reported for this day, so this is the whole day's distance from the Distance screen (5.35mi), all untracked." },
  { date: "2026-12-09", name: "Remainder of day's Fitbit distance", distance: 3.25, note: "No tracked walks or runs were reported for this day, so this is the whole day's distance from the Distance screen (3.25mi), all untracked." },
  { date: "2026-12-10", name: "Remainder of day's Fitbit distance", distance: 3.72, note: "No tracked walks or runs were reported for this day, so this is the whole day's distance from the Distance screen (3.72mi), all untracked." },
  { date: "2026-12-11", name: "Remainder of day's Fitbit distance", distance: 5.56, note: "No tracked walks or runs were reported for this day, so this is the whole day's distance from the Distance screen (5.56mi), all untracked." },
  { date: "2026-12-12", name: "Remainder of day's Fitbit distance", distance: 5.23, note: "No tracked walks or runs were reported for this day, so this is the whole day's distance from the Distance screen (5.23mi), all untracked." },
  { date: "2026-12-13", name: "Remainder of day's Fitbit distance", distance: 6.54, note: "No tracked walks or runs were reported for this day, so this is the whole day's distance from the Distance screen (6.54mi), all untracked." }
];

// Gym workout sessions. One entry per session; exercises listed in order performed.
// Weight in lbs. Plank/timed exercises use duration (seconds) instead of weight.
const gymWorkoutsData = [
  {
    date: "2026-08-01",
    gym: "Gym",
    label: "Day 1",
    startTime: "08:35",
    endTime: "09:34",
    duration: 59,           // minutes
    exercises: [
      {
        name: "Machine Chest Press",
        sets: [
          { reps: 12, weight: 60 },
          { reps: 12, weight: 70 },
          { reps: 12, weight: 80 }
        ]
      },
      {
        name: "Lat Pulldown (Technogym Vertical Traction)",
        sets: [
          { reps: 12, weight: 90 },
          { reps: 12, weight: 100 },
          { reps: 12, weight: 110 }
        ]
      },
      {
        name: "Seated Cable Row (Technogym Low Row)",
        sets: [
          { reps: 12, weight: 90 },
          { reps: 12, weight: 100 },
          { reps: 12, weight: 100 }
        ]
      },
      {
        name: "Leg Press",
        sets: [
          { reps: 20, weight: 140 },
          { reps: 20, weight: 160 },
          { reps: 20, weight: 160 }
        ],
        note: "Prescribed 3×12; went to 20 reps — weight was light"
      },
      {
        name: "Romanian Deadlift",
        equipment: "barbell",
        sets: [
          { reps: 12, weight: 45, note: "bare bar" },
          { reps: 12, weight: 65, note: "bar + 20 lbs" },
          { reps: 12, weight: 85, note: "bar + 40 lbs" }
        ]
      },
      {
        name: "Forearm Plank",
        sets: [
          { duration: 45 },   // seconds
          { duration: 45 },
          { duration: 50 }
        ]
      }
    ],
    note: "First gym session. Fitbit auto-detected this as \"Strength training\" 8:35 AM · 1h8m · 252 cal — slightly longer/lower-cal than the manually logged 59 min, likely includes a few minutes of setup/cooldown Fitbit kept tracking."
  },
  {
    date: "2026-08-04",
    gym: "Gym",
    label: "Full-Body A",
    startTime: "18:08",
    endTime: "19:38",
    duration: 90,           // minutes
    exercises: [
      {
        name: "Incline Chest Press",
        feel: "Just right",
        sets: [
          { reps: 15, weight: 20 },
          { reps: 15, weight: 20 },
          { reps: 12, weight: 20 }
        ]
      },
      {
        name: "Lat Pulldown",
        feel: "Just right",
        sets: [
          { reps: 10, weight: 100 },
          { reps: 15, weight: 100 },
          { reps: 15, weight: 110 }
        ]
      },
      {
        name: "Leg Press",
        feel: "Just right",
        sets: [
          { reps: 15, weight: 140 },
          { reps: 15, weight: 160 },
          { reps: 15, weight: 180 }
        ]
      },
      {
        name: "Lateral Raises",
        feel: "Just right",
        sets: [
          { reps: 10, weight: 10 },
          { reps: 15, weight: 10 },
          { reps: 10, weight: 15 }
        ]
      },
      {
        name: "Dumbbell Flat Bench Fly",
        feel: "Hard",
        sets: [
          { reps: 12, weight: 20 },
          { reps: 15, weight: 20 },
          { reps: 10, weight: 25 }
        ]
      },
      {
        name: "Forearm Plank",
        feel: "Just right",
        sets: [
          { duration: 60 },
          { duration: 60 },
          { duration: 60 }
        ]
      }
    ],
    note: "10 min brisk treadmill walk warm-up at the start, 5 min of an ~11 min/mile treadmill run at the end (bookending the strength work below — not separately GPS-tracked, so not logged in walksData/runsData; captured here as session context instead). Logged via the interactive Full-Body A guide (workout_guides/2026-08-03-full-body-a-guide.html) and synced through JSONBin — the first session to go through the guide end-to-end since the credentials were wired up. Start/end time/duration added from Fitbit (guide itself doesn't capture session timing, only exercise/set data). Fitbit auto-detected the whole session as \"Strength training\" 6:08 PM · 1h30m · 460 cal · avg HR 99bpm · Cardio Load 19 · 21 zone min (81% light, 14% moderate, 4% vigorous, 0% peak)."
  },
  {
    date: "2026-08-08",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "12:12",
    endTime: "14:01",
    duration: 109,           // minutes
    exercises: [
      {
        name: "Seated Shoulder Press",
        feel: "Just right",
        sets: [
          { reps: 12, weight: 15 },
          { reps: 12, weight: 20 },
          { reps: 12, weight: 20 }
        ]
      },
      {
        name: "Seated Cable Row",
        feel: "Just right",
        sets: [
          { reps: 12, weight: 90 },
          { reps: 12, weight: 100 },
          { reps: 12, weight: 120 }
        ]
      },
      {
        name: "Romanian Deadlift",
        feel: "Just right",
        sets: [
          { reps: 12, weight: 95 },
          { reps: 12, weight: 95 },
          { reps: 10, weight: 115 }
        ]
      },
      {
        name: "Rear Delt Fly",
        feel: "Just right",
        sets: [
          { reps: 12, weight: 10 },
          { reps: 12, weight: 10 },
          { reps: 12, weight: 15 }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        feel: "",
        sets: [
          { reps: 12, weight: 60 },
          { reps: 12, weight: 70 },
          { reps: 7, weight: 80, note: "dropped to 7 reps, weight felt heavy" }
        ]
      },
      {
        name: "Forearm Plank",
        feel: "Just right",
        sets: [
          { duration: 60 },
          { duration: 60 },
          { duration: 60 }
        ]
      }
    ],
    note: "First session logged against the Full-Body B guide (workout_guides/2026-08-03-full-body-b-guide.html), synced through JSONBin. Preceded by a 51-min Pilates class (10:32 AM, 110 cal per Fitbit) earlier the same morning. Bracketed by two Fitbit-detected brisk walks — 10-min warm-up (12:12 PM, 0.51 mi/9 min) and 10-min cool-down (1:51 PM, 0.56 mi/10 min) — used here for start/end time since Fitbit didn't auto-detect a separate \"Strength training\" block this session (guide itself doesn't capture session timing). Actual lifting time between the two walks runs a bit under Bobby's own \"couple hours\" estimate. A separate, unrelated 18-min walk logged later at 3:59 PM (0.54 mi) is filed in walksData, not counted as part of this session."
  },
  {
    date: "2026-08-15",
    gym: "Home",
    label: "Home A",
    startTime: "10:37",
    endTime: "11:12",
    duration: 35,           // minutes
    exercises: [
      {
        name: "Dumbbell Floor Press",
        feel: "Easy",
        sets: [
          { reps: 15, weight: 15 },
          { reps: 20, weight: 15 },
          { reps: 20, weight: 15 }
        ],
        note: "Hit the top of the 15-20 rep range on 2 of 3 sets already, rated Easy — per the guide's own progression note, ready to add a 4th set next session."
      },
      {
        name: "Bent-Over Two-Arm Row",
        feel: "Just right",
        sets: [
          { reps: 20, weight: 15 },
          { reps: 20, weight: 15 },
          { reps: 20, weight: 15 }
        ],
        note: "Topped out all 3 sets at 20 reps, rated Just right — also close to ready for a 4th set."
      },
      {
        name: "Goblet Squat",
        feel: "Hard",
        sets: [
          { reps: 15, weight: 15 },
          { reps: 15, weight: null },
          { reps: 15, weight: null }
        ],
        note: "Bottom of the 15-20 rep range and rated Hard. Weight field was only filled in on set 1 in the guide app — left as null for sets 2-3 exactly as logged rather than assumed, though the same single 15lb dumbbell is the only option for this move so it's a safe bet all 3 sets used it."
      },
      {
        name: "Dumbbell Lateral Raise",
        feel: "Hard",
        sets: [
          { reps: 10, weight: 15 },
          { reps: 10, weight: 15 },
          { reps: 10, weight: 15 }
        ],
        note: "Missed the 15-20 rep target by a wide margin (10/10/10) and still rated Hard — isolation laterals fatigue much faster than presses/rows at 15lb. Worth lowering this exercise's rep target rather than expecting him to grind up to 15-20."
      },
      {
        name: "Push-Up",
        feel: "Hard",
        sets: [
          { reps: 10, weight: null },
          { reps: 10, weight: null },
          { reps: 10, weight: null }
        ],
        note: "Modified for an old snowboarding wrist injury — done on knees, varied hand angle, and used the dumbbells as handles to keep the wrist straight instead of bending back."
      },
      {
        name: "Forearm Plank",
        feel: "Just right",
        sets: [
          { duration: 60 },
          { duration: 45 },
          { duration: 45 }
        ]
      }
    ],
    note: "First session logged against the new Home A guide (workout_guides/2026-08-13-home-a-guide.html), Bobby's first home dumbbell workout, synced through JSONBin. This entry predates the 2026-08-15 per-set-feel/notes schema split (see the top-of-file schema comment) — feel is exercise-level here, not per-set, since the guide only had the old end-of-exercise picker at the time this was logged. A near-empty accidental save (14:38 EDT, one field filled in) landed in the JSONBin queue about 34 minutes before this real entry (15:12 EDT) — discarded rather than merged, since it wasn't a real second session."
  },
  {
    date: "2026-08-18",
    gym: "Home",
    label: "Home B",
    startTime: "14:28",
    endTime: "15:24",
    duration: 56,           // minutes — Fitbit-detected "Strength training" block, 2:28-3:24 PM, spans both attempts (see note)
    exercises: [
      {
        name: "Standing Dumbbell Overhead Press",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: null },
          { reps: 15, weight: 15, feel: null },
          { reps: 15, weight: 15, feel: null }
        ]
      },
      {
        name: "Renegade Row",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: null },
          { reps: 15, weight: 15, feel: null },
          { reps: 20, weight: 15, feel: null }
        ]
      },
      {
        name: "Dumbbell Romanian Deadlift",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: null },
          { reps: 15, weight: 15, feel: null },
          { reps: 15, weight: 15, feel: null }
        ]
      },
      {
        name: "Dumbbell Rear Delt Fly",
        note: "",
        sets: [
          { reps: 10, weight: 15, feel: null },
          { reps: 10, weight: 15, feel: null },
          { reps: 15, weight: 15, feel: null }
        ]
      },
      {
        name: "Push-Up",
        note: "Modified for an old snowboarding wrist injury — done on knees, varied hand angle, used the dumbbells as handles to keep the wrist straight. Tough set overall.",
        sets: [
          { reps: 10, weight: null, feel: "Hard" },
          { reps: 10, weight: null, feel: "Hard" },
          { reps: 12, weight: null, feel: "Hard" }
        ]
      },
      {
        name: "Side Plank",
        note: "I got mixed up and did regular planks. I'll stick with regular planks this time around.",
        sets: [
          { duration: 60, feel: "Just right" },
          { duration: 45, feel: "Just right" },
          { duration: 61, feel: "Hard" }
        ]
      }
    ],
    note: "Session against the Home B guide (workout_guides/2026-08-13-home-b-guide.html) got interrupted mid-workout — Bobby's mobile browser back button wiped an in-progress attempt on the second-to-last exercise. Confirmed via the JSONBin pending queue that nothing from that first attempt was ever saved: the app only writes to JSONBin when Save Session is tapped, no autosave, so the lost data is genuinely unrecoverable. He restarted the guide fresh and, in that second session, actually logged Push-Up and Side Plank for real (synced through JSONBin, saved 2026-08-18T19:22:06Z / 3:22 PM EDT). Reps/weight for the other four exercises (Overhead Press, Renegade Row, Romanian Deadlift, Rear Delt Fly) came from Bobby's memory of the original attempt, added by hand rather than through the app — no feel rating given for those sets, so left null rather than guessed. Start/end time and duration above are from Fitbit's own 'Strength training' auto-detect (2:28-3:24 PM, 55m51s), which ran as one continuous block covering both attempts since Bobby never stopped moving between them — more reliable here than the app's own timestamps, which only reflect the second attempt. Fitbit also logged: Cardio Load 36, 56 zone min, 418 cal burned, avg HR 117 bpm (84% Moderate, 8% Vigorous, 7% Light)."
  },
  {
    date: "2026-08-20",
    gym: "Home",
    label: "Home C",
    startTime: "11:25",
    endTime: "12:20",
    duration: 55,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Push-Up",
        note: "Done on knees to take pressure off the right wrist (2018 snowboarding injury, same modification as other push-up sets in this log).",
        sets: [
          { reps: 10, weight: null, feel: "Just right" },
          { reps: 10, weight: null, feel: "Just right" },
          { reps: 10, weight: null, feel: "Hard" }
        ]
      },
      {
        name: "One-Arm Dumbbell Row (Kickstand Stance)",
        note: "",
        sets: [
          { reps: 20, weight: 15, feel: null },
          { reps: 20, weight: 15, feel: null },
          { reps: 20, weight: 15, feel: null }
        ]
      },
      {
        name: "Dumbbell Reverse Lunge",
        note: "2x 15lb dumbbells, one per hand — 30lb logged as the combined total, not per-dumbbell.",
        sets: [
          { reps: 10, weight: 30, feel: "Just right" },
          { reps: 10, weight: 30, feel: null },
          { reps: 10, weight: 30, feel: null }
        ]
      },
      {
        name: "Dumbbell Bicep Curl",
        note: "Rotating-grip variation — palms faced behind him at the bottom, rotating 180° through the curl so palms faced behind him again at the top (not a standard fixed-grip curl).",
        sets: [
          { reps: 20, weight: 15, feel: null },
          { reps: 20, weight: 15, feel: null },
          { reps: 20, weight: 15, feel: null }
        ]
      },
      {
        name: "Dumbbell Overhead Tricep Extension",
        note: "",
        sets: [
          { reps: 20, weight: 15, feel: null },
          { reps: 20, weight: 15, feel: null },
          { reps: 20, weight: 15, feel: null }
        ]
      },
      {
        name: "Forearm Plank",
        note: "",
        sets: [
          { duration: 60, feel: null },
          { duration: 60, feel: null },
          { duration: 60, feel: null }
        ]
      }
    ],
    note: "Session against the Home C guide (workout_guides/2026-08-13-home-c-guide.html), synced through JSONBin — startedAt 2026-08-20T15:25:03Z, endedAt 2026-08-20T16:20:21Z (11:25 AM-12:20 PM EDT, ~55 min). This directly contradicts the Aug 20 Fitbit backfill elsewhere in this log (stepsData/events say Cardio Load 3, 5 zone min, 'Rest day — no workout') — confirmed with Bobby 2026-08-26 that the workout did happen; Fitbit simply failed to auto-detect the session. Per Bobby: JSONBin (the app's own logged sessions) is the source of truth for workouts, Fitbit is supplemental. The stepsData/events 'rest day' language is stale and should be read in that light."
  },
  {
    date: "2026-08-26",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: "18:09",
    endTime: "19:15",
    duration: 66,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 15, weight: 100, feel: "Just right" },
          { reps: 15, weight: 100, feel: "Just right" },
          { reps: 15, weight: 110, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 12, weight: 140, feel: "Just right" },
          { reps: 12, weight: 160, feel: "Just right" },
          { reps: 12, weight: 180, feel: "Just right" }
        ]
      },
      {
        name: "Leg Extension (substituted for Leg Curl)",
        note: "Leg Curl machine was out of service at the gym — substituted Leg Extension for this session only.",
        sets: [
          { reps: 12, weight: 60, feel: "Just right" },
          { reps: 12, weight: 60, feel: "Just right" },
          { reps: 12, weight: 70, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "Last set was noticeably tougher — first 10 reps fine, last 5 took real work.",
        sets: [
          { reps: 10, weight: 15, feel: "Just right" },
          { reps: 12, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Hard" }
        ]
      },
      {
        name: "Dumbbell Flat Bench Fly",
        note: "Tried 2 variations this session: weights pressed together, pumped straight up/down from center of sternum; and a wide-arc 'tree hug' motion. Bobby wants the guide's pec/back accessory slot restructured around these two variants going forward (see WORKFLOW.md follow-up).",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" }
        ]
      },
      {
        name: "Plank Shoulder Taps",
        note: "Guide bug flagged: this exercise showed a weight input, but planks don't use weight. Logged manually as 60 sec x 3 sets per Bobby's report; guide needs to switch this to a duration/hold field like the other plank variations.",
        sets: [
          { duration: 60, feel: null },
          { duration: 60, feel: null },
          { duration: 60, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body C guide (workout_guides/2026-08-03-full-body-c-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-08-26T22:08:55Z, endedAt 2026-08-26T23:14:54Z (6:09-7:15 PM EDT, ~66 min). First gym session against Full-Body C. Went straight to Gai Chicken & Rice for dinner afterward. Supplemental Fitbit \"Strength training\" auto-log: started late again (6:22 PM vs. the actual 6:09 PM start, missing roughly the first 13 min), ran 6:22-7:14 PM (52 min 28 sec logged). Cardio Load 16, 24 zone min (0 peak, 0 vigorous, 25 min/47% moderate, 28 min/52% light), 266 cal, avg HR 105 bpm. Per the JSONBin-over-Fitbit convention above, the JSONBin session (66 min, 6:09-7:15 PM) is the authoritative record — Fitbit's shorter window is a partial capture, not a correction."
  },
  {
    date: "2026-08-28",
    gym: "Lifetime Gym",
    label: "Full-Body A",
    startTime: "18:38",
    endTime: "19:35",
    duration: 56,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 12, weight: 20, feel: "Just right" },
          { reps: 12, weight: 20, feel: "Just right" },
          { reps: 12, weight: 25, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "My left lat was cramping a little at the 7th rep.",
        sets: [
          { reps: 12, weight: 100, feel: "Just right" },
          { reps: 12, weight: 100, feel: "Just right" },
          { reps: 12, weight: 110, feel: null }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 15, weight: 140, feel: "Just right" },
          { reps: 15, weight: 160, feel: "Just right" },
          { reps: 15, weight: 180, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 12, weight: 10, feel: "Just right" },
          { reps: 12, weight: 15, feel: "Just right" },
          { reps: 12, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Close Pump",
        note: "Let's add another rep here for the next work out",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" }
        ]
      },
      {
        name: "Forearm Plank",
        note: "I skipped this. Had to get going.",
        sets: [
          { duration: null, feel: null },
          { duration: null, feel: null },
          { duration: null, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body A guide (workout_guides/2026-08-03-full-body-a-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-08-28T22:38:48Z, endedAt 2026-08-28T23:35:17Z (6:38-7:35 PM EDT, ~56 min). Lat Pulldown: left lat cramped slightly around rep 7 on the second working set. Dumbbell Fly — Close Pump: Bobby wants to add a rep next time this exercise comes up. Forearm Plank skipped entirely — had to leave. Went to Gai Chicken & Rice for dinner afterward (roasted chicken over rice bowl, logged separately). Supplemental Fitbit \"Strength training\" auto-log: started close to on-time this round (6:43 PM vs. the actual 6:38 PM start, only ~5 min late), ran 6:43-7:41 PM (57 min 54 sec logged). Cardio Load 5, 2 zone min (0% peak, 0% vigorous, 1%/1 min moderate, 98%/58 min light), 229 cal, avg HR 93 bpm — notably lower intensity than the Aug 26 session's Fitbit read (16 Cardio Load, 24 zone min, 266 cal, 105 bpm avg), consistent with skipping the plank work this time. Per the JSONBin-over-Fitbit convention above, the JSONBin session (56 min, 6:38-7:35 PM) is the authoritative record."
  },
  {
    date: "2026-08-31",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "16:27",
    endTime: "17:49",
    duration: 82,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "Instead of an \"other\" field; let's just have all the weights in a list from 10lbs to 200lbs in 5lbs increments. Much cleaner.",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 40, feel: "Hard" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "",
        sets: [
          { reps: 15, weight: 90, feel: "Just right" },
          { reps: 15, weight: 100, feel: "Just right" },
          { reps: 10, weight: 110, feel: "Hard" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "",
        sets: [
          { reps: 12, weight: 94, feel: "Just right" },
          { reps: 12, weight: 94, feel: "Just right" },
          { reps: 12, weight: 94, feel: null }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "I'm still not sure my form is ok on this. Let's find better ways to illustrate it.",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 20, weight: 20, feel: null }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 12, weight: 70, feel: "Just right" },
          { reps: 12, weight: 70, feel: "Just right" },
          { reps: 12, weight: 80, feel: "Hard" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "I like this exercise. Let's think of more exercises that challenge my core and stability",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide (workout_guides/2026-08-03-full-body-b-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-08-31T20:27:30.749Z, endedAt 2026-08-31T21:49:28.013Z (4:27-5:49 PM EDT, ~82 min). First run of the Half-Kneeling DB Anti-Rotation Press swap (replaced Cable Pallof Press earlier today since Lifetime has no cable/functional-trainer equipment) — Bobby liked it and wants more core/stability exercise options. No Forearm Plank in this session; it's not part of the current Full-Body B guide (only Full-Body A's guide includes it), unchanged from the Aug 8 version of this guide. Bracketed by a walk to the gym (3:43 PM), a treadmill warm-up walk (4:17 PM), and a closing treadmill incline walk (5:51 PM, Fitbit auto-labeled it \"Treadmill run\" but Bobby confirmed it was an incline walk) — all three in walksData; timing lines up cleanly with this session's actual 4:27-5:49 PM window. vs. the last Full-Body B session (Aug 8): Seated Cable Row and Romanian Deadlift both landed slightly lower on the final set (110 lb/Hard vs. 120 lb/Just right; 94 lb flat vs. building to 115 lb) — worth keeping an eye on but not necessarily meaningful from one session. Rear Delt Fly and Flat/Machine Chest Press both improved (15 reps @ up to 20 lb vs. 12 reps @ up to 15 lb; a full 12 reps @ 80 lb this time vs. dropping to 7 reps @ 80 lb \"felt heavy\" on Aug 8). Seated Shoulder Press jumped from a 20 lb top set (Aug 8) to a 40 lb top set at 15 reps (Hard) — a large jump in three weeks; worth double-checking with Bobby that 40 was the intended weight and not a mis-tap, especially given his own note above about wanting a cleaner weight-selection list instead of the current 'other' field. No supplemental Fitbit \"Strength training\" auto-log screenshot sent for this one yet."
  },
  {
    date: "2026-09-02",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "18:18",
    endTime: "19:24",
    duration: 66,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "",
        sets: [
          { reps: 12, weight: 30, feel: "Just right" },
          { reps: 12, weight: 30, feel: "Just right" },
          { reps: 12, weight: 40, feel: "Hard" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "",
        sets: [
          { reps: 15, weight: 90, feel: "Just right" },
          { reps: 12, weight: 110, feel: "Just right" },
          { reps: 12, weight: 115, feel: "Hard" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "These starting numbers are incorrect. The bars were occupied so I substituted with 2 40lbs weights per hand.",
        sets: [
          { reps: 12, weight: 80, feel: "Just right" },
          { reps: 12, weight: 80, feel: "Just right" },
          { reps: 12, weight: 80, feel: null }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "",
        sets: [
          { reps: 12, weight: 15, feel: "Just right" },
          { reps: 12, weight: 20, feel: "Just right" },
          { reps: 12, weight: 20, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 12, weight: 60, feel: "Just right" },
          { reps: 12, weight: 70, feel: "Just right" },
          { reps: 12, weight: 80, feel: "Hard" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide (workout_guides/2026-08-03-full-body-b-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-09-02T22:18:13.739Z, endedAt 2026-09-02T23:24:06.057Z (6:18-7:24 PM EDT, ~66 min). Went to Gai Chicken & Rice for dinner afterward (Gai Roasted Chicken Bowl, logged separately at 8:06 PM — timing lines up with the ~40 min gap after this session ended). Romanian Deadlift: the guide's suggested starting numbers were wrong for this session — the barbells were occupied, so Bobby substituted 2x40lb dumbbells per hand (80lb total), which is why this reads lower than the Aug 31 session's 94lb; not a real strength regression, just an equipment substitution. vs. the Aug 31 session (previous Full-Body B): Seated Cable Row's top set moved up (115 lb/Hard vs. 110 lb/Hard) and Half-Kneeling DB Anti-Rotation Press is now a clean 20 lb across all 3 sets (up from starting at 15 lb) — real progress on both. Seated Shoulder Press and Flat/Machine Chest Press held the same top weight (40 lb and 80 lb respectively) but dropped from 15 to 12 reps on some sets — worth watching, though a single session isn't enough to call it a trend. No supplemental Fitbit \"Strength training\" auto-log screenshot sent for this one yet."
  },
  {
    date: "2026-09-04",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: null,
    endTime: "19:14",
    duration: null,          // no startedAt captured this session, so duration can't be computed — see session note
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: null },
          { reps: 15, weight: 20, feel: null },
          { reps: 15, weight: 25, feel: null }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 12, weight: 100, feel: null },
          { reps: 12, weight: 110, feel: null },
          { reps: 12, weight: 115, feel: null }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 15, weight: 140, feel: null },
          { reps: 15, weight: 160, feel: null },
          { reps: 15, weight: 180, feel: null }
        ]
      },
      {
        name: "Leg Curl",
        note: "",
        sets: [
          { reps: 15, weight: 60, feel: null },
          { reps: 20, weight: 70, feel: null },
          { reps: 15, weight: 80, feel: null }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 10, feel: null },
          { reps: 12, weight: 20, feel: null },
          { reps: 12, weight: 20, feel: null }
        ]
      },
      {
        name: "Dumbbell Fly — Close Pump",
        note: "I did 3 sets of these",
        sets: [
          { reps: 15, weight: 20, feel: null },
          { reps: 15, weight: 25, feel: null },
          { reps: 15, weight: 25, feel: null }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: null },
          { reps: 15, weight: 20, feel: null }
        ]
      },
      {
        name: "Plank Shoulder Taps",
        note: "",
        sets: [
          { duration: null, feel: null },
          { duration: null, feel: null },
          { duration: null, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body C guide (workout_guides/2026-08-03-full-body-c-guide.html) at Lifetime Gym, synced through JSONBin — no startedAt captured this time, endedAt 2026-09-04T23:14:52.419Z (7:14 PM EDT). Session duration unknown since no start time was logged. Dumbbell Fly — Close Pump: Bobby's note says he did 3 sets, but only 2 sets synced through the app (guide only had 2 set slots for this exercise at the time) — the 3rd set (15@25) was added here per Bobby confirming it matched the 2nd set. Plank Shoulder Taps: all 3 sets came through blank (no duration or feel) with no note — unclear whether this was skipped or just not logged; flagged for Bobby to confirm. Feel wasn't filled in for any set this session (all null) — every other field synced normally." },
  {
    date: "2026-09-08",
    gym: "Lifetime Gym",
    label: "Full-Body A",
    startTime: "18:15",
    endTime: "19:22",
    duration: 67,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 12, weight: 100, feel: "Just right" },
          { reps: 12, weight: 105, feel: "Just right" },
          { reps: 12, weight: 110, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 12, weight: 140, feel: "Just right" },
          { reps: 15, weight: 160, feel: "Just right" },
          { reps: 15, weight: 180, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 10, weight: 10, feel: "Easy" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Close Pump",
        note: "Let's add one more rep to this k w",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: null }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "Let's add a 3rd. I did 3 sets of 12 of 20lbs",
        sets: [
          { reps: 12, weight: 20, feel: null },
          { reps: 12, weight: 20, feel: null },
          { reps: 12, weight: 20, feel: null }
        ]
      },
      {
        name: "Forearm Plank",
        note: "",
        sets: [
          { duration: null, feel: null },
          { duration: null, feel: null },
          { duration: null, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body A guide (workout_guides/2026-08-03-full-body-a-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-09-08T22:15:11.128Z, endedAt 2026-09-08T23:22:07.079Z (6:15-7:22 PM EDT, ~67 min). Dumbbell Fly — Wide Arc: Bobby's note said he did 3 sets of 12 reps at 20 lb — the guide only synced 2 sets, so the 3rd set (12@20) was added here from the note text, matching the pattern of the first 2. Dumbbell Fly — Close Pump: note reads \"Let's add one more rep to this k w\" — Bobby clarified this meant taking the exercise from 2 sets to 3 (the guide now has 3 set slots for Close Pump and Wide Arc, per build_workout_guide_pages.py). Forearm Plank: all 3 sets came through blank (no duration or feel) with no note — unclear whether this was skipped or just not logged; flagged for Bobby to confirm. vs. the Sep 4 Full-Body C session: Incline Chest Press moved up to a clean 25 lb across all 3 sets (up from 20/20/25), and Lat Pulldown/Leg Press both held their top weights — real progress across the board this session."
  },
  {
    date: "2026-09-10",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "18:10",
    endTime: "19:18",
    duration: 69,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "",
        sets: [
          { reps: 12, weight: 40, feel: "Just right" },
          { reps: 12, weight: 40, feel: "Just right" },
          { reps: 12, weight: 40, feel: "Hard" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "",
        sets: [
          { reps: 15, weight: 90, feel: "Just right" },
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 115, feel: "Hard" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "I was able to get a bar rack this time so I went heavy again",
        sets: [
          { reps: 12, weight: 95, feel: "Just right" },
          { reps: 12, weight: 95, feel: "Just right" },
          { reps: 10, weight: 115, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "I didn't do these while seated on a chair. I did them on an angled bench laying chest first. I've seen it done like this in the gym and online.",
        sets: [
          { reps: 12, weight: 15, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 60, feel: "Just right" },
          { reps: 12, weight: 70, feel: "Just right" },
          { reps: 15, weight: 80, feel: "Hard" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide (workout_guides/2026-08-03-full-body-b-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-09-10T22:10:09.062Z, endedAt 2026-09-10T23:18:48.397Z (6:10-7:18 PM EDT, ~69 min). Rear Delt Fly: Bobby swapped the prescribed seated/machine version for an incline-bench chest-supported dumbbell fly instead, per his note — form cue and photo may be worth revisiting to match how he's actually doing it. 3rd set's rep count came through null in the app — Bobby confirmed it matched the 2nd set (15 reps @ 20 lb), filled in here. Otherwise a clean, fully-logged session — Romanian Deadlift went heavier (up to 115 lb) now that a bar rack was free."
  },
  {
    date: "2026-09-12",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: "12:28",
    endTime: "13:49",
    duration: 82,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 16, weight: 25, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 15, weight: 100, feel: "Just right" },
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 110, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 15, weight: 140, feel: "Just right" },
          { reps: 15, weight: 160, feel: "Just right" },
          { reps: 15, weight: 180, feel: "Just right" }
        ]
      },
      {
        name: "Leg Curl",
        note: "",
        sets: [
          { reps: 15, weight: 60, feel: "Just right" },
          { reps: 15, weight: 70, feel: "Just right" },
          { reps: 15, weight: 80, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 10, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Hard" },
          { reps: 15, weight: 15, feel: "Hard" }
        ]
      },
      {
        name: "Dumbbell Fly — Close Pump",
        note: "This weight is per hand",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" }
        ]
      },
      {
        name: "Plank Shoulder Taps",
        note: "I did Pilates today full of robust core workouts so I'll skip this to wrap things up quicker.",
        sets: [
          { duration: null, feel: null },
          { duration: null, feel: null },
          { duration: null, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body C guide (workout_guides/2026-08-03-full-body-c-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-09-12T16:28:20.015Z, endedAt 2026-09-12T17:49:55.364Z (12:28-1:49 PM EDT, ~82 min). Preceded by a 10:31 AM Pilates class and a treadmill warm-up walk (see events/walksData) — Bobby intentionally skipped Plank Shoulder Taps since Pilates already covered core work and he wanted to wrap up faster. Dumbbell Fly — Close Pump: Bobby clarified the logged weight is per hand (not combined), worth keeping in mind when comparing to earlier sessions where this wasn't specified. Clean, fully-logged session otherwise, with a clear 3-set structure across every exercise — Leg Press and Leg Curl both built cleanly across all 3 sets, Lateral Raises hit Hard on the last two sets."
  },
  {
    date: "2026-09-15",
    gym: "Lifetime Gym",
    label: "Full-Body A",
    startTime: "18:19",
    endTime: "19:28",
    duration: 69,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 10, weight: 30, feel: "Hard" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "The last set started good but the pinch happened in my back muscles. Are those the lats?",
        sets: [
          { reps: 15, weight: 100, feel: "Easy" },
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Hard" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 15, weight: 140, feel: "Easy" },
          { reps: 15, weight: 160, feel: "Just right" },
          { reps: 15, weight: 180, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "The first set was a pair of 12lbs weights because that's all I could find available. At the end of the weight range let's add a custom option where I can add my own weight.",
        sets: [
          { reps: 15, weight: 12, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Hard" },
          { reps: 15, weight: 15, feel: "Hard" }
        ]
      },
      {
        name: "Dumbbell Fly — Close Pump",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Hard" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Hard" }
        ]
      },
      {
        name: "Forearm Plank",
        note: "",
        sets: [
          { duration: 60, feel: "Just right" },
          { duration: 60, feel: "Just right" },
          { duration: 65, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body A guide (workout_guides/2026-08-03-full-body-a-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-09-15T22:19:57.974Z, endedAt 2026-09-15T23:28:56.659Z (6:19-7:28 PM EDT, ~69 min). Preceded by a 5:57 PM pre-workout treadmill warm-up walk (0.65mi, 12 min — see walksData). A tougher session than Sept 12's Full-Body C — Incline Chest Press and Lat Pulldown both dropped to Hard on the last set (up from Easy on the first), and Lateral Raises hit Hard on the last two sets same as last time. Lateral Raises set 1: raw JSONBin weight was null because the dropdown only offers 10-200 lb in 5 lb steps with no custom-entry option — Bobby's note said it was a pair of 12 lb dumbbells (the only ones available), so that's what's logged here instead of leaving it blank. Bobby also asked in the Lat Pulldown note whether the pinch he felt on the last set was in his lats — worth following up on directly rather than just noting it here."
  },
  {
    date: "2026-09-20",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "11:40",
    endTime: "12:50",
    duration: 70,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "",
        sets: [
          { reps: 12, weight: 50, feel: "Hard" },
          { reps: 12, weight: 50, feel: "Hard" },
          { reps: 10, weight: 50, feel: "Hard" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "Did this one first due to availability",
        sets: [
          { reps: 15, weight: 100, feel: "Just right" },
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 12, weight: 120, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "The bar was 15kg instead of the usual 20kg, which accounts for the odd numbers.",
        sets: [
          { reps: 12, weight: 83, feel: "Easy" },
          { reps: 12, weight: 103, feel: "Just right" },
          { reps: 12, weight: 103, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "Did a modified version again — chest supported on an incline bench, pulling up from there, instead of the seated version. Bobby prefers this variant and asked to make it the standard going forward (raised the same swap on Sept 10 too).",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 20, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 60, feel: "Easy" },
          { reps: 15, weight: 70, feel: "Just right" },
          { reps: 15, weight: 80, feel: "Hard" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide (workout_guides/2026-08-03-full-body-b-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-09-20T15:40:57.435Z, endedAt 2026-09-20T16:50:45.266Z (11:40 AM-12:50 PM EDT, ~70 min). Seated Shoulder Press held at 50 lb but hit Hard across all 3 sets, up from Sept 10's 40 lb (also Hard on the last set) — real progress, but worth watching next time to see if 50 lb needs another session or two to stop being an all-Hard weight. Seated Cable Row and Romanian Deadlift both moved up cleanly from Sept 10 (110→120 lb top set; 95/95/115 lb → 83/103/103 lb, though the RDL jump is partly the 15kg vs. 20kg bar per Bobby's note, so not a clean apples-to-apples strength comparison). Rear Delt Fly: this is the second session in a row (after Sept 10) where Bobby swapped the prescribed seated version for a chest-supported incline-bench version and said he prefers it — the guide itself still describes the seated version, so this is a standing request to update it, not just a one-off note. Half-Kneeling DB Anti-Rotation Press hit a new top weight (30 lb) with every set still Just right, room to keep progressing there."
  },
  {
    date: "2026-09-25",
    gym: "Life Time Dallas - Highland Park",
    label: "Full-Body B",
    startTime: "11:47",
    endTime: "13:09",
    duration: 82,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "",
        sets: [
          { reps: 15, weight: 50, feel: "Just right" },
          { reps: 12, weight: 50, feel: "Just right" },
          { reps: 10, weight: 70, feel: "Just right" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "Visiting a Lifetime Fitness in Dallas and did this on a normal cable row machine.",
        sets: [
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 140, feel: "Just right" },
          { reps: 15, weight: 170, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "",
        sets: [
          { reps: 12, weight: 95, feel: "Just right" },
          { reps: 12, weight: 95, feel: "Just right" },
          { reps: 12, weight: 95, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "",
        sets: [
          { reps: 12, weight: 22.5, feel: "Just right" },
          { reps: 12, weight: 22.5, feel: "Just right" },
          { reps: 12, weight: 22.5, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 13, weight: 70, feel: "Just right" },
          { reps: 15, weight: 85, feel: "Just right" },
          { reps: null, weight: 85, feel: null }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: null, weight: 35, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body B guide (workout_guides/2026-08-03-full-body-b-guide.html), but at Life Time Dallas - Highland Park instead of the usual Battery Park location — the free guest-access day pass Bobby arranged ahead of his Sep 23-27 Dallas trip (Airbnb with no home gym access). Synced through JSONBin — startedAt 2026-09-25T15:47:04.722Z, endedAt 2026-09-25T17:08:56.579Z (11:47 AM-1:09 PM EDT, ~82 min). Seated Shoulder Press: real progress over Sept 20 (50/50/50 lb, all Hard) — this session held 50 lb Just right for 2 sets, then a Just right 10-rep set at 70 lb. Seated Cable Row jumped a lot versus Sept 20 (110/140/170 lb vs. 100/110/120 lb) — Bobby's own note flags this was a different cable row machine at a different gym, so treat this as equipment-calibration difference between locations, not a genuine 50 lb week-over-week strength jump. Romanian Deadlift and Rear Delt Fly both steady. Two exercises have an incomplete last set in the log — Flat/Machine Chest Press and Half-Kneeling DB Anti-Rotation Press both show weight but no reps or feel recorded for set 3 — unclear whether that set happened and just wasn't logged, or was skipped outright; flagged to Bobby, unconfirmed either way."
  },
  {
    date: "2026-10-02",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: "18:27",
    endTime: "19:41",
    duration: 74,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 12, weight: 30, feel: "Just right" },
          { reps: 12, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: null, weight: 100, feel: null },
          { reps: null, weight: 110, feel: null },
          { reps: null, weight: 120, feel: null }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 15, weight: 160, feel: "Just right" },
          { reps: 15, weight: 180, feel: "Just right" },
          { reps: 15, weight: 200, feel: "Just right" }
        ]
      },
      {
        name: "Leg Curl",
        note: "",
        sets: [
          { reps: 15, weight: 60, feel: "Just right" },
          { reps: 15, weight: 70, feel: "Just right" },
          { reps: 15, weight: 80, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 12, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Close Pump",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 12, weight: 25, feel: "Hard" },
          { reps: 15, weight: 25, feel: "Just right" }
        ]
      },
      {
        name: "Suitcase Carry",
        note: "Bobby actually did 4 sets, 2 per hand (switching hands halfway) — the guide only had 3 set rows at the time, so this only captures 3 of the 4. First 2 sets were 40 lb; the 3rd/4th were both about 53 lb for 60 sec each (4th set's weight didn't make it into a field, per Bobby's note). Guide updated to 4 sets same day — see build_workout_guide_pages.py.",
        sets: [
          { duration: 60, weight: 40, feel: "Just right" },
          { duration: 60, weight: 40, feel: "Just right" },
          { duration: 60, weight: null, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body C guide (workout_guides/2026-08-03-full-body-c-guide.html) at Lifetime Gym. Synced through JSONBin — startedAt 2026-10-02T22:26:53.190Z, endedAt 2026-10-02T23:40:37.158Z (6:27-7:41 PM EDT, ~74 min). Incline Chest Press and Leg Press both progressed cleanly from the last Full-Body C session on Sept 12 — Leg Press moved up a full increment at every set (160/180/200 lb vs. 140/160/180 lb). Lat Pulldown has no reps or feel logged for any of its 3 sets, weight only (100/110/120 lb) — a bigger gap than usual, worth asking Bobby about. Suitcase Carry: per Bobby's own note he actually did 4 sets (2 per hand, switching hands halfway through), not the 3 the guide had at the time — see the exercise-level note above for the full breakdown. Bobby asked to change the guide to 4 sets going forward so each hand gets a clean 2 sets; done the same day as this merge."
  },
  {
    date: "2026-10-04",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "13:02",
    endTime: "14:24",
    duration: 81,
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "I’m working out fasted. Could that be the reason for the short numbers here?",
        sets: [
          { reps: 10, weight: 60, feel: "Hard" },
          { reps: 12, weight: 50, feel: "Hard" },
          { reps: 10, weight: 50, feel: "Hard" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "Doing this exercise again at lifetime Batterypark. The version I did in Dallas was slightly different so I was able to do more for some reason.",
        sets: [
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 130, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "",
        sets: [
          { reps: 13, weight: 95, feel: "Just right" },
          { reps: 15, weight: 95, feel: "Just right" },
          { reps: 15, weight: 95, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 70, feel: "Just right" },
          { reps: 15, weight: 80, feel: "Just right" },
          { reps: 15, weight: 85, feel: "Hard" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide (workout_guides/2026-08-03-full-body-b-guide.html) at Lifetime Gym (Battery Park, per Bobby's note). Synced through JSONBin — startedAt 2026-10-04T17:02:50.935Z, endedAt 2026-10-04T18:24:16.041Z (1:02-2:24 PM EDT, ~81 min). Trained fasted per Bobby's own note: the first meal logged this day (Gai chicken bowl) came after the gym. Compared with the last home Full-Body B on Sept 20: Seated Cable Row up 10 lb at every set (110/120/130 vs. 100/110/120) and all three sets hit 15 reps (the 3rd was 12 last time); Rear Delt Fly progressed from a flat 20 lb to 20/25/30; Flat/Machine Chest Press up 5-10 lb per set (70/80/85 vs. 60/70/80); Half-Kneeling DB Anti-Rotation Press at 35 lb across all sets (matches the Dallas session, up from 20/25/30 on Sept 20); Romanian Deadlift steadier at 95 lb with more reps (13/15/15). Seated Shoulder Press is the one lift that didn't clearly progress: 60/50/50 for 10/12/10 reps, all rated Hard, vs. 50/50/50 for 12/12/10 on Sept 20 — Bobby flagged it himself and wondered whether training fasted was the cause. Rep counts are close to last time, with a heavier opening set, so it's flat rather than a clear step back."
  },
  {
    date: "2026-10-07",
    gym: "Lifetime Gym",
    label: "Full-Body A",
    startTime: "18:06",
    endTime: "19:06",
    duration: 61,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Hard" },
          { reps: 12, weight: 30, feel: "Hard" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "I did this one sitting reversed in the seat so I could pull the weight to the front of my chest. The standard method brings the arms to far behind me.",
        sets: [
          { reps: 15, weight: 100, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 15, weight: 160, feel: "Just right" },
          { reps: 15, weight: 180, feel: "Just right" },
          { reps: 15, weight: 200, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 12, feel: "Just right" },
          { reps: 12, weight: 15, feel: "Just right" },
          { reps: 12, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 20, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body A guide (workout_guides/2026-08-03-full-body-a-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-10-07T22:06:03.637Z, endedAt 2026-10-07T23:06:47.669Z (6:06-7:06 PM EDT, ~61 min). Forearm Plank skipped on purpose: Bobby's note was \"I did Pilates yesterday so I'll skip planks today\" (Bobby confirmed Pilates was on Oct 6; the class itself isn't in events yet because its details haven't been sent). Lat Pulldown was done seated reversed to pull to the front of the chest, a modified setup rather than the standard grip/position. Versus the last Full-Body A (Sept 15): Incline Chest Press up from 25/25/30 to 30/30/30 (last set 12 reps vs 10, still Hard); Lat Pulldown 100/120/120 vs 100/110/120, all 15 reps and all Just right (Sept 15's last set was Hard); Leg Press 160/180/200 vs 140/160/180, every set Just right; Lateral Raises same weights (12/15/15) but 12 reps on the last two sets vs 15; Wide Arc Fly 20/25/25 vs 20/20/25, now all Just right. Chest-Supported Dumbbell Row (15 reps at 25 lb, Just right) replaced Close Pump Fly in this session, so there is no direct comparison. Preceded by no logged warm-up and no Fitbit-tracked treadmill session yet; Fitbit details for Oct 7 come in once the day's stats are sent."
  },
  {
    date: "2026-10-11",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: null,
    endTime: "15:54",
    duration: null,          // no startedAt captured this session, so duration can't be computed, see session note
    exercises: [
      {
        name: "Incline Chest Press",
        note: "Bobby's note: I waited 3 mins between the second and third set and the third set was a little easier. Not sure that that matters much at this point. Set 2 reps and sets 1 and 3 feel were blank in the app.",
        sets: [
          { reps: 15, weight: 30, feel: null },
          { reps: null, weight: 30, feel: "Just right" },
          { reps: 12, weight: 30, feel: null }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "Bobby's note: Sitting reversed for this one again like last time. Set 1 and 3 reps and set 2 feel were blank in the app.",
        sets: [
          { reps: null, weight: 100, feel: "Just right" },
          { reps: 15, weight: 120, feel: null },
          { reps: null, weight: 120, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "Set 2 reps and sets 1 and 3 feel were blank in the app.",
        sets: [
          { reps: 15, weight: 160, feel: null },
          { reps: null, weight: 180, feel: "Just right" },
          { reps: 15, weight: 200, feel: null }
        ]
      },
      {
        name: "Leg Curl",
        note: "",
        sets: [
          { reps: 20, weight: 60, feel: "Just right" },
          { reps: 15, weight: 70, feel: "Just right" },
          { reps: 20, weight: 80, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" }
        ]
      },
      {
        name: "Suitcase Carry",
        note: "50 lb, up from 40 lb on Oct 2 (and back to 40 lb on Oct 19).",
        sets: [
          { duration: 60, weight: 50, feel: "Just right" },
          { duration: 60, weight: 50, feel: "Just right" },
          { duration: 60, weight: 50, feel: "Just right" },
          { duration: 60, weight: 50, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body C guide (workout_guides/2026-08-03-full-body-c-guide.html) at Lifetime Gym, synced through JSONBin. startedAt was null (Start Session not tapped), endedAt 2026-10-11T19:54:33.071Z (3:54 PM EDT), so start time and duration are unknown. Five sets have blank reps (Incline Chest Press set 2, Lat Pulldown sets 1 and 3, Leg Press set 2) and several have blank feel; blanks are logged as null, not guessed. Merged as is on 2026-11-05 at Bobby's request."
  },
  {
    date: "2026-10-15",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "18:27",
    endTime: "19:35",
    duration: 68,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "60lbs is still too hard. I can do 10 reps but with difficulty. I accidentally swiped to the prior page. Let’s have the links to all these workouts open on a _blank page so there is no page to go back to.",
        sets: [
          { reps: 10, weight: 60, feel: "Hard" },
          { reps: 10, weight: 50, feel: "Just right" },
          { reps: 10, weight: 50, feel: "Just right" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "",
        sets: [
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 130, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "Weight racks were occupied. I did dumbbells. 35lbs in each hand. I feel this in my lower back as well. Is that normal?",
        sets: [
          { reps: 12, weight: 70, feel: "Just right" },
          { reps: 12, weight: 70, feel: "Just right" },
          { reps: 12, weight: 95, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "Machine was occupied. I did 2 - 30lbs weights one for each hand.",
        sets: [
          { reps: 15, weight: 60, feel: "Just right" },
          { reps: 15, weight: 60, feel: "Just right" },
          { reps: 15, weight: 60, feel: "Just right" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "I need more variation in my workouts. I don’t have any workouts that work my lats",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide (workout_guides/2026-08-03-full-body-b-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-10-15T22:27:00.020Z, endedAt 2026-10-15T23:35:24.755Z (6:27-7:35 PM EDT, ~68 min). Two equipment substitutions because stations were occupied: Romanian Deadlift was done with dumbbells (Bobby says 35 lb in each hand, which is 70 lb total for sets 1-2; set 3 was logged as 95, which doesn't match 35 per hand, so that value is unverified) and the Flat/Machine Chest Press was done as a dumbbell press with 30 lb in each hand (60 lb total as logged), so neither is directly comparable to the Oct 4 barbell/machine numbers. Versus the last Full-Body B (Oct 4): Seated Shoulder Press 60/50/50 for 10/10/10 reps vs 60/50/50 for 10/12/10, so flat on weight with 2 fewer reps on set 2 and the opening 60 lb set still Hard (Bobby says 60 is still too hard); Seated Cable Row identical at 110/120/130, all 15 reps, all Just right (no progression this time); Rear Delt Fly up 5 lb at every set (25/30/35 vs 20/25/30), all Just right; Half-Kneeling DB Anti-Rotation Press unchanged at 35 lb across all sets. Bobby's notes also flagged: a lower-back feel during the Romanian Deadlift (asked if that is normal), a request for the workout-guide links to open in a new tab so there is no previous page to swipe back to, and that the program has no lat-focused work (Lat Pulldown only appears in Full-Body A). Trained after the usual lunch, and preceded by a brisk treadmill walk at 6:01 PM that Fitbit mislabeled as a Bike ride (see runsData). The day's Fitbit totals (steps, sleep, etc.) are in stepsData and sleepData for Oct 15."
  },
  {
    date: "2026-10-17",
    gym: "Lifetime Gym",
    label: "Full-Body A",
    startTime: "12:53",
    endTime: "14:00",
    duration: 67,           // minutes — from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Hard" },
          { reps: 14, weight: 30, feel: "Hard" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 15, weight: 100, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 125, feel: "Hard" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 20, weight: 160, feel: "Just right" },
          { reps: 20, weight: 180, feel: "Just right" },
          { reps: 20, weight: 200, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body A guide (workout_guides/2026-08-03-full-body-a-guide.html) at Lifetime Gym, synced through JSONBin — startedAt 2026-10-17T16:53:01.121Z, endedAt 2026-10-17T18:00:00.494Z (12:53-2:00 PM EDT, ~67 min). Forearm Plank skipped on purpose: Bobby's note was \"I did about 50 mins of Pilates today so I'll skip this\" (the Pilates class itself is in events with only what he said so far). Versus the last Full-Body A (Oct 7): Incline Chest Press same 30/30/30 with the last set at 14 reps vs 12, feels unchanged (Just right, Hard, Hard); Lat Pulldown 100/120/125 vs 100/120/120, the last set up 5 lb and rated Hard (Oct 7's were all Just right); Leg Press same 160/180/200 but 20 reps per set vs 15, all Just right; Lateral Raises 15 lb at all three sets for 15 reps each vs 12/15/15 lb for 15/12/12 reps; Chest-Supported Dumbbell Row up 10 lb at every set (35 vs 25), all 15 reps and Just right; Wide Arc Fly 25 lb at every set vs 20/25/25, all Just right. Six of the seven guide exercises were completed with no equipment substitutions noted. Fitbit detected it as Strength training at 12:54 PM, 1h 6m, 238 cal, avg HR 95 bpm, 9 zone min, Cardio Load 10 (10 min Moderate zone, 57 min Light, 0 Vigorous or Peak). It was preceded by a 10-min treadmill warm-up at 12:39 PM (see runsData) and followed by a 21-min, 0.38 mi walk at 2:05 PM. The day's Fitbit totals are in stepsData and sleepData for Oct 17."
  },
  {
    date: "2026-10-19",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: "18:04",
    endTime: "19:19",
    duration: 75,           // minutes, from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 12, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 15, weight: 100, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 125, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 20, weight: 160, feel: "Just right" },
          { reps: 20, weight: 180, feel: "Just right" },
          { reps: 20, weight: 200, feel: "Just right" }
        ]
      },
      {
        name: "Leg Curl",
        note: "",
        sets: [
          { reps: 20, weight: 60, feel: "Just right" },
          { reps: 20, weight: 70, feel: "Just right" },
          { reps: 20, weight: 80, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" },
          { reps: 15, weight: 25, feel: "Just right" }
        ]
      },
      {
        name: "Suitcase Carry",
        note: "",
        sets: [
          { duration: 60, weight: 40, feel: "Just right" },
          { duration: 60, weight: 40, feel: "Just right" },
          { duration: 60, weight: 40, feel: "Just right" },
          { duration: 60, weight: 40, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body C guide (workout_guides/2026-08-03-full-body-c-guide.html) at Lifetime Gym, synced through JSONBin. startedAt 2026-10-19T22:04:01.773Z, endedAt 2026-10-19T23:19:22.292Z (6:04-7:19 PM EDT, ~75 min). Every set rated Just right; no exercise notes entered. Leg Press and Leg Curl moved to 20 reps on all sets (Oct 2 C was 15 reps at the same weights). Set numbers are as pulled from the bin on 2026-11-02 and are provisional until Bobby confirms. Merged 2026-11-02."
  },
  {
    date: "2026-10-23",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "18:23",
    endTime: "19:38",
    duration: 75,           // minutes, from the app's own startedAt/endedAt via JSONBin
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "",
        sets: [
          { reps: 15, weight: 55, feel: "Just right" },
          { reps: 15, weight: 55, feel: "Hard" },
          { reps: 12, weight: 55, feel: "Hard" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "",
        sets: [
          { reps: 20, weight: 110, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 130, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "",
        sets: [
          { reps: 15, weight: 95, feel: "Just right" },
          { reps: 15, weight: 95, feel: "Just right" },
          { reps: 15, weight: 95, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 16, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 60, feel: "Easy" },
          { reps: 15, weight: 70, feel: "Just right" },
          { reps: 15, weight: 80, feel: "Just right" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide (workout_guides/2026-08-03-full-body-b-guide.html) at Lifetime Gym, synced through JSONBin. startedAt 2026-10-23T22:23:08.564Z, endedAt 2026-10-23T23:38:05.538Z (6:23-7:38 PM EDT, ~75 min). No exercise notes entered, so the equipment used for Romanian Deadlift (95 lb on all 3 sets) is not recorded; Oct 15 B used 35 lb dumbbells per hand (70 lb) for the first two sets. Seated Shoulder Press 55 lb for 15/15/12 with the last two sets Hard (Oct 15: 60 x10 Hard, then 50 x10, 50 x10). Flat/Machine Chest Press went 60/70/80 (Oct 15: 60 x3). Set numbers are as pulled from the bin on 2026-11-02 and are provisional until Bobby confirms. Merged 2026-11-02."
  },
  {
    date: "2026-11-02",
    gym: "Anytime Fitness (Japan)",
    label: "Full-Body B",
    startTime: "13:56",
    endTime: "15:08",
    duration: 72,           // minutes, from the app's own startedAt/endedAt via JSONBin (Japan time, UTC+9)
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "Bobby's note: In Japan so I did 27.5 kilos on the first set, 20k on the second and third set. Logged in lb (27.5 kg = 61 lb, 20 kg = 44 lb).",
        sets: [
          { reps: 10, weight: 61, feel: "Hard" },
          { reps: 15, weight: 44, feel: "Just right" },
          { reps: 15, weight: 44, feel: "Just right" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "Bobby's note: In Japan so I did 45kg for the first set. 50kg the second set. 55kg third set. Logged in lb (99 / 110 / 121 lb).",
        sets: [
          { reps: 15, weight: 99, feel: "Just right" },
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 121, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "Bobby's note: 50kg all sets. Logged as 110 lb.",
        sets: [
          { reps: 10, weight: 110, feel: "Just right" },
          { reps: 10, weight: 110, feel: "Just right" },
          { reps: 10, weight: 110, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "Bobby's note: 12kg first set, 14kg second and third sets. Per hand (confirmed by Bobby 2026-11-05). Logged as 26 / 31 / 31 lb. Set 3 feel left blank in the app.",
        sets: [
          { reps: 12, weight: 26, feel: "Just right" },
          { reps: 12, weight: 31, feel: "Just right" },
          { reps: 15, weight: 31, feel: null }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "Bobby's note: 30kg. Logged as 66 lb.",
        sets: [
          { reps: 12, weight: 66, feel: "Just right" },
          { reps: 12, weight: 66, feel: "Just right" },
          { reps: 12, weight: 66, feel: "Hard" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "Bobby's note: 16kg. Logged as 35 lb.",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide at a local Anytime Fitness in Japan, synced through JSONBin. startedAt 2026-11-02T04:56:35.600Z, endedAt 2026-11-02T06:08:28.121Z (1:56-3:08 PM JST, ~72 min). Weights were entered as kg in the exercise notes (the app's weight fields were empty or held a prefilled value) and converted to lb at 2.20462, rounded to the nearest pound. Different gym and machines from Life Time, so treat these numbers as not directly comparable to the NYC sessions. Merged 2026-11-05."
  },
  {
    date: "2026-11-05",
    gym: "Anytime Fitness (Japan)",
    label: "Full-Body B",
    startTime: "11:10",
    endTime: "12:07",
    duration: 58,           // minutes, from the app's own startedAt/endedAt via JSONBin (Japan time, UTC+9)
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "Bobby's note: In Japan. 30kg. Logged as 66 lb.",
        sets: [
          { reps: 15, weight: 66, feel: "Just right" },
          { reps: 15, weight: 66, feel: "Hard" },
          { reps: 15, weight: 66, feel: "Hard" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "Bobby's note: In Japan 45kg first set. 57.5kg second set. 60kg second set. The 60 kg was the third set (confirmed by Bobby 2026-11-05). Logged as 99 / 127 / 132 lb.",
        sets: [
          { reps: 20, weight: 99, feel: "Easy" },
          { reps: 15, weight: 127, feel: "Just right" },
          { reps: 15, weight: 132, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "Bobby's note: 40kg first set, 50kg second and third sets. Logged as 88 / 110 / 110 lb. Set 3 feel left blank in the app.",
        sets: [
          { reps: 15, weight: 88, feel: "Just right" },
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 110, feel: null }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "Bobby's note: 16kg per hand for all sets. Logged as 35 lb.",
        sets: [
          { reps: 10, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "Bobby's note: Exercise substitution. Standing cable chest press. 12.4kg per hand. Logged as 27 lb per hand. Not comparable to the machine chest press numbers. Set 3 feel left blank in the app.",
        sets: [
          { reps: 15, weight: 27, feel: "Just right" },
          { reps: 15, weight: 27, feel: "Just right" },
          { reps: 10, weight: 27, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body B guide at a local Anytime Fitness in Japan, synced through JSONBin. startedAt 2026-11-05T02:10:13.034Z, endedAt 2026-11-05T03:07:46.011Z (11:10 AM-12:07 PM JST, ~58 min). Half-Kneeling DB Anti-Rotation Press skipped, Bobby's note: Skipped. Out of time. (The bin held the app's prefilled 35 lb with no reps; not logged.) Weights were entered as kg in the exercise notes (the app's weight fields were empty or held a prefilled value) and converted to lb at 2.20462, rounded to the nearest pound. Different gym and machines from Life Time, so treat these numbers as not directly comparable to the NYC sessions. Merged 2026-11-05."
  },
  {
    date: "2026-11-09",
    gym: "Anytime Fitness (Japan)",
    label: "Full-Body A",
    startTime: "10:55",
    endTime: "12:06",
    duration: 71,
    exercises: [
      {
        name: "Incline Chest Press",
        note: "Bobby's note: In Japan. Used 14kg dumbbells for all sets. Logged as 31 lb per hand.",
        sets: [
          { reps: 15, weight: 31, feel: "Just right" },
          { reps: 15, weight: 31, feel: "Just right" },
          { reps: 15, weight: 31, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "Bobby's note: In Japan. 50kg. Logged as 110 lb.",
        sets: [
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 110, feel: "Just right" },
          { reps: 15, weight: 110, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "Bobby's note: In Japan. 70kg. Logged as 154 lb.",
        sets: [
          { reps: 20, weight: 154, feel: "Just right" },
          { reps: 20, weight: 154, feel: "Just right" },
          { reps: 20, weight: 154, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "Bobby's note: In Japan. 7kg first set. 8kg second and third set. Logged as 15 / 18 / 18 lb.",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 18, feel: "Just right" },
          { reps: 15, weight: 18, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "Bobby's note: Modified. Used the tall cable framed machine at midlevel with a straight bar. Reached out and pulled into my stomach section. 21.25kg first set. 25kg second set. 28.75kg second set. His note said 'second set' twice; the last was set 3 (confirmed by Bobby 2026-11-17). Logged as 47 / 55 / 63 lb. Cable row variation, not comparable to the dumbbell row numbers.",
        sets: [
          { reps: 20, weight: 47, feel: "Easy" },
          { reps: 20, weight: 55, feel: "Just right" },
          { reps: 20, weight: 63, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "Bobby's note: High pulley chest fly. 10kg all sets. Logged as 22 lb per hand (10kg per hand, confirmed by Bobby 2026-11-17). Cable fly, not comparable to the dumbbell fly numbers.",
        sets: [
          { reps: 15, weight: 22, feel: "Just right" },
          { reps: 15, weight: 22, feel: "Just right" },
          { reps: 15, weight: 22, feel: "Hard" }
        ]
      }
    ],
    note: "Session against the Full-Body A guide at a local Anytime Fitness in Japan, synced through JSONBin. startedAt 2026-11-09T01:55:31.387Z, endedAt 2026-11-09T03:06:10.063Z (10:55 AM-12:06 PM JST, ~71 min). Forearm Plank skipped, Bobby's note: Skip for now. (The bin held empty sets; not logged.) Weights were entered as kg in the exercise notes (the app's weight fields were empty) and converted to lb at 2.20462, rounded to the nearest pound. Different gym and machines from Life Time, so treat these numbers as not directly comparable to the NYC sessions. Merged 2026-11-17."
  },
  {
    date: "2026-11-16",
    gym: "Lifetime Gym",
    label: "Full-Body A",
    startTime: "18:32",
    endTime: "19:22",
    duration: 50,
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 12, weight: 30, feel: "Just right" },
          { reps: 12, weight: 30, feel: "Just right" },
          { reps: 12, weight: 30, feel: "Hard" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "Bobby's note: Sat reversed on the seat to be able to pull down to my chest. Not sure why this machine is positioned this way. (He also sat reversed on Oct 11.)",
        sets: [
          { reps: 15, weight: 100, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 125, feel: "Hard" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      }
    ],
    note: "Full-Body A at Life Time, synced through JSONBin. startedAt 2026-11-16T23:32:18.728Z, endedAt 2026-11-17T00:22:02.023Z (6:32-7:22 PM EST, ~50 min). Incomplete session. Bobby's note on Chest-Supported Dumbbell Row: The gym is too crowded to continue. I'm done. Not performed: Leg Press (Bobby confirmed 2026-11-17 he didn't get to it because another person was monopolizing the machine; the bin held only the app's prefilled 160 / 180 / 200 lb with no reps). Not logged as performed: Chest-Supported Dumbbell Row (prefilled 30 / 30 / 35 lb, no reps), Dumbbell Fly Wide Arc (prefilled 25 lb, no reps), Forearm Plank (empty). Merged 2026-11-17."
  },
  {
    date: "2026-11-18",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "17:50",
    endTime: "19:08",
    duration: 78,
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "Bobby's note: I did 6 reps at 60lbs and went down to 50lbs for the remaining 6 as it was too heavy and my right elbow was clicking too much. This work out always kills my arms. Corrected by Bobby 2026-11-24: set 1 was 12 reps at 60 lb; he gassed out on set 2 at 60 lb and managed 6 reps; set 3 was 6 reps at 50 lb. (The app had logged set 2 as 10 reps at 50 lb and set 3 as 9 reps at 50 lb; his correction replaces those numbers.)",
        sets: [
          { reps: 12, weight: 60, feel: "Hard" },
          { reps: 6, weight: 60, feel: "Hard" },
          { reps: 6, weight: 50, feel: "Hard" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "",
        sets: [
          { reps: 20, weight: 100, feel: "Just right" },
          { reps: 20, weight: 120, feel: "Just right" },
          { reps: 15, weight: 130, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "",
        sets: [
          { reps: 15, weight: 94, feel: "Just right" },
          { reps: 15, weight: 94, feel: "Just right" },
          { reps: 15, weight: 94, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 70, feel: "Just right" },
          { reps: 15, weight: 75, feel: "Just right" },
          { reps: 15, weight: 75, feel: "Just right" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide at Lifetime Gym, synced through JSONBin. startedAt 2026-11-18T22:50:46.294Z, endedAt 2026-11-19T00:08:21.904Z (5:50-7:08 PM EST, ~78 min). Right elbow clicking during Seated Shoulder Press per Bobby's note. Merged 2026-11-24."
  },
  {
    date: "2026-11-23",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: "18:05",
    endTime: "19:34",
    duration: 89,
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 20, weight: 100, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 125, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 20, weight: 160, feel: "Just right" },
          { reps: 20, weight: 180, feel: "Just right" },
          { reps: 20, weight: 200, feel: "Just right" }
        ]
      },
      {
        name: "Leg Curl",
        note: "Bobby confirmed 2026-11-24 he did this (20 reps at 60 / 70 / 80 lb). The app held only the prefilled weights with no reps or feel, so feel is blank.",
        sets: [
          { reps: 20, weight: 60, feel: null },
          { reps: 20, weight: 70, feel: null },
          { reps: 20, weight: 80, feel: null }
        ]
      },
      {
        name: "Lateral Raises",
        note: "Set 3 reps were blank in the app (weight and feel were entered); Bobby confirmed 2026-11-24 it was 15 reps.",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Suitcase Carry",
        note: "",
        sets: [
          { duration: 60, weight: 40, feel: "Just right" },
          { duration: 60, weight: 40, feel: "Just right" },
          { duration: 60, weight: 40, feel: "Just right" },
          { duration: 60, weight: 40, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body C guide at Lifetime Gym, synced through JSONBin. startedAt 2026-11-23T23:05:56.400Z, endedAt 2026-11-24T00:34:46.413Z (6:05-7:34 PM EST, ~89 min). Leg Curl: the bin held only the app's prefilled 60 / 70 / 80 lb with no reps or feel; Bobby confirmed on 2026-11-24 he did 20 reps at each weight (feel not recorded). Lateral Raises set 3 reps were blank in the app; Bobby confirmed 15. Merged 2026-11-24."
  },
  {
    date: "2026-11-25",
    gym: "Lifetime Gym",
    label: "Full-Body A",
    startTime: "16:21",
    endTime: "17:49",
    duration: 88,
    exercises: [
      {
        name: "Incline Chest Press",
        note: "Bobby's note: My left elbow started to click again and I had to stop. Set 3 ended at 11 reps instead of 15.",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 11, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 20, weight: 100, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 125, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 20, weight: 160, feel: "Just right" },
          { reps: 20, weight: 180, feel: "Just right" },
          { reps: 20, weight: 200, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 12, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Forearm Plank",
        note: "",
        sets: [
          { duration: 60, feel: "Just right" },
          { duration: 60, feel: "Just right" },
          { duration: 60, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body A guide at Lifetime Gym, synced through JSONBin. startedAt 2026-11-25T21:21:34.429Z, endedAt 2026-11-25T22:49:47.992Z (4:21-5:49 PM EST, ~88 min). Left elbow clicking again during Incline Chest Press (Bobby's note); his right elbow clicked on Nov 18 during Seated Shoulder Press. Merged 2026-11-26."
  },
  {
    date: "2026-11-27",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "16:51",
    endTime: "18:23",
    duration: 92,
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "",
        sets: [
          { reps: 10, weight: 50, feel: "Just right" },
          { reps: 10, weight: 50, feel: "Just right" },
          { reps: 10, weight: 50, feel: "Just right" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "Bobby's note: Let's start the next time I do this at 120lbs.",
        sets: [
          { reps: 20, weight: 100, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 15, weight: 130, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "",
        sets: [
          { reps: 12, weight: 94, feel: "Just right" },
          { reps: 12, weight: 94, feel: "Just right" },
          { reps: 12, weight: 94, feel: "Just right" }
        ]
      },
      {
        name: "Leg Extension",
        note: "First logged Leg Extension as a standing part of Full-Body B (added to the guide 2026-11-26).",
        sets: [
          { reps: 15, weight: 50, feel: "Just right" },
          { reps: 15, weight: 50, feel: "Just right" },
          { reps: 15, weight: 50, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "",
        sets: [
          { reps: 12, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 55, feel: "Easy" },
          { reps: 15, weight: 60, feel: "Just right" },
          { reps: 15, weight: 70, feel: "Just right" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide at Lifetime Gym, synced through JSONBin. startedAt 2026-11-27T21:51:06.593Z, endedAt 2026-11-27T23:23:09.029Z (4:51-6:23 PM EST, ~92 min). Chest Press top weight was 70 lb vs 80 lb in earlier Full-Body B sessions, at 15 reps per set. Merged 2026-12-02."
  },
  {
    date: "2026-11-29",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: "10:26",
    endTime: "12:00",
    duration: 94,
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 20, weight: 115, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 12, weight: 125, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 20, weight: 160, feel: "Just right" },
          { reps: 20, weight: 180, feel: "Just right" },
          { reps: 15, weight: 200, feel: "Just right" }
        ]
      },
      {
        name: "Leg Curl",
        note: "",
        sets: [
          { reps: 20, weight: 60, feel: "Just right" },
          { reps: 20, weight: 70, feel: "Just right" },
          { reps: 15, weight: 80, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Suitcase Carry",
        note: "Bobby's note: I skipped this one this time.",
        sets: [
          { duration: null, feel: null },
          { duration: null, feel: null },
          { duration: null, feel: null },
          { duration: null, feel: null }
        ]
      },
      {
        name: "Abdominal Crunch",
        note: "Bobby's note: I really enjoy this. First logged Abdominal Crunch (added to Full-Body C 2026-11-26).",
        sets: [
          { reps: 20, weight: 40, feel: "Just right" },
          { reps: 20, weight: 50, feel: "Just right" },
          { reps: 20, weight: 60, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body C guide at Lifetime Gym, synced through JSONBin. startedAt 2026-11-29T15:26:14.700Z, endedAt 2026-11-29T17:00:25.174Z (10:26 AM-12:00 PM EST, ~94 min). Suitcase Carry skipped (the bin held 4 empty sets at a prefilled 40 lb, logged as not performed). Leg Press went through all three sets at 160/180/200 lb. Merged 2026-12-02."
  },
  {
    date: "2026-12-03",
    gym: "Lifetime Gym",
    label: "Full-Body A",
    startTime: "18:06",
    endTime: "19:29",
    duration: 83,
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 20, weight: 105, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 10, weight: 125, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "Bobby's note: My right knee was clicking most on that last rep.",
        sets: [
          { reps: 20, weight: 160, feel: "Just right" },
          { reps: 20, weight: 180, feel: "Just right" },
          { reps: 20, weight: 200, feel: "Hard" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Forearm Plank",
        note: "Bobby's note: I did the abdominal crunch machine instead of planks. Plank not performed.",
        sets: [
          { duration: null, feel: null },
          { duration: null, feel: null },
          { duration: null, feel: null }
        ]
      },
      {
        name: "Abdominal Crunch",
        note: "Bobby's note (written in the Forearm Plank slot): did the abdominal crunch machine instead of planks, 20 reps each at 50 / 60 / 70 lb. Feel not recorded. Substituted for the plank this session; not part of the Full-Body A guide.",
        sets: [
          { reps: 20, weight: 50, feel: null },
          { reps: 20, weight: 60, feel: null },
          { reps: 20, weight: 70, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body A guide at Lifetime Gym, synced through JSONBin. startedAt 2026-12-03T23:06:49.918Z, endedAt 2026-12-04T00:29:40.522Z (6:06-7:29 PM EST, ~83 min). Right knee clicking on the last Leg Press rep (Bobby's note), a different joint from the elbow clicking logged on 2026-11-18 (right) and 2026-11-25 (left); recorded as facts, not a diagnosis. Dumbbell Fly and Chest-Supported Row now have illustrations in the guide. Merged 2026-12-08."
  },
  {
    date: "2026-12-06",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: "14:19",
    endTime: "15:58",
    duration: 99,
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 13, weight: 30, feel: "Just right" },
          { reps: 12, weight: 30, feel: "Just right" },
          { reps: 12, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "Set 3 reps were blank in the app; Bobby confirmed 10 on 2026-12-08.",
        sets: [
          { reps: 20, weight: 115, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 10, weight: 125, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "Bobby's note: I had to go half as deep as I normally do because I did over 5 miles on a run.",
        sets: [
          { reps: 20, weight: 160, feel: "Hard" },
          { reps: 20, weight: 160, feel: "Hard" },
          { reps: 20, weight: 160, feel: "Hard" }
        ]
      },
      {
        name: "Leg Curl",
        note: "Set 3 was logged as 90 reps in the bin; Bobby confirmed 20 reps on 2026-12-08.",
        sets: [
          { reps: 20, weight: 60, feel: "Just right" },
          { reps: 20, weight: 70, feel: "Just right" },
          { reps: 20, weight: 80, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Suitcase Carry",
        note: "Bobby confirmed on 2026-12-08 that he skipped this (the bin held 4 empty sets at a prefilled 40 lb).",
        sets: [
          { duration: null, feel: null },
          { duration: null, feel: null },
          { duration: null, feel: null },
          { duration: null, feel: null }
        ]
      },
      {
        name: "Abdominal Crunch",
        note: "Bobby confirmed on 2026-12-08 that he skipped this (the bin held only prefilled weights 40 / 50 / 60 lb, no reps or feel).",
        sets: [
          { reps: null, weight: null, feel: null },
          { reps: null, weight: null, feel: null },
          { reps: null, weight: null, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body C guide at Lifetime Gym, synced through JSONBin. startedAt 2026-12-06T19:19:31.324Z, endedAt 2026-12-06T20:58:29.731Z (2:19-3:58 PM EST, ~99 min). Done after a run of over 5 miles: Leg Press went only half as deep as usual, stayed at 160 lb for all 3 sets and every set was tagged Hard (160 / 180 / 200 lb on 2026-12-03). Corrected values confirmed by Bobby on 2026-12-08: Lat Pulldown set 3 = 10 reps, Leg Curl set 3 = 20 reps. Suitcase Carry and Abdominal Crunch skipped. Merged 2026-12-08."
  },
  {
    date: "2026-12-08",
    gym: "Lifetime Gym",
    label: "Full-Body D",
    startTime: "18:06",
    endTime: "19:32",
    duration: 86,
    exercises: [
      {
        name: "Barbell Deadlift",
        note: "Weight confirmed by Bobby on 2026-12-08: 94 lb as logged.",
        sets: [
          { reps: 15, weight: 94, feel: "Just right" },
          { reps: 15, weight: 94, feel: "Just right" },
          { reps: 15, weight: 94, feel: "Just right" }
        ]
      },
      {
        name: "Barbell Bent-Over Row",
        note: "Weight confirmed by Bobby on 2026-12-08: 94 lb as logged.",
        sets: [
          { reps: 15, weight: 94, feel: "Just right" },
          { reps: 15, weight: 94, feel: "Just right" },
          { reps: 15, weight: 94, feel: "Just right" }
        ]
      },
      {
        name: "Plyo-Box Negative Pull-up",
        note: "Bodyweight, box-assisted negatives.",
        sets: [
          { reps: 10, weight: null, feel: "Just right" },
          { reps: 5, weight: null, feel: "Just right" },
          { reps: 5, weight: null, feel: "Just right" }
        ]
      },
      {
        name: "Neutral-Grip DB Bench Press",
        note: "Bobby's note: 30lbs per hand.",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Bulgarian Split Squat",
        note: "Bobby's note: My knees are still sore from the run on Sunday. I did it while holding to something for support. Bodyweight (0 lb), 10 reps per set.",
        sets: [
          { reps: 10, weight: 0, feel: "Just right" },
          { reps: 10, weight: 0, feel: "Just right" },
          { reps: 10, weight: 0, feel: "Just right" }
        ]
      },
      {
        name: "Seated DB Arnold Press",
        note: "Bobby's note: 20lbs per hand. Set 3 weight was blank in the app; Bobby confirmed 20 lb on 2026-12-08.",
        sets: [
          { reps: 12, weight: 20, feel: "Just right" },
          { reps: 12, weight: 20, feel: "Just right" },
          { reps: 12, weight: 20, feel: "Just right" }
        ]
      },
      {
        name: "Hanging Knee Raise",
        note: "Bodyweight.",
        sets: [
          { reps: 5, weight: null, feel: "Just right" },
          { reps: 6, weight: null, feel: "Just right" },
          { reps: 10, weight: null, feel: "Just right" }
        ]
      }
    ],
    note: "First session against the Full-Body D guide at Lifetime Gym, synced through JSONBin. startedAt 2026-12-08T23:06:25.143Z, endedAt 2026-12-09T00:32:15.919Z (6:06-7:32 PM EST, ~86 min). Deadlift and Row both done at 94 lb for 15 reps (the guide suggests 5-8 reps for the deadlift, so this was a light first session), weights confirmed by Bobby. Knees still sore from a run of over 5 miles on 2026-12-06, so the Bulgarian Split Squat was done at bodyweight while holding onto something for support. Right knee also clicked on the Leg Press on 2026-12-03; recorded as facts, not a diagnosis. No elbow clicking noted on the Arnold Press or the Neutral-Grip Bench. Merged 2026-12-14."
  },
  {
    date: "2026-12-10",
    gym: "Lifetime Gym",
    label: "Full-Body B",
    startTime: "18:01",
    endTime: "19:26",
    duration: 85,
    exercises: [
      {
        name: "Seated Shoulder Press",
        note: "",
        sets: [
          { reps: 10, weight: 50, feel: "Just right" },
          { reps: 10, weight: 50, feel: "Just right" },
          { reps: 10, weight: 50, feel: "Just right" }
        ]
      },
      {
        name: "Seated Cable Row",
        note: "",
        sets: [
          { reps: 20, weight: 100, feel: "Just right" },
          { reps: 20, weight: 120, feel: "Just right" },
          { reps: 20, weight: 130, feel: "Just right" }
        ]
      },
      {
        name: "Romanian Deadlift",
        note: "",
        sets: [
          { reps: 12, weight: 94, feel: "Just right" },
          { reps: 12, weight: 94, feel: "Just right" },
          { reps: 12, weight: 94, feel: "Just right" }
        ]
      },
      {
        name: "Leg Extension",
        note: "",
        sets: [
          { reps: 15, weight: 60, feel: "Just right" },
          { reps: 15, weight: 60, feel: "Just right" },
          { reps: 15, weight: 60, feel: "Just right" }
        ]
      },
      {
        name: "Rear Delt Fly",
        note: "Bobby's note: I was doing this as an inclined bench pull in before which is why I'm at a lighter weight now.",
        sets: [
          { reps: 12, weight: 25, feel: "Just right" },
          { reps: 12, weight: 25, feel: "Just right" },
          { reps: 12, weight: 25, feel: "Just right" }
        ]
      },
      {
        name: "Flat/Machine Chest Press",
        note: "",
        sets: [
          { reps: 20, weight: 60, feel: "Just right" },
          { reps: 15, weight: 65, feel: "Just right" },
          { reps: 15, weight: 70, feel: "Just right" }
        ]
      },
      {
        name: "Half-Kneeling DB Anti-Rotation Press",
        note: "Bobby's note: This illustration isn't quite right. I hold the 35lbs dumbbell with both hands and stretch them out.",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      }
    ],
    note: "Session against the Full-Body B guide at Lifetime Gym, synced through JSONBin. startedAt 2026-12-10T23:01:08.502Z, endedAt 2026-12-11T00:26:32.034Z (6:01-7:26 PM EST, ~85 min). Bobby flagged that the Half-Kneeling DB Anti-Rotation Press illustration (added 2026-12-02) does not match how he does it: he holds the dumbbell with both hands and extends his arms. Illustration corrected 2026-12-14 (large vertical 35 lb dumbbell, both hands on the handle, goblet style). Merged 2026-12-14."
  },
  {
    date: "2026-12-12",
    gym: "Lifetime Gym",
    label: "Full-Body C",
    startTime: "14:01",
    endTime: "15:26",
    duration: 85,
    exercises: [
      {
        name: "Incline Chest Press",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Lat Pulldown",
        note: "",
        sets: [
          { reps: 20, weight: 115, feel: "Just right" },
          { reps: 15, weight: 120, feel: "Just right" },
          { reps: 10, weight: 125, feel: "Just right" }
        ]
      },
      {
        name: "Leg Press",
        note: "",
        sets: [
          { reps: 20, weight: 160, feel: "Just right" },
          { reps: 20, weight: 180, feel: "Just right" },
          { reps: 20, weight: 180, feel: "Just right" }
        ]
      },
      {
        name: "Leg Curl",
        note: "",
        sets: [
          { reps: 20, weight: 60, feel: "Just right" },
          { reps: 20, weight: 70, feel: "Just right" },
          { reps: 20, weight: 80, feel: "Just right" }
        ]
      },
      {
        name: "Lateral Raises",
        note: "",
        sets: [
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" },
          { reps: 15, weight: 15, feel: "Just right" }
        ]
      },
      {
        name: "Chest-Supported Dumbbell Row",
        note: "",
        sets: [
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" },
          { reps: 15, weight: 35, feel: "Just right" }
        ]
      },
      {
        name: "Dumbbell Fly — Wide Arc",
        note: "",
        sets: [
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" },
          { reps: 15, weight: 30, feel: "Just right" }
        ]
      },
      {
        name: "Suitcase Carry",
        note: "",
        sets: [
          { duration: 60, weight: 40, feel: "Just right" },
          { duration: 74, weight: 40, feel: "Just right" },
          { duration: 65, weight: 40, feel: "Just right" },
          { duration: 68, weight: 40, feel: "Just right" }
        ]
      },
      {
        name: "Abdominal Crunch",
        note: "Bobby's note: Skipped. (The bin held only prefilled weights 50 / 60 / 70 lb, no reps or feel.)",
        sets: [
          { reps: null, weight: null, feel: null },
          { reps: null, weight: null, feel: null },
          { reps: null, weight: null, feel: null }
        ]
      }
    ],
    note: "Session against the Full-Body C guide at Lifetime Gym, synced through JSONBin. startedAt 2026-12-12T19:01:35.347Z, endedAt 2026-12-12T20:26:14.615Z (2:01-3:26 PM EST, ~85 min). Suitcase Carry done this time at 40 lb for 60 / 74 / 65 / 68 seconds. Abdominal Crunch skipped. Merged 2026-12-14."
  }
];

const measurementData = [
  // First real tape measurements. bicepL/bicepR used instead of a single
  // "bicep" field since Bobby's are notably asymmetric (0.5" difference) —
  // update the schema comment near the top of this file if this becomes
  // the standing convention for future entries too.
  { date: "2026-08-05", neck: 13.75, shoulders: 44.75, chest: 42, waist: 40, hips: null, bicepL: 12.5, bicepR: 12, thigh: null, calf: null, note: "flexed bicep measurements; left 0.5\" bigger than right. Waist corrected same day — first pass was taken above the navel (39.75\"), retaken at the navel per protocol (40\")" },
  { date: "2026-08-18", neck: 14.5, shoulders: null, chest: 42, waist: 40, hips: null, bicepL: 12.5, bicepR: 12.25, thigh: 21, calf: null, note: "Second measurement pass, ~2 weeks after the Aug 5 baseline. Chest (42\", at the nipples) and waist (40\", at the navel) unchanged. Flexed biceps: left steady at 12.5\", right up slightly from 12\" to 12.25\" (asymmetry narrowing a bit). First thigh reading logged — 21\" for both left and right, upper thigh. Neck jumped from 13.75\" to 14.5\"; checked against the protocol in profile/measurements.md, which specifies \"just below the Adam's apple\" — Bobby measured this one directly at the Adam's apple instead, a different landmark, so this is very likely a measurement-location difference rather than a real 0.75\" change. Worth remeasuring at the correct spot (just below) next time for a clean comparison. Shoulders/hips not measured this round." },
];

// Photographed meals — one entry per photo, added automatically per the
// food-photo workflow in WORKFLOW.md. Photo paths are relative to this
// site folder (formerly "dashboard/", renamed 2026-08-03 once it started
// holding more than just the dashboard — see workout_guides/). This is
// the per-meal detail behind the daily totals in calorieData above.
const meals = [
  // July 30 — all times as logged
  { date: "2026-07-30", time: "08:00", description: "Breakfast (8:00 AM) — 2 eggs + sausage patty",
    calories: 335, protein: 21, carbs: 2, fat: 27, sodium: null, note: "no photo — predates the photo-logging convention; the referenced 'food-photos/2026-07-30-breakfast.jpeg' never existed in the repo (checked 2026-08-18), removed rather than left as a dead link" },
  { date: "2026-07-30", time: "13:00", description: "Lunch (1:00 PM) — 0.24 lbs shrimp + 2 hard boiled eggs",
    calories: 255, protein: 37, carbs: 1, fat: 11, sodium: null, note: "no photo — see breakfast entry same day" },
  { date: "2026-07-30", time: "20:30", description: "Dinner (8:30 PM) — Air fryer salmon (~5.5 oz) + dinner salad (mixed greens, avocado, cucumber, TJ's Nut Mix, sesame seeds) + TJ's Green Onion Pancake",
    calories: 1157, protein: 64, carbs: 65, fat: 71, sodium: null, note: "no photo — see breakfast entry same day" },
  { date: "2026-07-30", time: "21:30", description: "Protein Shake (9:30 PM) — 3 scoops rice protein + banana + 2 tbsp PB + 4 oz almond milk",
    calories: 731, protein: 56, carbs: 45, fat: 36, sodium: null, note: "no photo — see breakfast entry same day" },
  // July 31 — only Breakfast had a logged time; the rest are estimated
  // (2026-08-03) based on the usual meal-timing pattern, since the
  // original entries didn't capture one. Correct these if you remember
  // the actual times.
  { date: "2026-07-31", time: "11:00", description: "Breakfast (11:00 AM) — 2 eggs overhard + sausage patty",
    calories: 335, protein: 21, carbs: 2, fat: 27, sodium: null, note: "no photo — the referenced 'food-photos/2026-07-31-breakfast.jpeg' never existed in the repo (checked 2026-08-18), removed rather than left as a dead link" },
  { date: "2026-07-31", time: "13:00", description: "Lunch — Shrimp + Hard Boiled Eggs (0.3 lbs cooked shrimp ~136g + 2 hard boiled eggs)",
    calories: 290, protein: 46, sodium: 274, note: "time estimated — not logged" },
  { date: "2026-07-31", time: "15:00", description: "Snack — Chobani Blueberry Yogurt (nonfat, 1 container)",
    calories: 110, protein: 12, sodium: 55, note: "time estimated — not logged" },
  { date: "2026-07-31", time: "16:30", description: "Snack — Honey BBQ Kettle Chips + La Croix (Community Snacks, 1 bag 2 oz + seltzer)",
    calories: 290, protein: 3, sodium: 290, note: "time estimated — not logged" },
  {
    date: "2026-07-31",
    time: "18:30",
    name: "Protein Shake",
    description: "3 scoops rice protein + banana + PB + almond milk",
    calories: 690,
    protein: 54,
    sodium: 150,
    note: "time estimated — not logged",
  },
  {
    date: "2026-07-31",
    time: "19:00",
    name: "Dinner Salad",
    description: "Mixed greens, cucumber, TJ's Nut Mix (1.5 srv), sesame seeds, olive oil",
    calories: 250,
    protein: 5,
    sodium: 90,
    note: "time estimated — not logged",
  },
  {
    date: "2026-07-31",
    time: "19:00",
    name: "Air Fryer Ribeye",
    description: "Half ribeye, ~5.5 oz cooked",
    calories: 420,
    protein: 40,
    sodium: 100,
    note: "time estimated — not logged",
  },
  // August 1
  { date: "2026-08-01", time: "12:00", name: "Post-Workout Shake",
    description: "3 scoops Growing Naturals rice protein + 1 cup unsweetened almond milk + 1 banana + 2 heaping tbsp peanut butter + 5g creatine monohydrate",
    calories: 750, protein: 59, sodium: 291 },
  { date: "2026-08-01", time: "15:30", name: "Chips & Salsa",
    description: "TJ's Unsalted Organic White Corn Tortilla Chips (1 oz / ~11 chips) + Trader Jose's Chunky Salsa (2 tbsp) — FODMAP flag: salsa contains onions and garlic",
    calories: 160, protein: 2, carbs: 20, fat: 7, sodium: 180, note: "time estimated — not logged" },
  { date: "2026-08-01", time: "19:00", name: "Bacon, Eggs & Salad",
    description: "Kirkland Thick Cut Bacon — 4 slices, air fried (fat drained) + 2 large eggs (no oil) + 2 handfuls spring salad mix (plain). Sodium flag: ~1,040mg from bacon alone.",
    calories: 380, protein: 33, carbs: 3, fat: 27, sodium: 1230, sodiumNote: "High — bacon 1,040mg of 1,230mg total", note: "time estimated — not logged" },
  { date: "2026-08-01", time: "20:00", name: "Evening Protein Shake",
    description: "3 scoops Growing Naturals rice protein + 1 cup unsweetened almond milk + 2 heaping tbsp peanut butter (no banana — out of bananas)",
    calories: 645, protein: 58, sodium: 290 },
  // August 3 (August 2 intentionally not logged — fishing day, off pattern, skipped by request)
  { date: "2026-08-03", time: "11:26", name: "Over-Hard Eggs & Sausage Patty",
    description: "2 large eggs, over-hard + 1 breakfast sausage patty (~2 oz, standard) — first meal, ~11:26 AM. Portion/brand assumed, not confirmed.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty ~380mg of the 550mg total" },
  { date: "2026-08-03", time: "13:00", name: "Hard Boiled Eggs, Jerk Shrimp & Chobani Yogurt", photo: "food-photos/2026-08-03-chobani-blueberry-yogurt-1.jpeg",
    description: "2 hard boiled eggs + 0.31 lb (~140g) jerk shrimp + Chobani Blueberry Yogurt (Protein Rich), 1 container (150g) — second meal, all eaten together. Sodium estimate for the shrimp has wider-than-usual uncertainty since jerk seasoning intensity varies a lot by brand/recipe; yogurt values are exact from the label.",
    calories: 465, protein: 56, carbs: 20, fat: 18, sodium: 770, sodiumNote: "Jerk marinade/seasoning is the main sodium driver — shrimp itself is naturally lean and low-sodium", note: "time estimated — not logged" },
  { date: "2026-08-03", time: "15:05", name: "Afternoon Snack — Chips, Fig Bar & Sparkling Water", photo: "food-photos/2026-08-03-community-snacks-honey-bbq-chips.jpeg",
    description: "Community Snacks Honey BBQ Kettle Cooked Potato Chips (1 package, 2oz/56g — flavor confirmed via front-of-bag photo) + Nature's Bakery Fig Bar, Strawberry (1 package, 57g) + LaCroix Pure sparkling water (1 can, plain, 0 cal). Label values, exact.",
    calories: 490, protein: 6, carbs: 72, fat: 21, sodium: 365, sodiumNote: "Chips are the whole story — 290mg of the 365mg total. Moderate, not a major flag." },
  { date: "2026-08-03", time: "20:12", name: "Pork Cutlet, Broccoli & Sweet Potato", photo: "food-photos/2026-08-03-pork-cutlet-broccoli-sweet-potato.jpeg",
    description: "Pork cutlet (~6oz cooked, boneless loin, sliced), seasoned with salt and pepper only, pan-seared + broccoli + 1 small roasted sweet potato — dinner. Portion sizes estimated from the photo.",
    calories: 485, protein: 52, carbs: 31, fat: 20, sodium: 610, sodiumNote: "Mostly home seasoning (salt) on the pork, not a packaged ingredient — moderate, not a major flag" },
  { date: "2026-08-03", time: "21:00", name: "Peanut Butter Rice Protein Shake", photo: "",
    description: "3 flat scoops rice protein + 2 tbsp peanut butter + almond milk, no banana — after dinner. Same recipe as the August 1 evening shake, macros reused directly rather than re-estimated. No photo shared for this one.",
    calories: 645, protein: 58, carbs: 18, fat: 24, sodium: 290 },
  { date: "2026-08-04", time: "10:56", name: "Chobani Blueberry Greek Yogurt", photo: "food-photos/2026-08-04-chobani-blueberry-greek-yogurt.jpeg",
    description: "Chobani Greek Yogurt, Blueberry on the Bottom, 1 container (150g) — breakfast. Label values, exact.",
    calories: 110, protein: 12, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-04", time: "10:56", name: "Banana", photo: "food-photos/2026-08-04-banana.jpeg",
    description: "1 medium banana, eaten alongside the yogurt above — breakfast. USDA standard estimate (no label to read from).",
    calories: 105, protein: 1, carbs: 27, fat: 0, sodium: 1, note: "outside the usual noon-start eating window — a one-off, not flagged unless it becomes a pattern" },
  { date: "2026-08-04", time: "12:18", name: "Shrimp", photo: "food-photos/2026-08-04-shrimp.jpeg",
    description: "0.33 lb (~150g) shrimp, herb seasoned (thyme visible), no butter (corrected 2026-08-04 — originally assumed butter from the glossy look in the photo) — lunch. Estimate, no label.",
    calories: 180, protein: 36, carbs: 2, fat: 3, sodium: 350, sodiumNote: "Shrimp itself carries some natural/processing sodium, plus the seasoning — moderate, not a major flag without butter added on top" },
  { date: "2026-08-04", time: "12:18", name: "Hard Boiled Eggs & Romaine", photo: "food-photos/2026-08-04-hard-boiled-eggs-romaine.jpeg",
    description: "Made Here \"Eggs, Romaine\" pack, 2 hard boiled eggs + a few romaine leaves (114g net wt) — lunch, eaten alongside the shrimp above. Label values, exact (see food-photos/2026-08-04-hard-boiled-eggs-romaine-label.jpeg).",
    calories: 150, protein: 13, carbs: 1, fat: 10, sodium: 130 },
  { date: "2026-08-04", time: "12:18", name: "Rice Protein, Peanut Butter & Banana Shake", photo: "",
    description: "3 scoops rice protein + almond milk + 1 tsp creatine + 6 tsp (2 tbsp) crunchy peanut butter + 1 medium banana — lunch. Same recipe as the August 1 post-workout shake, cal/protein/sodium reused directly; carbs/fat estimated since that original entry didn't track them. No photo shared for this one.",
    calories: 750, protein: 59, carbs: 46, fat: 22, sodium: 291 },
  { date: "2026-08-04", time: "21:46", name: "Half Whole Foods Classic Rotisserie Chicken", photo: "food-photos/2026-08-04-wholefoods-roast-chicken.jpeg",
    description: "Half a Whole Foods Market Classic Rotisserie Chicken (chicken, organic salt & pepper blend only — no sauce/breading), net wt 1lb 12oz (794g) whole bird including bone. Corrected 2026-08-04 from an initial no-label estimate once the package label was shared: label gives 200 cal / 18g protein / 14g fat / 0g carb / 360mg sodium per 3oz edible serving; half the bird's edible meat+skin estimated at ~278g (~3.3 servings), assuming ~70% edible yield from the bone-in whole-bird weight (label doesn't state edible weight directly, so this fraction is the main remaining estimate).",
    calories: 650, protein: 58, carbs: 0, fat: 46, sodium: 1160, sodiumNote: "Confirmed via label — Whole Foods rotisserie chicken runs 360mg sodium per 3oz, well above home-roasted (brined/seasoned before cooking). This is now the single biggest sodium contributor of the day." },
  { date: "2026-08-05", time: "11:27", name: "Eggs Over-Hard & Sausage Patty", photo: "food-photos/2026-08-05-lunch1.jpeg",
    description: "2 large eggs, over-hard + 1 breakfast sausage patty (~2oz) — \"Lunch 1,\" more may follow today. Same combo as the August 3 first meal, macros reused directly since ingredients match exactly.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing most of the sodium here — breakfast sausage doesn't taste as salty as chips or bacon, but it's a sneaky contributor." },
  { date: "2026-08-05", time: "12:04", name: "Apple Cinnamon Crisps, Eggs & Romaine, Shrimp", photo: "food-photos/2026-08-05-lunch2-crisps-front.jpeg",
    description: "\"Lunch 2\": That's It Organic Fruit Crunchables Apple + Cinnamon Crisps x2 pouches (label, exact — see food-photos/2026-08-05-lunch2-crisps-label.jpeg) + Made Here \"Eggs, Romaine\" pack, 2 hard boiled eggs + romaine (114g, label exact — see food-photos/2026-08-05-lunch2-eggs-romaine-label.jpeg) + LaCroix Pure sparkling water (label, exact — see food-photos/2026-08-05-lunch2-lacroix.jpeg) + 0.32 lb (~145g) shrimp, no label/photo this time, macros scaled from the Aug 4 shrimp entry assuming similar preparation.",
    calories: 405, protein: 48, carbs: 21, fat: 13, sodium: 470, sodiumNote: "LaCroix and the crisps are both 0mg sodium — the Made Here eggs pack (130mg) and shrimp (~340mg, estimated) account for all of it." },
  { date: "2026-08-05", time: "13:38", name: "Nature's Bakery Fig Bar, Strawberry", photo: "food-photos/2026-08-05-fig-bar-front.jpeg",
    description: "1 package (57g), after the lunchtime walk — afternoon snack. Same product as the August 3 entry. Label values, exact.",
    calories: 200, protein: 3, carbs: 38, fat: 5, sodium: 75 },
  { date: "2026-08-05", time: "14:59", name: "Rice Protein, Peanut Butter & Banana Shake", photo: "",
    description: "3 scoops rice protein + almond milk + 3 tbsp crunchy peanut butter (1 more than the usual 2 tbsp) + 1 smallish banana (smaller than the usual medium), no creatine this time. Recalculated from the base recipe (no banana, 2 tbsp PB = 645 cal/58g protein/18g carb/24g fat/290mg sodium) plus the extra tbsp PB and a scaled-down banana, rather than reusing the standard recipe whole, since both quantities differ this time. No photo shared.",
    calories: 825, protein: 63, carbs: 43, fat: 32, sodium: 360 },
  { date: "2026-08-05", time: "22:53", name: "Japanese Restaurant Dinner: Vegetable Curry Rice + Pork Katsu", photo: "food-photos/2026-08-05-dinner-curry-rice.jpeg",
    description: "Japanese-style vegetable curry rice (roux-based curry over white rice with roasted potato, carrot, eggplant, zucchini, red pepper, lotus root, a floss-style topping, and pickled red ginger — see food-photos/2026-08-05-dinner-curry-rice.jpeg) plus a pork katsu side, no visible sauce (see food-photos/2026-08-05-dinner-katsu.jpeg). Restaurant meal, no label — portions estimated from photos, wider-than-usual uncertainty especially on the curry sauce and rice amount.",
    calories: 1070, protein: 40, carbs: 108, fat: 46, sodium: 1430, sodiumNote: "Likely the single biggest sodium contributor of the day — Japanese curry roux runs high, and this was a restaurant kitchen's version." },
  { date: "2026-08-06", time: "10:21", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-08-06-breakfast.jpeg",
    description: "2 large eggs, over-hard, no salt added + 1 breakfast sausage patty (~2oz) — breakfast. Same combo as the August 3 and August 5 first meals, macros reused directly; the no-salt eggs don't move the total meaningfully since the sausage patty already accounts for nearly all the sodium.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing nearly all the sodium here, not the eggs (no salt added to those)." },
  { date: "2026-08-06", time: "10:40", name: "Rice Protein, Peanut Butter & Banana Shake", photo: "",
    description: "3 scoops rice protein + unsweetened almond milk + 6 tsp (2 tbsp) crunchy peanut butter + 1 medium banana. Standard recipe, macros reused directly from the August 1 post-workout shake. No photo shared for this one.",
    calories: 750, protein: 59, carbs: 46, fat: 22, sodium: 291 },
  { date: "2026-08-06", time: "16:19", name: "Hard Boiled Eggs, Romaine & Shrimp", photo: "food-photos/2026-08-06-eggs-shrimp-front.jpeg",
    description: "Made Here \"Eggs, Romaine\" pack, 2 hard boiled eggs + arugula/romaine (114g net wt, label exact — see food-photos/2026-08-06-eggs-romaine-label.jpeg) + 0.32 lb (~145g) shrimp, herb seasoned, no label — macros scaled from the same shrimp entries used on August 4 and 5.",
    calories: 325, protein: 48, carbs: 3, fat: 13, sodium: 470 },
  { date: "2026-08-06", time: "19:29", name: "Kettle-Cooked Chipotle Chips", photo: "food-photos/2026-08-06-chips-label.jpeg",
    description: "1 serving (1oz/28g, ~13 chips), seed-oil-free, avocado oil, kettle cooked. Ingredients: potatoes, avocado oil, cane sugar, sea salt, paprika, tomato powder, onion powder, garlic powder, black pepper, chipotle pepper. Label values, exact.",
    calories: 140, protein: 2, carbs: 16, fat: 8, sodium: 170 },
  { date: "2026-08-06", time: "20:30", name: "Bratwurst on a Bun + Modelo Especial", photo: "food-photos/2026-08-06-bratwurst.jpeg",
    description: "At the Yoasobi concert, Barclays Center: bratwurst on a bun with light mustard (stadium vendor food, no label, estimated as a standard ~4oz grilled bratwurst) + Modelo Especial, 1 can (12 fl oz, standard published beer nutrition — see food-photos/2026-08-06-modelo.jpeg). Logged the morning after, retroactively.",
    calories: 618, protein: 18, carbs: 42, fat: 31, sodium: 1156, sodiumNote: "Single biggest sodium contributor of the day — stadium bratwurst runs high, brand/size uncertain." },
  { date: "2026-08-07", time: "09:28", name: "Eggs Over-Hard (No Salt), Sausage Patty & PB Banana Shake", photo: "food-photos/2026-08-07-breakfast-eggs-sausage.jpeg",
    description: "2 large eggs, over-hard, no salt + 1 breakfast sausage patty (~2oz), same combo as recent breakfasts, macros reused. Plus a Rice Protein, Peanut Butter & Banana Shake: 1 cup ice + almond milk + 3 scoops rice protein + 6 tsp (2 tbsp) crunchy peanut butter + 1 medium banana — standard recipe, macros reused from the August 1 post-workout shake (see food-photos/2026-08-07-breakfast-shake.jpeg).",
    calories: 1100, protein: 80, carbs: 48, fat: 51, sodium: 841, sodiumNote: "Sausage patty and the shake's almond milk/rice protein are the main sodium sources — nothing unusual." },
  { date: "2026-08-07", time: "13:56", name: "Hard Boiled Eggs & Romaine, Shrimp & Gummy Bears", photo: "food-photos/2026-08-07-lunch-eggs-shrimp.jpeg",
    description: "Made Here \"Eggs, Romaine\" pack, 2 hard boiled eggs + arugula/romaine (114g net wt, label exact — see food-photos/2026-08-07-lunch-eggs-romaine-label.jpeg) + 0.33 lb (~150g) shrimp (same weight as the August 4 lunch shrimp, macros reused directly) + Black Forest Organic Gummy Bears, 4 small snack bags (~1oz each, no nutrition panel visible — see food-photos/2026-08-07-lunch-gummy-bears.jpeg — estimated from this product's typical published label).",
    calories: 730, protein: 49, carbs: 103, fat: 13, sodium: 520, sodiumNote: "Eggs pack and shrimp account for nearly all of it — the gummy bears are low-sodium." },
  { date: "2026-08-07", time: "14:49", name: "Fig Bar & Apple Cinnamon Crisps", photo: "food-photos/2026-08-07-snack-figbar-front.jpeg",
    description: "Nature's Bakery Fig Bar, Strawberry, 1 package (57g, label exact — see food-photos/2026-08-07-snack-figbar-label.jpeg, same product as recent snacks) + That's It Organic Fruit Crunchables Apple + Cinnamon Crisps, 2 pouches (10g each, label exact — see food-photos/2026-08-07-snack-crisps-label.jpeg, same product as the August 5 snack).",
    calories: 280, protein: 3, carbs: 56, fat: 5, sodium: 75 },
  { date: "2026-08-08", time: "10:45", name: "Grilled Jerk Chicken Legs & Curry Coconut Roasted Sweet Potatoes", photo: "food-photos/2026-08-08-lunch-jerk-chicken-front.jpeg",
    description: "Prepared hot-bar meal: grilled jerk chicken leg quarter (~6oz, label gives 260 cal per 4oz serving — see food-photos/2026-08-08-lunch-jerk-chicken-label.jpeg, ingredients led by sea salt) + curry coconut roasted sweet potatoes (~5oz, label gives 210 cal per 4oz serving — see food-photos/2026-08-08-lunch-sweet-potato-label.jpeg). Sold by weight with no scale reading, so portion size is estimated from the photo (food-photos/2026-08-08-lunch-plate.jpeg) as ~1.5x and ~1.25x the labeled 4oz servings respectively; labels give calories only (no protein/carb/fat breakdown), so those macros are estimated using typical values for grilled bone-in chicken leg and oil-roasted sweet potato. First meal of the day — after Pilates, before an 11:40 AM weight training session.",
    calories: 650, protein: 37, carbs: 35, fat: 41, sodium: 990, sodiumNote: "Jerk seasoning (sea salt is the first ingredient) is doing most of the work here — worth noting given the BP meds." },
  { date: "2026-08-08", time: "13:15", name: "Gai Roasted Chicken Bowl", photo: "food-photos/2026-08-08-dinner-gai-bowl-full.jpeg",
    description: "Post-weight-training meal from Gai (Fulton St, Manhattan) — the menu's \"Roasted Chicken Bowl\": roasted boneless chicken thighs (~7oz, char-glazed) over ginger rice (~1.25 cups) with cherry tomatoes, corn, cucumber, and lettuce (see food-photos/2026-08-08-dinner-gai-menu.jpeg for the menu listing and food-photos/2026-08-08-dinner-gai-bowl-remainder.jpeg for the meal partway through). Restaurant meal, no nutrition label — portions and macros estimated from the photos and typical values for roasted chicken thigh and seasoned rice; side sauce wasn't visibly used. Time estimated (early afternoon, after the 11:40 AM gym session).",
    calories: 820, protein: 60, carbs: 78, fat: 29, sodium: 950, sodiumNote: "Restaurant-cooked, no label — rice and the chicken's glaze are the likely main contributors. Estimate, not exact." },
  { date: "2026-08-08", time: "16:45", name: "Rice Protein, Peanut Butter & Almond Milk Shake", photo: "",
    description: "1 cup almond milk + 3 tbsp crunchy peanut butter (1 more than the usual 2 tbsp) + 3 scoops rice protein + 3 ice cubes, no banana this time. Built from the no-banana base recipe (2 tbsp PB = 645 cal/58g protein/18g carb/24g fat/290mg sodium) plus the extra tbsp of peanut butter, rather than reused whole, since the PB amount differs. No photo shared.",
    calories: 740, protein: 62, carbs: 21, fat: 32, sodium: 365 },
  { date: "2026-08-10", time: "09:27", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-08-10-breakfast.jpeg",
    description: "2 large eggs, over-hard, no salt + 1 pork sausage patty (~2oz) — breakfast. Same combo as recent breakfasts (Aug 6, Aug 7), macros reused directly.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing nearly all the sodium here, not the eggs (no salt added to those)." },
  { date: "2026-08-10", time: "09:45", name: "Rice Protein, Peanut Butter & Almond Milk Shake", photo: "food-photos/2026-08-10-peanut-butter-label.jpeg",
    description: "1 cup unsweetened almond milk + 1 cup ice + 6 tsp (2 tbsp) Whole Foods 365 Chunky Peanut Butter (label exact: 190 cal/8g protein/16g fat/7g carb/100mg sodium per 2 tbsp — see food-photos/2026-08-10-peanut-butter-label.jpeg) + 3 scoops rice protein, no banana. Same as the established no-banana base recipe; PB label confirms that recipe's generic peanut butter assumption was already accurate, so macros reused directly. Time estimated — shortly after breakfast, not logged exactly.",
    calories: 645, protein: 58, carbs: 18, fat: 24, sodium: 290 },
  { date: "2026-08-10", time: "13:43", name: "Tuna Salad, Hard Boiled Eggs & Chobani Yogurt", photo: "food-photos/2026-08-10-lunch-tuna-salad.jpeg",
    description: "Cafe was out of shrimp today, so lunch swapped to 0.31 lb (~141g) mayo-based tuna salad with celery, no label (see food-photos/2026-08-10-lunch-tuna-salad.jpeg) + 2 hard boiled eggs, no label/photo this time — USDA standard estimate + Chobani Greek Yogurt, Blueberry on the Bottom, 1 container (150g, label exact — see food-photos/2026-08-10-lunch-yogurt-label.jpeg). Tuna salad is the biggest uncertainty here: no label, mayo ratio varies a lot by kitchen, estimated from typical cafe-style tuna salad values.",
    calories: 530, protein: 48, carbs: 20, fat: 28, sodium: 740, sodiumNote: "Tuna salad is the main driver (canned tuna + mayo typically run salty), estimated since there's no label — wider-than-usual uncertainty on this one." },
  { date: "2026-08-10", time: "19:15", name: "Leftover Chicken, Salad & Sweet Potato", photo: "food-photos/2026-08-10-dinner-chicken-salad-plate.jpeg",
    description: "Dinner — leftover roast chicken (1 thigh + 1 drumstick + a handful of shredded breast, skin-on, simple salt-and-pepper style seasoning, no sauce visible) + the usual salad (mixed greens, radicchio, dried cranberries, almonds, broccoli, cherry tomato, lightly dressed) + half a small roasted sweet potato. No label on any of it — portions and macros estimated from the photo, wider-than-usual uncertainty on the chicken quantity since it's a mixed plate of dark and white meat.",
    calories: 670, protein: 61, carbs: 35, fat: 30, sodium: 395 },
  { date: "2026-08-10", time: "19:20", name: "Banana Chips (Dessert)", photo: "food-photos/2026-08-10-dessert-banana-chips-cup.jpeg",
    description: "Trader Joe's Banana Chips, about 1 cup (see food-photos/2026-08-10-dessert-banana-chips-cup.jpeg), from an 8oz (227g) bag (front-of-package net weight — see food-photos/2026-08-10-dessert-banana-chips-front.jpeg). The nutrition label itself gives calories by weight only (210 cal per 40g, 5.5 servings/bag — see food-photos/2026-08-10-dessert-banana-chips-label.jpeg), no cup measure, so the cup-to-gram conversion is cross-checked against two outside sources: MyFoodDiary lists this product at 1/4 cup = 30g (→120g/cup), and a product-review blog independently describes an 8oz bag as ~8 servings of 1/4 cup each (→~2 cups/bag, ~114g/cup). Both land close to the ~120g (3 of our label's 40g servings) used here, so this estimate is reasonably well-supported rather than a bare guess. Ingredients: bananas, coconut oil, sugar, natural banana flavor.",
    calories: 630, protein: 2, carbs: 75, fat: 36, sodium: 0, sodiumNote: "Not a sodium concern (0mg), but worth flagging: ~33g of that 36g fat is saturated (coconut oil), well over half a day's saturated fat in one dessert portion." },
  { date: "2026-08-11", time: "09:35", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-08-11-breakfast.jpeg",
    description: "2 large eggs, over-hard, no salt + 1 pork sausage patty (~2oz) — breakfast. Same combo as recent breakfasts (Aug 6, 7, 10), macros reused directly.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing nearly all the sodium here, not the eggs (no salt added to those)." },
  { date: "2026-08-11", time: "09:35", name: "Rice Protein, Peanut Butter & Banana Shake", photo: "food-photos/2026-08-11-shake.jpeg",
    description: "3 scoops rice protein + 1 cup unsweetened almond milk + 1 cup ice + 6 tsp (2 tbsp) crunchy peanut butter + 1 medium banana + 1 tsp creatine monohydrate. Standard recipe, same as the August 1 post-workout shake — macros reused directly.",
    calories: 750, protein: 59, carbs: 46, fat: 22, sodium: 291 },
  { date: "2026-08-11", time: "14:24", name: "Tuna Salad & Hard Boiled Eggs", photo: "food-photos/2026-08-11-lunch.jpeg",
    description: "0.32 lb (~145g) mayo-based tuna salad with celery, no label (see food-photos/2026-08-11-lunch.jpeg) + 2 hard boiled eggs, no label/photo — same combo as the August 10 lunch minus the yogurt. Macros derived by taking that Aug 10 entry's tuna-salad-plus-eggs total (backing out the Chobani yogurt's known 110 cal/12g protein/15g carb/60mg sodium), then scaling the tuna salad slightly up for the 0.31→0.32 lb difference and adding standard USDA hard-boiled-egg values. Same wider-than-usual uncertainty as before since the tuna salad itself has no label.",
    calories: 425, protein: 37, carbs: 5, fat: 29, sodium: 700, sodiumNote: "Tuna salad (mayo-based, no label) is the main driver — estimated, not exact." },
  { date: "2026-08-11", time: "15:30", name: "Nature's Bakery Gluten Free Fig Bar, Blueberry", photo: "food-photos/2026-08-11-snack-figbar-front.jpeg",
    description: "1 package (57g, label exact — see food-photos/2026-08-11-snack-figbar-label.jpeg) — afternoon snack. Different product from the regular Nature's Bakery Strawberry Fig Bar logged on previous days — this is the Gluten Free Blueberry variant, slightly different macros (higher calories/fat, lower protein/sodium). Label values, exact. Time estimated — not logged.",
    calories: 210, protein: 2, carbs: 39, fat: 6, sodium: 70 },
  { date: "2026-08-11", time: "19:30", name: "Grilled Jerk Chicken Legs (Whole Foods)", photo: "food-photos/2026-08-11-dinner-jerk-chicken.jpeg",
    description: "2 chicken thighs from the Whole Foods hot bar (see food-photos/2026-08-11-dinner-jerk-chicken.jpeg), ~8oz combined, bone-in — dinner. Same product as the August 8 lunch chicken (see food-photos/2026-08-11-dinner-jerk-chicken-label.jpeg — identical shelf label, ingredients led by sea salt, canola oil, Caribbean jerk seasoning). Label gives calories only (260 cal per 4oz serving, exact) — protein/fat/carb estimated from typical values for grilled bone-in/skin-on chicken thigh scaled to match the label's calorie density, same approach as the Aug 8 entry.",
    calories: 520, protein: 58, carbs: 1, fat: 30, sodium: 800, sodiumNote: "Jerk seasoning (sea salt is the first ingredient) is the main driver — estimated, no sodium figure on the label, and this is a larger ~8oz portion than the Aug 8 serving." },
  { date: "2026-08-12", time: "09:30", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "",
    description: "2 large eggs, over-hard, no salt + 1 pork sausage patty (~2oz) — breakfast. Same combo as August 11, macros reused directly. No photo shared this time. Time estimated — not logged.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing nearly all the sodium here, not the eggs (no salt added to those)." },
  { date: "2026-08-12", time: "13:27", name: "Shrimp, Quinoa-Barley Mix & Corn Salad", photo: "food-photos/2026-08-12-lunch-shrimp-quinoa.jpeg",
    description: "Backfilled 2026-08-13 — herb-seasoned shrimp (~6 pieces, ~150g) + a large quinoa/barley grain mix with herbs and an oily dressing (~275g cooked) + a mayo-and-cheese-based Mexican-style corn salad, of which Bobby only ate about 30% of the visible portion since he's lactose intolerant and it had cheese mixed in. No labels (deli/prepared food) — all three components estimated from the photo and typical values for similar dishes; the grain-mix portion size and the corn salad's cheese content are the biggest sources of uncertainty.",
    calories: 575, protein: 48, carbs: 74, fat: 17, sodium: 850, sodiumNote: "Spread across all three components — shrimp seasoning, the grain mix's dressing, and the corn salad; no single dominant source, and this is a wider-than-usual estimate given the lack of any label." },
  { date: "2026-08-12", time: "13:41", name: "Community Snacks Sour Cream & Onion Kettle Chips", photo: "food-photos/2026-08-12-lunch-chips-front.jpeg",
    description: "Backfilled 2026-08-13 — 1 package (2oz/56g, label exact — see food-photos/2026-08-12-lunch-chips-label.jpeg), eaten alongside the lunch above. Label values, exact.",
    calories: 300, protein: 3, carbs: 33, fat: 18, sodium: 350 },
  { date: "2026-08-12", time: "14:00", name: "Sun Chips, Garden Salsa", photo: "food-photos/2026-08-12-snack-sunchips-front.jpeg",
    description: "1 package (1oz/28.3g, label exact — see food-photos/2026-08-12-snack-sunchips-label.jpeg) — an office snack pantry treat. Label values, exact. Time estimated — not logged.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-08-12", time: "19:27", name: "Curry-Cumin-Paprika Beef Patties & Spring Mix Salad", photo: "food-photos/2026-08-12-dinner-beef-patties-salad.jpeg",
    description: "Backfilled 2026-08-13 — 2 homemade curry, cumin, and paprika-spiced ground beef patties (~4oz cooked combined) + a spring mix salad (spinach, frisée, cucumber, cherry tomato) topped with Trader Joe's Trail Mix (almonds, pistachios, pecans, dried cranberries, ~1/4 cup) and a light oil dressing. No labels on the homemade patties — both components estimated from the photo and typical values for 85/15 ground beef and the TJ's trail mix product; wider-than-usual uncertainty on the patty portion and dressing amount.",
    calories: 600, protein: 32, carbs: 17, fat: 46, sodium: 450, sodiumNote: "Mostly from the homemade patties' seasoning — estimated, no label to confirm." },
  { date: "2026-08-13", time: "09:36", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-08-13-breakfast.jpeg",
    description: "2 large eggs, over-hard, no salt + 1 pork sausage patty (~2oz) — breakfast. Same combo as recent breakfasts, macros reused directly.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing nearly all the sodium here, not the eggs (no salt added to those)." },
  { date: "2026-08-13", time: "09:36", name: "Chobani Blueberry Greek Yogurt", photo: "food-photos/2026-08-13-yogurt-lid.jpeg",
    description: "Chobani Greek Yogurt, Blueberry on the Bottom, 1 container (150g, label exact — see food-photos/2026-08-13-yogurt-label.jpeg) — same product logged before, macros reused directly.",
    calories: 110, protein: 12, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-13", time: "11:06", name: "Sun Chips, Garden Salsa", photo: "food-photos/2026-08-13-snack-sunchips-front.jpeg",
    description: "1 package (1oz/28.3g, label exact — see food-photos/2026-08-13-snack-sunchips-label.jpeg) — same product as the Aug 12 snack, macros reused directly.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-08-13", time: "11:55", name: "The Little Beet Bowl: Quinoa, Sweet Potatoes, Broccoli, BBQ Chicken & Chimichurri", photo: "food-photos/2026-08-13-lunch-little-beet.jpeg",
    description: "Quinoa + roasted sweet potatoes + charred broccoli + BBQ pulled chicken + chimichurri sauce, from The Little Beet — lunch. Macros built from The Little Beet's official published Fall 2025 nutrition PDF (thelittlebeet.com/nutrition), summing their per-component figures for Quinoa (295 cal), Sweet Potatoes (210 cal), Charred Broccoli (50 cal), and Chimichurri (130 cal). One substitution: their current published list doesn't have a \"BBQ pulled chicken\" item by that exact name, so the protein figure uses their \"Roasted Chicken\" (270 cal, 38g protein) as the closest listed analog — the actual dish may run a bit different if it's a seasonal/location variant not on the current list.",
    calories: 955, protein: 57, carbs: 107, fat: 36, sodium: 1993, sodiumNote: "High — the Roasted Chicken component alone is listed at 926mg, plus broccoli, sweet potatoes, and chimichurri all add more; this is the single highest-sodium meal logged so far, worth watching given the BP meds." },
  { date: "2026-08-13", time: "14:55", name: "Rice Protein, Peanut Butter & Banana Shake", photo: "",
    description: "3 scoops rice protein + 1 cup unsweetened almond milk + 1 cup ice + 6 tsp (2 tbsp) peanut butter + 1 medium banana + 1 tsp creatine monohydrate — same recipe as the Aug 11 shake, macros reused directly. No photo shared.",
    calories: 750, protein: 59, carbs: 46, fat: 22, sodium: 291 },
  { date: "2026-08-14", time: "07:07", name: "Fast Food Breakfast: Eggs, Sausage, Biscuit & Waffle-Cut Hash Browns", photo: "food-photos/2026-08-14-breakfast-fastfood.jpeg",
    description: "2 eggs over hard + 1 sausage patty + half a buttermilk biscuit (ate half, called it out as too dry) + all the waffle-cut hash browns — grabbed on the way to the airport for the flight down to Cape Coral. Restaurant not specified; estimated from the photo against typical fast-food-breakfast values, no menu/label to confirm — wider-than-usual uncertainty here.",
    calories: 900, protein: 27, carbs: 65, fat: 59, sodium: 1400, sodiumNote: "Estimated — no menu/label available; platters like this typically run high from the sausage and biscuit." },
  { date: "2026-08-14", time: "15:55", name: "Honey Bunches of Oats w/ Almonds, Coconut Milk & Trail Mix", photo: "food-photos/2026-08-14-snack-cereal-bowl.jpeg",
    description: "~2 cups Honey Bunches of Oats with Almonds + ~1 cup So Delicious unsweetened coconut milk + ~3 handfuls (~3/4 cup) Power Up Mega Omega trail mix. Bobby called this his \"breakfast\" despite the 3:55pm time — pre-flight morning was a quick fast-food stop instead, this was the first sit-down meal. Confirmed coconut milk (matches the photographed carton) — \"almond milk\" in conversation was a slip of habit. Cereal and trail mix from label values; milk and exact portions estimated from stated amounts.",
    calories: 805, protein: 15, carbs: 116, fat: 34, sodium: 370 },
  { date: "2026-08-14", time: "18:15", name: "Ribeye Steak & Spring Mix Salad with Trail Mix", photo: "food-photos/2026-08-14-dinner-ribeye-salad.jpeg",
    description: "~4oz sliced ribeye (salt, pepper, garlic powder) over spring mix, no dressing, topped with ~2 tbsp Power Up Mega Omega trail mix (same product as the earlier snack). Ribeye and greens portions estimated from the photo; trail mix garnish scaled down from its 1/4-cup label serving.",
    calories: 410, protein: 30, carbs: 9, fat: 28, sodium: 210 },
  { date: "2026-08-14", time: "19:39", name: "Popcorn, Salt & Garlic Powder", photo: "food-photos/2026-08-14-snack-popcorn.jpeg",
    description: "~3 cups popped popcorn, lightly seasoned with salt and garlic powder — homemade, no packaging/label available. Estimated from the photo; the bananas in the same shot were only there for size reference, not eaten.",
    calories: 150, protein: 3, carbs: 24, fat: 6, sodium: 200 },
  { date: "2026-08-15", time: "09:38", name: "Honey Bunches of Oats w/ Almonds, Coconut Milk & Banana", photo: "food-photos/2026-08-15-breakfast-cereal-banana.jpeg",
    description: "Same cereal + coconut milk as the day before (~2 cups cereal, ~1 cup milk) with a medium banana cut up inside — breakfast, first full morning in Cape Coral. Cereal/milk from label values; banana and exact portions estimated.",
    calories: 490, protein: 7, carbs: 95, fat: 10, sodium: 370 },
  { date: "2026-08-15", time: "14:44", name: "BBQ Half Rack of Ribs", photo: "food-photos/2026-08-15-lunch-bbq-ribs.jpeg",
    description: "Half rack (~6 ribs) with BBQ sauce, from a roadside BBQ restaurant near Cape Coral — lunch. No menu/label available; estimated from typical half-rack BBQ nutrition figures (ribs run fatty, sauce adds sugar and sodium) — wider-than-usual uncertainty since the specific restaurant wasn't identified.",
    calories: 1050, protein: 58, carbs: 35, fat: 70, sodium: 1800, sodiumNote: "Estimated — BBQ sauce and rib rub both typically run high; treat as a rough figure." },
  { date: "2026-08-16", time: "12:02", name: "Honey Bunches of Oats w/ Almonds, Coconut Milk & Banana", photo: "food-photos/2026-08-16-breakfast-cereal-banana.jpeg",
    description: "Same breakfast as the day before — ~2 cups cereal, ~1 cup coconut milk, banana cut up inside. Final day in Cape Coral.",
    calories: 490, protein: 7, carbs: 95, fat: 10, sodium: 370 },
  { date: "2026-08-16", time: "12:50", name: "Chobani Blueberry Greek Yogurt", photo: "food-photos/2026-08-16-snack-yogurt-front.jpeg",
    description: "Chobani Greek Yogurt, Blueberry on the Bottom, 1 container (150g, label exact — see food-photos/2026-08-16-snack-yogurt-nutrition.jpeg) — a separate snack, not eaten alongside the cereal earlier despite the close timing. Same product logged before, macros reused directly.",
    calories: 110, protein: 12, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-16", time: "20:24", name: "Grilled Ribeye Steak & Spring Mix Salad", photo: "food-photos/2026-08-16-dinner-ribeye-plated.jpeg",
    description: "1.5 ribeye steaks grilled in the backyard (salt, pepper, garlic powder), sliced over spring mix — dinner, final night in Cape Coral. Two steaks of different size photographed pre-grill (one full, one half-sized) next to a $20 bill for scale (see food-photos/2026-08-16-dinner-ribeye-raw.jpeg); portion estimated from that comparison since no raw/cooked weight was given — wider-than-usual uncertainty on the exact ounces. No dressing mentioned on the greens, assumed none like the Aug 14 salad.",
    calories: 1090, protein: 100, carbs: 2, fat: 72, sodium: 310 },
  { date: "2026-08-16", time: "20:38", name: "Entenmann's Mini Cherry Snack Pies (2)", photo: "food-photos/2026-08-16-dessert-cherrypie-front.jpeg",
    description: "2 mini cherry snack pies (label exact, 1 pie = 57g — see food-photos/2026-08-16-dessert-cherrypie-nutrition.jpeg) — dessert after dinner.",
    calories: 420, protein: 4, carbs: 64, fat: 18, sodium: 480 },
  { date: "2026-08-16", time: "21:00", name: "Power Up Mega Omega Trail Mix", photo: "food-photos/2026-08-14-snack-trailmix-front.jpeg",
    description: "3 handfuls (~3/4 cup, same portion and product as the Aug 14 snack) of Power Up Mega Omega trail mix, after dinner — exact time not given, estimated shortly after the cherry pies. Label values (140 cal per 1/4 cup), scaled to 3 servings.",
    calories: 420, protein: 9, carbs: 48, fat: 24, sodium: 0 },
  { date: "2026-08-17", time: "10:55", name: "Ribeye Steak, Spinach-Herb Omelette & Cherry Snack Pie", photo: "food-photos/2026-08-17-brunch-ribeye-omelette.jpeg",
    description: "One ribeye steak — Bobby said \"same size as yesterday,\" scaled down from the Aug 16 dinner's 1.5-steak total (that entry's ribeye alone was ~1075 cal/100g protein for 1.5 steaks, so 1 steak ≈ two-thirds of that) — lightly seasoned with salt, pepper, and garlic powder, alongside a 2-egg omelette folded with ~2 handfuls of Earthbound Farm Organic Spring Mix (see food-photos/2026-08-17-spring-mix-package.jpeg), followed immediately by one Entenmann's mini cherry snack pie (label exact — see food-photos/2026-08-17-cherrypie-nutrition.jpeg). Logged as one entry since Bobby described it as a single continuous sitting. Ribeye and omelette portions estimated from the photo/description; pie is exact from the label.",
    calories: 1172, protein: 82, carbs: 36, fat: 77, sodium: 700 },
  { date: "2026-08-17", time: "12:45", name: "Chobani Blueberry Greek Yogurt & Trail Mix", photo: "food-photos/2026-08-17-snack-yogurt-trailmix-bowl.jpeg",
    description: "Chobani Greek Yogurt, Blueberry on the Bottom, 1 container (150g, label exact — see food-photos/2026-08-17-snack-yogurt-nutrition.jpeg), topped with ~1/4 cup of the same Power Up Mega Omega trail mix (cranberries, mango, almonds, walnuts, pumpkin seeds all visible, matching the product) — quantity not stated, estimated from the photo at roughly one label serving. Note: this label reads Sodium 55mg exactly (prior Chobani entries in this log used 60mg — close enough to be a rounding difference, using the exact value read here going forward).",
    calories: 250, protein: 15, carbs: 31, fat: 8, sodium: 55 },
  { date: "2026-08-17", time: "14:03", name: "Power Up Mega Omega Trail Mix", photo: "food-photos/2026-08-17-snack-trailmix-cup.jpeg",
    description: "1 full cup of the same Power Up Mega Omega trail mix (dried cranberries, dried apricots, walnuts, almonds, pumpkin seeds) — a separate snack from the 1/4 cup already had with yogurt at 12:45, roughly 1.25 hours earlier. Label values (140 cal per 1/4 cup), scaled to 4 servings.",
    calories: 560, protein: 12, carbs: 64, fat: 32, sodium: 0 },
  { date: "2026-08-17", time: "16:00", name: "Honey Bunches of Oats w/ Almonds, Coconut Milk & Banana", photo: "food-photos/2026-08-17-snack-cereal-banana.jpeg",
    description: "Same recurring cereal snack as the last two days — ~2 cups cereal, ~1 cup coconut milk, banana cut up inside. Macros reused directly from the Aug 15/16 entries for the same combo.",
    calories: 490, protein: 7, carbs: 95, fat: 10, sodium: 370 },
  { date: "2026-08-17", time: "20:58", name: "Outback Steakhouse: Rockhampton Ribeye & Gold Coast Coconut Shrimp", photo: "food-photos/2026-08-17-dinner-outback-ribeye-shrimp.jpeg",
    description: "Bobby's cheat day dinner — 13oz Rockhampton Ribeye with Gold Coast Coconut Shrimp (creole marmalade), house mash, and steamed broccoli. No receipt/exact menu nutrition available for this specific combo, so estimated from Outback's published nutrition PDF: 13oz ribeye interpolated between their listed 12oz (900 cal/72g fat/58g protein) and 15oz (1110 cal/88g fat/73g protein) steaks; ~4 coconut shrimp scaled down from the full Gold Coast Coconut Shrimp appetizer (520 cal/31g protein for a full order); mash and broccoli sides from Outback's standard side values. Wider-than-usual uncertainty since it's a restaurant estimate, not a label.",
    calories: 1640, protein: 90, carbs: 70, fat: 110, sodium: 1810, sodiumNote: "Estimated from Outback's published component nutrition — steakhouse meals like this typically run high sodium (butter, seasoning, marmalade sauce); treat as a rough figure." },
  { date: "2026-08-18", time: "09:29", name: "Honey Bunches of Oats w/ Almonds, Coconut Milk & Banana", photo: "food-photos/2026-08-18-breakfast-cereal-banana.jpeg",
    description: "Same recurring breakfast — ~2 cups cereal, ~1 cup coconut milk, banana cut up inside. Macros reused directly from the Aug 15/16/17 entries for the same combo.",
    calories: 490, protein: 7, carbs: 95, fat: 10, sodium: 370 },
  { date: "2026-08-18", time: "18:22", name: "Epsa Orangeade", photo: "food-photos/2026-08-18-dinner-epsa-orangeade.jpeg",
    description: "Epsa Orangeade, carbonated, 1 bottle (232ml) — label exact, sourced from the manufacturer's published nutrition (Epsa's site lists 47 kcal/100ml, 11.8g sugar/100ml, 0g fat/protein, 0.01g salt/100ml).",
    calories: 110, protein: 0, carbs: 28, fat: 0, sodium: 10 },
  { date: "2026-08-18", time: "18:25", name: "Beef & Lamb Shawarma Wrap with Fries", photo: "food-photos/2026-08-18-dinner-shawarma-fries.jpeg",
    description: "Pita wrap with beef and lamb shawarma, white/tzatziki-style sauce, and fries stuffed inside, plus a generous side of seasoned fries on the tray. Restaurant meal, no receipt/menu nutrition available — estimated from typical gyro-wrap-plus-fries combo figures. Wider-than-usual uncertainty since portion sizes (meat, both servings of fries) are eyeballed from the photo.",
    calories: 1350, protein: 55, carbs: 120, fat: 65, sodium: 2100, sodiumNote: "Estimated — gyro meat seasoning, tzatziki, and a double portion of fries all add up; treat as a rough figure, likely in the right neighborhood but not exact." },
  { date: "2026-08-18", time: "18:46", name: "Baklava (small slice)", photo: "food-photos/2026-08-18-dessert-baklava.jpeg",
    description: "One small slice of baklava (phyllo, nuts, honey syrup) — restaurant/bakery dessert, no label. Estimated from typical baklava-slice nutrition, scaled down slightly for the smaller portion Bobby described.",
    calories: 280, protein: 3, carbs: 30, fat: 16, sodium: 120, sodiumNote: "Estimated — no label available for this item." },
  { date: "2026-08-19", time: "11:35", name: "Honey Bunches of Oats w/ Almonds, Coconut Milk & Banana", photo: "food-photos/2026-08-19-breakfast-cereal-banana.jpeg",
    description: "Same recurring breakfast — ~2 cups cereal, ~1 cup coconut milk, banana cut up inside. Macros reused directly from the Aug 15-18 entries for the same combo.",
    calories: 490, protein: 7, carbs: 95, fat: 10, sodium: 370 },
  { date: "2026-08-19", time: "11:43", name: "Chobani Blueberry Greek Yogurt", photo: "food-photos/2026-08-19-snack-yogurt-front.jpeg",
    description: "Chobani Greek Yogurt, Blueberry on the Bottom, 1 container (150g, label exact — see food-photos/2026-08-19-snack-yogurt-nutrition.jpeg). Same product logged before, macros reused directly.",
    calories: 110, protein: 12, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-19", time: "13:35", name: "Grilled Ribeye Steak", photo: "food-photos/2026-08-19-lunch-ribeye.jpeg",
    description: "One ribeye steak, lightly seasoned with salt, pepper, and garlic powder, grilled on the backyard BBQ — a $20 bill in the photo for scale, sizing it as a single moderate ribeye. Macros carried over from the same single-steak estimate used for the Aug 16/17 ribeye entries (~717 cal / 67g protein per steak, derived from that day's 1.5-steak total), since the seasoning and roughly comparable size match.",
    calories: 720, protein: 65, carbs: 0, fat: 55, sodium: 380, sodiumNote: "Estimated — light dry seasoning only (no sauce), so this should run lower than the Outback/BBQ-sauce meals; treat as a rough figure." },
  { date: "2026-08-19", time: "13:47", name: "Entenmann's Mini Snack Pie (Cherry)", photo: "food-photos/2026-08-19-snack-entenmanns-cherry-pie.jpeg",
    description: "Entenmann's Mini Snack Pies, Cherry Pie, single 2oz (57g) package = 1 serving, label exact. Calorie field on the photographed label was partly cropped/obscured (read as \"40\"), but the fat/carb/protein figures on the label only sum to ~217 cal minimum, so the true value is almost certainly 240 (Entenmann's published figure for this product) — logged as 240.",
    calories: 240, protein: 2, carbs: 32, fat: 9, sodium: 240 },
  { date: "2026-08-19", time: "20:40", name: "Half Ribeye Steak & Spring Mix Salad", photo: "food-photos/2026-08-19-dinner-ribeye-salad.jpeg",
    description: "Half a ribeye steak, sliced, seasoned lightly (garlic powder, pepper — salt grinder skipped per the day's discussion), over a large helping of spring mix (spinach, arugula, chard, red leaf) with a light drizzle of olive oil and red wine vinaigrette. Steak portion estimated as half of the day's established single-steak baseline (~717 cal/67g protein whole); salad estimated for a generously-sized dressed portion, larger than the plain no-dressing side salads logged earlier this week.",
    calories: 570, protein: 35, carbs: 5, fat: 49, sodium: 240, sodiumNote: "Estimated — light seasoning, no added salt grinder tonight, plus a light oil/vinaigrette drizzle; likely on the lower end for the day." },
  { date: "2026-08-19", time: "22:05", name: "Stovetop Popcorn (Olive Oil)",
    description: "2 tbsp unpopped kernels popped in 1 tbsp olive oil on the stovetop, yielding about 3 cups popped (less than the typical expansion ratio — noted for next time). No photo; no salt or other seasoning mentioned.",
    calories: 215, protein: 3, carbs: 20, fat: 14, sodium: 0, sodiumNote: "No salt/seasoning reported — treat as unsalted." },
  { date: "2026-08-20", time: "14:15", name: "Ribeye Steak & Spinach-Herb Omelette", photo: "food-photos/2026-08-20-brunch-ribeye-omelette.jpeg",
    description: "One ribeye steak, lightly seasoned with salt, pepper, and garlic powder (same size/seasoning as the Aug 16/17/19 ribeye entries — macros reused from that ~717 cal/67g protein baseline), alongside a 3-egg omelette folded with 3 large handfuls of spring mix greens, no visible cheese. Omelette estimated from standard egg macros plus a light amount of cooking fat.",
    calories: 980, protein: 87, carbs: 2, fat: 74, sodium: 780, sodiumNote: "Estimated — light dry seasoning on the steak, no sauce; omelette salted lightly." },
  { date: "2026-08-20", time: "15:54", name: "Power Up Mega Omega Trail Mix", photo: "food-photos/2026-08-20-snack-trailmix.jpeg",
    description: "Half a cup of the same Power Up Mega Omega trail mix logged earlier this week — bag's nearly empty, so this scoop skewed pumpkin-seed-heavy versus earlier servings, but same product/label. Macros scaled from the established 140 cal per 1/4 cup label value (2 servings).",
    calories: 280, protein: 6, carbs: 32, fat: 16, sodium: 0 },
  { date: "2026-08-20", time: "17:53", name: "Bacon Burger Patties (No Bun) & Coronita Extra", photo: "food-photos/2026-08-20-dinner-bacon-burger-patties.jpeg",
    description: "Dinner at Dad's — 2 bunless seasoned beef burger patties (~4oz each, well done), 3 short strips of bacon, and 2 mini Coronita Extra beers (7 fl oz each). Patties seasoned with a Traeger BBQ rub (cane sugar, salt, spices incl. rosemary, garlic, paprika, onion, chili pepper, sunflower oil — label exact: 3 cal/105mg sodium per 1/4 tsp) and a second sugar/salt-forward rub (\"Good Shit\" brand — granulated sugar, brown sugar, paprika, salt, pepper, garlic, onion, chili powder, no nutrition panel visible). Both are salt-and-sugar-forward rubs, not zero-sodium seasoning, so sodium is bumped up from a generic estimate; exact amount applied not known. Patty size and Coronita (scaled from regular Corona Extra's 12oz values) estimated from photos.",
    calories: 755, protein: 45, carbs: 17, fat: 47, sodium: 950, sodiumNote: "Estimated — grounded in the two named rubs (both salt-forward) rather than a generic guess, but exact quantity applied to the patties isn't known, so treat as directional." },
  { date: "2026-08-21", time: "10:40", name: "Ribeye Steak & Spring Mix Omelette", photo: "food-photos/2026-08-21-breakfast-ribeye-omelette.jpeg",
    description: "Backyard BBQ ribeye, lightly seasoned, with a 3-egg omelette folded with 3 large handfuls of spring mix (wilted down, browned edges) — same style as the Aug 20 ribeye + greens omelette brunch. A $10 bill in the photo for scale, sizing the steak the same as recent single-ribeye entries. Macros reused directly from the Aug 20 ribeye + omelette combo, since portion and prep are essentially identical (spring mix in place of spinach — nutritionally near-identical when cooked down).",
    calories: 980, protein: 87, carbs: 2, fat: 74, sodium: 780 },
  { date: "2026-08-21", time: "11:02", name: "Honey Bunches of Oats w/ Almonds, Coconut Milk & Banana", photo: "food-photos/2026-08-21-breakfast-cereal-banana.jpeg",
    description: "Same recurring cereal bowl as before — ~2 cups cereal, ~1 cup coconut milk, banana cut up inside. Macros reused directly from the Aug 15-19 entries for the same combo.",
    calories: 490, protein: 7, carbs: 95, fat: 10, sodium: 370 },
  { date: "2026-08-21", time: "21:35", name: "Domino's 12\" Meatzza (No Cheese) & Coca-Cola", photo: "food-photos/2026-08-21-dinner-coke-bottle.jpeg",
    description: "Cheat-day dinner, logged retroactively 2026-08-24 — a whole 12\" hand-tossed Meatzza (pepperoni, ham, beef, Italian sausage), ordered with no cheese due to lactose intolerance (not a diet modification), eaten in full solo, plus a 20oz bottle of Coca-Cola Original Taste (240 cal per bottle, label exact — confirmed on the bottle itself). Pizza photo was shared in chat but didn't save to the photo library, so only the Coke bottle photo is archived here. Pizza macros are estimated: started from FatSecret's Domino's medium (12\") Meatzza-with-cheese data (420 cal/21g fat/38g carb/18g protein per 1/5 pizza, scaled to a whole pie = 2100 cal/105g fat/190g carb/90g protein), then subtracted Domino's own regular-cheese topping value (~80 cal, 26g per slice x 8 slices, standard mozzarella macros applied) to approximate the no-cheese version. Sodium scaled from a same-recipe smaller-size label ratio (946mg per 395cal on the 10\" size), not label-exact for the no-cheese 12\".",
    calories: 1700, protein: 46, carbs: 251, fat: 59, sodium: 3855, sodiumNote: "Rough estimate — pizza sodium derived by scaling a cross-size label ratio and subtracting an estimated cheese contribution, not an exact no-cheese Domino's label. Coke's 75mg is label-exact. Treat the pizza sodium figure as directional only; this meal is genuinely a high-sodium outlier regardless of the exact number." },
  { date: "2026-08-22", time: "14:00", name: "Sweet Italian Sausage, Thick-Cut Ribeye & Salad (Day)", photo: "food-photos/2026-08-22-company-day-purchase.jpeg",
    description: "Company over for fishing/backyard grilling — daytime portion, logged retroactively 2026-08-24 from a grocery purchase photo (Premio All-Natural Sweet Italian Sausage, 19oz/5-link pack; USDA Choice Angus ribeye, 1.01lb thick-cut; Modelo Negra 12-pack). Bobby had 2 sausage links, roughly a third of the thick-cut ribeye, a huge dressed spring-mix salad, and 3 Modelo Negra bottles spread across the afternoon. Time is an estimate, not a logged clock time. Sausage: Premio's own pan-fried-link nutrition (220 cal/14g protein/17g fat/1g carb/530mg sodium per link, per FatSecret) x2. Ribeye: 1.01lb (16.16oz) raw scaled to ~12oz cooked at a 25% cook-shrink, using this log's established ribeye rate (~90 cal/8.4g protein/6.9g fat per cooked oz, from the recurring ~717 cal/67g protein single-steak baseline) x 1/3 eaten. Salad estimated as a larger, more heavily dressed portion than the established 'large dressed spring mix' baseline (~210 cal) given 'huge mountain' framing. Beer: Modelo Negra label/FatSecret data, 172 cal/16g carb/~2g protein per 12oz bottle x3.",
    calories: 1618, protein: 70, carbs: 55, fat: 89, sodium: 1432, sodiumNote: "Estimated — built up from per-item label/reference values and portion fractions, not a single label. Treat as directional." },
  { date: "2026-08-22", time: "19:30", name: "Sweet Italian Sausage, Thinner Ribeye & Beer (Night)",
    description: "Same company day, evening portion — a 3rd sausage link, about half of a separate, much thinner ribeye steak (not the thick-cut one pictured; treated as the recurring ~717 cal/67g protein single-steak baseline used elsewhere in this log), and a 4th Modelo Negra. Time is an estimate. Sausage and beer macros same per-unit values as the daytime entry.",
    calories: 751, protein: 50, carbs: 17, fat: 45, sodium: 730, sodiumNote: "Estimated, same methodology as the daytime entry." },
  { date: "2026-08-23", time: "08:30", name: "Honey Bunches of Oats w/ Coconut Milk & Dried Strawberries (x2 bowls)",
    description: "Travel/flight-home day, logged retroactively 2026-08-24 — 2 full bowls of the same recurring Honey Bunches of Oats + coconut milk (~2 cups cereal, ~1 cup coconut milk each), topped with Volupta Premium Freeze Dried Strawberries from Costco instead of banana. No photo taken. Cereal+milk base reused from the established banana-topped entries (490 cal whole, minus a standard medium banana's ~105 cal/27g carb/1g protein, isolating a ~385 cal/6g protein/68g carb/10g fat/370mg sodium base per bowl) x2. Strawberries: Volupta label is 110 cal/1g protein/26g carb/0g fat per 1.5-cup (30g) serving; quantity used wasn't specified, estimated at roughly 1/3 of that serving split across both bowls as a light topping, not a full serving. Time is an estimate.",
    calories: 810, protein: 12, carbs: 144, fat: 20, sodium: 740, sodiumNote: "Cereal/milk sodium is label-based; strawberries are naturally near-zero sodium." },
  { date: "2026-08-23", time: "12:00", name: "Plantain Chips & Biscoff Cookies (JetBlue Flight)",
    description: "In-flight snacks on the flight home — a small bag of Chifles plantain chips (JetBlue's plantain chip partner brand; retail single-serve bag is 28g/140 cal, described as 'tiny' so scaled down to an estimated smaller airline portion) and the standard 2-cookie Lotus Biscoff snack pack (70 cal, label exact — this is a very consistent airline snack size). Time is a rough placeholder for a mid-flight snack.",
    calories: 170, protein: 2, carbs: 25, fat: 8, sodium: 155, sodiumNote: "Biscoff sodium (55mg) is label-exact; plantain chip sodium is estimated, scaled down with the smaller bag size." },
  { date: "2026-08-23", time: "18:30", name: "House Special Fried Rice & Boneless Ribs (No Sauce)", photo: "food-photos/2026-08-23-dinner-fried-rice-ribs.jpeg",
    description: "Chinese takeout dinner after a 'pretty ravenous' travel day — a large portion of house special fried rice (shrimp, chicken, bacon, egg, mixed veg) and a generous side of Chinese-American style boneless spare ribs (breaded, deep-fried, red-glazed), ordered with no sauce (a soy packet is visible in the photo but doesn't look opened). No receipt or menu photo, so this is a visual portion estimate, not label-exact — treat as rough. Fried rice estimated at ~2.5 cups (250 cal/cup generic Chinese-takeout fried rice reference, ~10g protein/12g carb-ish per cup scaled) = 625 cal/25g protein/88g carb/23g fat/1750mg sodium. Ribs estimated at ~12 pieces (~80 cal/6g protein/4g carb/5g fat/150mg sodium per piece, generic Chinese-American boneless-rib reference) = 960 cal/72g protein/48g carb/60g fat/1800mg sodium.",
    calories: 1585, protein: 97, carbs: 136, fat: 83, sodium: 3550, sodiumNote: "Rough visual estimate, not a menu or label figure — both the fried rice and rib portions were sized by eye from the photo. This meal is a genuine high-sodium outlier regardless of the exact number, driven by soy-based fried rice and glazed ribs." },
  { date: "2026-08-24", time: "09:21", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-08-24-breakfast-eggs-sausage.jpeg",
    description: "Back on the regular meal schedule — 2 large eggs, over-hard, no salt added + 1 breakfast sausage patty (~2oz). Same recurring combo logged many times in July/early August (Aug 3, 5, 6, 7, 10, 11, 12, 13), macros reused directly.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing nearly all the sodium here, not the eggs (no salt added to those)." },
  { date: "2026-08-24", time: "11:58", name: "Tuna Salad & Hard Boiled Eggs", photo: "food-photos/2026-08-24-lunch-tuna-salad-eggs.jpeg",
    description: "0.37 lb mayo-based tuna salad with celery, no label, weighed exact this time (see food-photos/2026-08-24-lunch-tuna-salad-eggs.jpeg) + 2 whole hard boiled eggs — same recurring combo as the Aug 10/11 lunches. Macros derived by taking the Aug 11 entry's per-lb tuna salad rate (isolated by backing standard hard-boiled-egg values out of that day's total) and scaling up for the larger 0.37lb portion, then adding standard USDA 2-egg values back in. Same wider-than-usual uncertainty as before since the tuna salad itself has no label.",
    calories: 467, protein: 41, carbs: 6, fat: 32, sodium: 790, sodiumNote: "Tuna salad (mayo-based, no label) is the main driver — estimated, not exact." },
  { date: "2026-08-24", time: "13:43", name: "Chobani Blueberry Greek Yogurt", photo: "food-photos/2026-08-24-snack-yogurt-front.jpeg",
    description: "Post-walk snack — Chobani Greek Yogurt, Blueberry on the Bottom, 1 container (150g, label exact). Same product logged before, macros reused directly.",
    calories: 110, protein: 12, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-24", time: "18:57", name: "Ribeye Steak & Thinly Sliced Sweet Potato", photo: "food-photos/2026-08-24-dinner-ribeye-sweet-potato.jpeg",
    description: "One ribeye steak, cut into pieces on the plate, plus a side of thinly sliced sweet potato — a $20 bill in the photo for scale. Steak macros reused from the recurring single-steak baseline (~717-720 cal/65-67g protein) used throughout this log for lightly seasoned backyard ribeyes; no sauce/marinade mentioned, though the sear has a glossy look. Sweet potato portion estimated at ~180g from the photo (no label), using standard baked/no-salt sweet potato macros scaled to that weight.",
    calories: 882, protein: 68, carbs: 38, fat: 55, sodium: 445, sodiumNote: "Estimated — light steak seasoning (no confirmed sauce) plus unsalted sweet potato; likely on the lower end unless salt was added off-camera." },
  { date: "2026-08-24", time: "19:35", name: "Stovetop Popcorn (Olive Oil, Pink Salt)", photo: "food-photos/2026-08-24-snack-popcorn.jpeg",
    description: "4 tbsp unpopped kernels popped in 2 tbsp olive oil on the stovetop, a couple cracks of pink rock salt from a grinder — exactly double the Aug 19 stovetop popcorn batch (2 tbsp kernels + 1 tbsp olive oil = 215 cal), so macros are that baseline doubled.",
    calories: 430, protein: 6, carbs: 40, fat: 28, sodium: 150, sodiumNote: "Rough estimate — a couple cracks from a salt grinder is a light hand, not a measured amount." },
  { date: "2026-08-25", time: "08:52", name: "Eggs Over-Easy & Sausage Patty (Takeout)", photo: "food-photos/2026-08-25-breakfast-eggs-sausage-takeout.jpeg",
    description: "2 eggs over-easy + 1 sausage patty, takeout in a styrofoam clamshell (not homemade). Macros based on the recurring eggs+sausage-patty baseline used earlier this week (350 cal/21g protein), but sodium bumped up since this is deli/takeout-style cooking (likely butter/oil and salt) rather than Bobby's usual 'no salt added' home version.",
    calories: 370, protein: 21, carbs: 2, fat: 30, sodium: 650, sodiumNote: "Estimated — takeout prep typically uses more salt/butter than the homemade version this baseline is drawn from." },
  { date: "2026-08-25", time: "10:58", name: "Chobani Greek Yogurt, Strawberry on the Bottom", photo: "food-photos/2026-08-25-snack-yogurt-front.jpeg",
    description: "Protein snack — Chobani Greek Yogurt, Strawberry on the Bottom, 1 container (150g), label exact.",
    calories: 110, protein: 11, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-25", time: "11:45", name: "Tuna Salad & Hard Boiled Eggs", photo: "food-photos/2026-08-25-lunch-tuna-salad-eggs.jpeg",
    description: "0.32 lb mayo-based tuna salad with celery, no label, weighed exact — same recurring combo as Aug 24 (that day was 0.37lb). Tuna-salad-only per-lb rate isolated from the Aug 24 entry (subtracting standard 2-egg USDA values from that day's total), then scaled down for this smaller 0.32lb portion and standard 2-egg values added back in.",
    calories: 425, protein: 37, carbs: 5, fat: 29, sodium: 700, sodiumNote: "Tuna salad (mayo-based, no label) is the main driver — estimated, not exact." },
  { date: "2026-08-25", time: "14:44", name: "Sun Chips, Garden Salsa", photo: "food-photos/2026-08-25-snack-sunchips-front.jpeg",
    description: "1 package (1oz, label exact — see food-photos/2026-08-25-snack-sunchips-label.jpeg) — same product logged before, macros reused directly.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-08-25", time: "19:41", name: "Whole Foods Sonoma Chicken Salad Wrap", photo: "food-photos/2026-08-25-dinner-chicken-wrap-front.jpeg",
    description: "After-workout dinner — Whole Foods Sonoma Chicken Salad Wrap, 12.5oz (354g), 1 package/1 serving, label exact (see food-photos/2026-08-25-dinner-chicken-wrap-label.jpeg). Chicken salad (grapes, celery, pecans) in a spinach tortilla with lettuce and cabbage.",
    calories: 650, protein: 39, carbs: 59, fat: 28, sodium: 1100, sodiumNote: "Label exact — high, 48% of daily value in one wrap." },
  { date: "2026-08-25", time: "19:42", name: "365 Organic Coconut Water (Whole Container)", photo: "food-photos/2026-08-25-dinner-coconut-water-front.jpeg",
    description: "Whole 33.8fl oz (1L) container, drank entirely — label lists 8fl oz servings at 45 cal each, about 4 servings per container (see food-photos/2026-08-25-dinner-coconut-water-label.jpeg). Macros are that per-serving value x4, label exact.",
    calories: 180, protein: 0, carbs: 44, fat: 0, sodium: 200 },
  { date: "2026-08-25", time: "20:00", name: "Bakery Coffee Caramel Cookie", photo: "food-photos/2026-08-25-dessert-cookie-eaten.jpeg",
    description: "Dessert treat — bakery Coffee Caramel Cookie (butter, milk chocolate chunks, toffee, coffee extract), 1 cookie, shelf tag lists 150 cal per 1 ea serving size (label exact — see food-photos/2026-08-25-dessert-cookie-label.jpeg). Tag only listed calories, no full nutrition panel, so protein/carb/fat/sodium are estimated from a typical butter-cookie macro split for a treat this size.",
    calories: 150, protein: 2, carbs: 20, fat: 7, sodium: 100, sodiumNote: "Estimated — shelf tag only listed calories, no sodium figure available." },
  { date: "2026-08-26", time: "09:24", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-08-26-breakfast-eggs-sausage.jpeg",
    description: "2 large eggs, over-hard, no salt + 1 pork sausage patty — the usual breakfast Bobby has most mornings. Macros reused directly from that recurring combo (takeout container, but same food and prep as the homemade version).",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing nearly all the sodium here, not the eggs (no salt added to those)." },
  { date: "2026-08-26", time: "11:55", name: "Tuna Salad & Hard Boiled Eggs", photo: "food-photos/2026-08-26-lunch-tuna-salad-eggs.jpeg",
    description: "0.42 lb mayo-based tuna salad with celery, no label, weighed exact + 2 whole hard boiled eggs — same recurring combo as Aug 24/25. Tuna-salad-only per-lb rate reused from the established Aug 24 baseline, scaled up for this larger 0.42lb portion, with standard 2-egg values added back in.",
    calories: 509, protein: 45, carbs: 7, fat: 35, sodium: 880, sodiumNote: "Tuna salad (mayo-based, no label) is the main driver — estimated, not exact." },
  { date: "2026-08-26", time: "11:55", name: "Chobani Blueberry Greek Yogurt", photo: "food-photos/2026-08-26-lunch-yogurt-front.jpeg",
    description: "Chobani Greek Yogurt, Blueberry on the Bottom, 1 container (150g, label exact — see food-photos/2026-08-26-lunch-yogurt-nutrition.jpeg). Same product logged before, macros reused directly.",
    calories: 110, protein: 12, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-26", time: "14:02", name: "Sun Chips, Garden Salsa", photo: "food-photos/2026-08-26-snack-sunchips-front.jpeg",
    description: "1 package (1oz, label exact — see food-photos/2026-08-26-snack-sunchips-label.jpeg) — same product logged before, macros reused directly.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-08-26", time: "14:02", name: "Chobani Strawberry Greek Yogurt", photo: "food-photos/2026-08-26-snack-yogurt-front.jpeg",
    description: "Chobani Greek Yogurt, Strawberry on the Bottom, 1 container (150g, label exact — see food-photos/2026-08-26-snack-yogurt-nutrition.jpeg). Same product logged before, macros reused directly.",
    calories: 110, protein: 11, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-26", time: "19:55", name: "Gai Chicken & Rice: Grilled Chicken Bowl", photo: "food-photos/2026-08-26-dinner-gai-chicken-rice.jpeg",
    description: "After-gym dinner at Gai Chicken & Rice (NYC Thai chain, Bangkok-style chicken and rice) — grilled/glazed boneless chicken thigh over white rice, with a side salad of lettuce, corn, cherry tomatoes, and cucumber. No receipt/menu nutrition published by the restaurant, so fully estimated: chicken portion assumed ~6oz cooked with a soy-based marinade/glaze (visible char), rice ~1 cup, salad components in modest amounts.",
    calories: 735, protein: 46, carbs: 66, fat: 28, sodium: 715, sodiumNote: "Estimated — no restaurant nutrition data available; soy-based marinades on grilled chicken like this typically run high in sodium, so treat this as a floor, not a ceiling." },
  { date: "2026-08-27", time: "09:24", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-08-27-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast — 2 eggs over hard, no salt, with a sausage patty. Same recurring combo as every morning, reusing the established baseline macros.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550 },
  { date: "2026-08-27", time: "09:33", name: "Sun Chips, Garden Salsa", photo: "food-photos/2026-08-27-snack-sunchips-front.jpeg",
    description: "1 package (1oz, label exact — see food-photos/2026-08-27-snack-sunchips-label.jpeg) — same product logged before, macros reused directly.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-08-27", time: "09:35", name: "Chobani Greek Yogurt, Strawberry on the Bottom", photo: "food-photos/2026-08-27-snack-yogurt-front.jpeg",
    description: "Chobani Greek Yogurt, Strawberry on the Bottom, 1 container (150g). Same product logged before, macros reused directly.",
    calories: 110, protein: 11, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-27", time: "11:39", name: "Tuna Salad & Hard Boiled Eggs", photo: "food-photos/2026-08-27-lunch-tuna-salad-eggs.jpeg",
    description: "0.4 lb mayo-based tuna salad with celery, no label, weighed exact + 2 whole hard boiled eggs — same recurring combo as Aug 24-26. Tuna-salad-only per-lb rate reused from the established Aug 24 baseline, scaled for this 0.4lb portion, with standard 2-egg values added back in.",
    calories: 492, protein: 43, carbs: 6, fat: 34, sodium: 844, sodiumNote: "Tuna salad (mayo-based, no label) is the main driver — estimated, not exact." },
  { date: "2026-08-27", time: "11:39", name: "Berry Yogurt Parfait with Granola", photo: "food-photos/2026-08-27-lunch-parfait-front.jpeg",
    description: "madeHere (by Guckenheimer) Berry Yogurt Parfait with Granola, $3.25, 255g net weight, 1 container, label exact (see food-photos/2026-08-27-lunch-parfait-nutrition.jpeg). Greek yogurt layered with fresh strawberries, blueberries, and a blackberry, topped with a house granola (rolled oats, maple syrup, blended oil, flax seed, pumpkin seed, almonds, raisins, sunflower seed, walnuts, dried cranberry, cinnamon, vanilla). Contains milk, tree nuts, wheat.",
    calories: 301, protein: 9, carbs: 29, fat: 18, sodium: 63 },
  { date: "2026-08-27", time: "16:00", name: "Sun Chips, Garden Salsa", photo: "food-photos/2026-08-27-snack2-sunchips-front.jpeg",
    description: "Second Sun Chips of the day, 1 package (1oz, label exact — see food-photos/2026-08-27-snack2-sunchips-nutrition.jpeg), before leaving work. Same product logged before, macros reused directly.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-08-27", time: "16:00", name: "Nature's Bakery Gluten Free Fig Bar, Blueberry", photo: "food-photos/2026-08-27-snack2-figbar-front.jpeg",
    description: "1 package (57g, label exact — see food-photos/2026-08-27-snack2-figbar-nutrition.jpeg), before leaving work. Same product logged on Aug 11 — macros reused directly.",
    calories: 210, protein: 2, carbs: 39, fat: 6, sodium: 70 },
  { date: "2026-08-27", time: "18:58", name: "Pork Cutlet, Romaine & Steamed Sweet Potato", photo: "food-photos/2026-08-27-dinner-pork-cutlet-plate.jpeg",
    description: "Air-fried boneless pork cutlet (~5oz cooked, sliced), zero added oil, seasoned with Trader Joe's Cuban Style Citrusy Garlic Seasoning Blend (garlic, citric acid, onion powder, salt, lime oil/juice, red pepper, herbs — see food-photos/2026-08-27-dinner-seasoning-front.jpeg and -ingredients.jpeg; no nutrition panel on the jar, ingredient list only) + 4 large raw romaine lettuce leaves + a good-sized portion of steamed sweet potato, no added salt. Portions estimated from the photo (using the $20 bill in frame for scale); fat is close to the pork's intrinsic fat only, since no cooking oil was used.",
    calories: 460, protein: 45, carbs: 43, fat: 11, sodium: 480, sodiumNote: "Estimated — the TJ's seasoning blend contains salt but has no nutrition panel, so this is a rough figure, not label-exact. Sweet potato and romaine are unsalted, so the seasoning rub is the main driver." },
  { date: "2026-08-27", time: "19:37", name: "Peanut Butter Banana Almond Milk Shake (No Protein Powder)", photo: "food-photos/2026-08-27-dessert-pb-banana-shake.jpeg",
    description: "Dessert — unsweetened almond milk + 1 banana + 3 tbsp peanut butter, blended, no rice protein powder this time (out of it). Estimated per-ingredient from the recipe's usual components, isolated from the many rice-protein-shake entries logged since Aug 1: standard 1 cup unsweetened almond milk (~35 cal), 1 medium banana (~105 cal), and 3 tbsp peanut butter (~94 cal/tbsp, matching the marginal per-tbsp rate derived from the Aug 1 vs. Aug 8 shake comparison). Notably lower protein than the usual protein-powder shake (14g vs. the typical ~58g) since the protein powder is what normally drives that number.",
    calories: 420, protein: 14, carbs: 37, fat: 27, sodium: 385, sodiumNote: "Peanut butter is the main driver — estimated, not exact (brand/salt content not confirmed from photo)." },
  { date: "2026-08-28", time: "09:31", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-08-28-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast — 2 eggs over hard, no salt, with a sausage patty. Same recurring combo as every morning, reusing the established baseline macros.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550 },
  { date: "2026-08-28", time: "12:50", name: "Ginger Beef Wrap (Office Cafe)", photo: "food-photos/2026-08-28-lunch-ginger-beef-wrap.jpeg",
    description: "Office cafe menu item — whole wheat tortilla wrap with marinated flank steak, green onions, tamari, sesame oil, cabbage, carrots, jalapeno, ginger, garlic (menu card: 'Contains Wheat, Soy, Sesame'; food-safety label on the case read 'Contains Wheat, Egg, Soy'). No nutrition panel provided, only a menu description and price (half $4.50 / full $6.50) — macros below are estimated from the ingredient list assuming the 'full' size shown cut into two halves in the photo. Treat as a rough estimate, not label-exact.",
    calories: 440, protein: 33, carbs: 40, fat: 17, sodium: 900, sodiumNote: "Estimated — no nutrition label, tamari marinade is the main sodium driver. Let me know if this was actually the 'half' size and I'll scale it down." },
  { date: "2026-08-28", time: "12:50", name: "Chobani Greek Yogurt Strawberry", photo: "food-photos/2026-08-28-lunch-yogurt-nutrition.jpeg",
    description: "Label-exact from the container's nutrition panel — same product logged before.",
    calories: 110, protein: 11, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-08-28", time: "12:50", name: "Sun Chips Garden Salsa (1 oz)", photo: "food-photos/2026-08-28-lunch-wrap-and-yogurt.jpeg",
    description: "Same recurring snack, reusing the established baseline macros.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-08-28", time: "20:00", name: "Gai Roasted Chicken Bowl", photo: "food-photos/2026-08-28-dinner-gai-chicken-rice.jpeg",
    description: "After-gym dinner at Gai Chicken & Rice — roasted chicken over white rice with a side salad (lettuce, corn, cherry tomatoes, cucumber) and a citrus dipping sauce. Same specific menu item as the Aug 8 entry ('Gai Roasted Chicken Bowl'), so macros are reused directly from that established baseline rather than re-estimated from scratch.",
    calories: 820, protein: 60, carbs: 78, fat: 29, sodium: 950, sodiumNote: "Restaurant-cooked, no label — reused from the Aug 8 estimate for the same menu item." },
  { date: "2026-08-29", time: "11:31", name: "Grilled Jerk Chicken Legs (Whole Foods)", photo: "food-photos/2026-08-29-lunch-jerk-chicken-box.jpeg",
    description: "Post-Pilates meal — 0.59 lb (9.44 oz) of Whole Foods hot bar Grilled Jerk Chicken Legs (labeled 'legs' but actually thighs, per Bobby). Hot bar label confirms 260 cal per 4oz serving (see food-photos/2026-08-29-lunch-jerk-chicken-label.jpeg), which lines up almost exactly with the per-oz calorie rate already established from the Aug 11 entry of the same exact product (520 cal/8oz portion). Protein/carb/fat/sodium scaled from that Aug 11 per-oz rate rather than re-estimated from scratch, since it's the identical Whole Foods item.",
    calories: 614, protein: 68, carbs: 1, fat: 35, sodium: 945, sodiumNote: "Jerk seasoning (sea salt is the first ingredient) is the main sodium driver — estimated, scaled from the Aug 11 per-oz rate for this same product." },
  { date: "2026-08-29", time: "11:49", name: "Coffee Caramel Cookie (Whole Foods, x2)", photo: "food-photos/2026-08-29-treat-cookie-front.jpeg",
    description: "Treat — 2 Whole Foods bakery Coffee Caramel Cookies (butter, cane/brown sugar, milk chocolate chunks, toffee, coffee extract, egg; contains milk/eggs/wheat/soy). Sold by weight (0.18 lb for the pair, see food-photos/2026-08-29-treat-cookie-scale.jpeg), but the shelf label gives calories per-cookie ('150 cal, per 1 ea serving size' — food-photos/2026-08-29-treat-cookie-label.jpeg), so calories are label-exact (2 x 150). No full nutrition panel (protein/carb/fat/sodium) on the label — those are estimated from a typical butter-and-sugar bakery cookie of this size and composition.",
    calories: 300, protein: 4, carbs: 36, fat: 16, sodium: 180, sodiumNote: "No nutrition panel — estimated from typical ingredients (butter, salt, baking soda)." },
  { date: "2026-08-31", time: "15:23", name: "Grilled Jerk Chicken Legs (Whole Foods)", photo: "food-photos/2026-08-31-grilled-jerk-chicken-thigh.jpeg",
    description: "Whole Foods hot bar Grilled Jerk Chicken, 0.37 lb (5.92 oz) per the scale, labeled 'legs' but visibly thighs (same mislabeling as the Aug 11 and Aug 29 entries of this product). Hot bar label confirms 260 cal per 4oz serving; macros scaled from the established per-oz rate for this exact item (65 cal / 7.25g protein / 3.75g fat / ~100mg sodium per oz, most recently reconfirmed by the Aug 29 entry) rather than re-estimated from scratch.",
    calories: 385, protein: 43, carbs: 1, fat: 22, sodium: 590, sodiumNote: "Jerk seasoning (sea salt is the first ingredient) is the main driver — same estimate basis as the Aug 11/29 entries of this product." },
  { date: "2026-08-31", time: "15:23", name: "365 Organic Coconut Water (Whole Foods, full 1L bottle)", photo: "food-photos/2026-08-31-coconut-water-365-organic.jpeg",
    description: "Whole Foods 365 Organic Coconut Water, full 33.8 fl oz (1L) bottle, sipped through the Full-Body B workout per Bobby. Label-exact, scaled from the printed per-8oz-serving panel ('about 4 servings per container') to the full 1L using the precise 33.8/8 ratio (4.225x) rather than the label's rounded '4 servings'. Naturally sodium-light and a strong potassium source (~2,365mg for the full bottle, 10% DV per 8oz serving) — worth noting since potassium supports blood pressure management, unlike most of today's sodium load.",
    calories: 190, protein: 0, carbs: 46, fat: 0, sodium: 210 },
  { date: "2026-08-31", time: "19:03", name: "Gai Roasted Chicken Bowl", photo: "food-photos/2026-08-31-gai-roasted-chicken-bowl.jpeg",
    description: "After-gym dinner at Gai Chicken & Rice — roasted boneless chicken thighs over ginger rice with cherry tomatoes, corn, cucumber, and lettuce. Same specific menu item as the Aug 8/Aug 28 entries ('Gai Roasted Chicken Bowl'), so macros are reused directly from that established baseline. This time a side sauce cup was included and appears opened (unlike Aug 8, where the sauce wasn't visibly used) — if it was eaten, actual calories/sodium likely run a bit higher than shown; not added in since it's unconfirmed.",
    calories: 820, protein: 60, carbs: 78, fat: 29, sodium: 950, sodiumNote: "Restaurant-cooked, no label — rice and the chicken's glaze are the likely main contributors. Possible additional sodium from an opened sauce cup, not included in this estimate." },
  { date: "2026-08-31", time: "19:29", name: "Canada Dry Ginger Ale (half can)", photo: "food-photos/2026-08-31-canada-dry-ginger-ale-1.jpeg",
    description: "Canada Dry Ginger Ale, caffeine free, half of a 12 fl oz can, had with dinner. Label-exact, halved from the full-can nutrition panel (130 cal / 0g fat / 50mg sodium / 33g carb, all sugar / 0g protein).",
    calories: 65, protein: 0, carbs: 17, fat: 0, sodium: 25 },
  { date: "2026-09-01", time: "09:35", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-09-01-eggs-over-hard-sausage-patty.jpeg",
    description: "Usual breakfast — 2 eggs over hard, no salt, with a sausage patty. Same recurring combo as every morning, reusing the established baseline macros.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing nearly all the sodium here, not the eggs (no salt added to those)." },
  { date: "2026-09-01", time: "09:52", name: "Chobani Greek Yogurt, Strawberry on the Bottom", photo: "food-photos/2026-09-01-chobani-strawberry-yogurt-1.jpeg",
    description: "Chobani Greek Yogurt, Strawberry on the Bottom, 1 container (150g) — label exact.",
    calories: 110, protein: 11, carbs: 15, fat: 0, sodium: 55 },
  { date: "2026-09-01", time: "11:20", name: "SunChips Garden Salsa", photo: "food-photos/2026-09-01-sunchips-garden-salsa-1.jpeg",
    description: "SunChips Garden Salsa Flavored, 1 package (1oz/28g) — label exact. Before-lunch snack, same recurring product as prior Sun Chips snacks.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-09-01", time: "11:58", name: "Tuna Salad, Zesta Crackers & Chobani Blueberry Yogurt", photo: "food-photos/2026-09-01-lunch-tuna-salad-crackers-yogurt-3.jpeg",
    description: "0.46 lb (~208.6g) mayo-based tuna salad with celery, no label — tuna-salad-only per-oz rate reused from the established Aug 24-27 baseline. Plus 3 Zesta Unsalted Tops Saltine Crackers snack packs (6 crackers, corrected from 2 packs — no Nutrition Facts panel visible, estimated from typical published values) and 1 Chobani Greek Yogurt, Blueberry on the Bottom (150g, label exact).",
    calories: 676, protein: 52, carbs: 54, fat: 33, sodium: 1138, sodiumNote: "Tuna salad is the main driver (mayo-based, estimated, no label) — combined with breakfast/snacks this pushes the day's sodium total past the 1,500mg BP-focused guidance well before dinner." },
  { date: "2026-09-01", time: "15:33", name: "That's It Organic Fruit Crunchables, Apple + Cinnamon Crisps", photo: "food-photos/2026-09-01-thats-it-apple-cinnamon-crisps.jpeg",
    description: "2 pouches (10g each), label exact — same product as prior snacks (Aug 5/7). Panel clearly photographed this time: 40 cal/9g carb/2g fiber/7g sugar/0g added sugar/0g protein/0mg sodium per pouch.",
    calories: 80, protein: 0, carbs: 18, fat: 0, sodium: 0 },
  { date: "2026-09-01", time: "22:47", name: "Ribeye Steak, Romaine & Sweet Potato", photo: "food-photos/2026-09-01-dinner-ribeye-romaine-sweet-potato-1.jpeg",
    description: "One ribeye steak, lightly seasoned — macros reused from the recurring single-steak baseline established throughout this log. Plus 2 thin sweet potato rounds (~90g, no added salt, scaled from the Aug 24 sweet potato rate) and a few raw romaine leaves, no dressing. Late dinner.",
    calories: 809, protein: 69, carbs: 21, fat: 55, sodium: 420 },
  { date: "2026-09-01", time: "23:15", name: "Stovetop Popcorn (Olive Oil, Lightly Salted)", photo: "",
    description: "~3-4 cups popped popcorn, a bit of olive oil, lightly salted, before bed — no photo. Kernel/oil quantity matches the established Aug 19 single-batch baseline; sodium estimated at roughly half the Aug 24 doubled-batch salted rate given the 'lightly salted' description.",
    calories: 215, protein: 3, carbs: 20, fat: 14, sodium: 75 },
  { date: "2026-09-02", time: "14:35", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-09-02-eggs-over-hard-sausage-patty.jpeg",
    description: "2 large eggs, over-hard, no salt + 1 pork sausage patty (~2oz). Same recurring combo as every morning, macros reused directly from the established baseline. No time was stated this turn — 2:35 PM is estimated from when this was sent, notably later than this meal's usual ~9:30 AM.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550, sodiumNote: "Sausage patty is doing nearly all the sodium here, not the eggs (no salt added to those)." },
  { date: "2026-09-02", time: "14:35", name: "SunChips Garden Salsa", photo: "food-photos/2026-09-02-sunchips-garden-salsa-1.jpeg",
    description: "SunChips Garden Salsa Flavored, 1 package (1oz/28g) — label exact, same product as the Sept 1 package.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-09-02", time: "12:31", name: "Los Tacos No. 1 — 2 Adobada + 1 Carne Asada (street tacos)", photo: "food-photos/2026-09-02-lunch-los-tacos-plate.jpeg",
    description: "3 street tacos from Los Tacos No. 1 (NYC taqueria chain): 2 adobada (marinated pork, topped with pineapple) + 1 carne asada (grilled steak) 'with everything.' Per the restaurant's own menu (lostacos1.com/menus), all tacos come standard on corn or flour tortillas with onion, cilantro, salsa and guacamole — matches what's visible in the photos (guac, cilantro, onion, hot salsa drizzle; pineapple strips on the adobada only). No nutrition information is published by Los Tacos No. 1 anywhere (checked their site — menu lists only names/prices), so this is fully estimated from typical small-format street-taco portions (roughly 2.5oz meat + doubled corn tortillas per taco) and the visible garnish amounts.",
    calories: 1170, protein: 58, carbs: 107, fat: 55, sodium: 1960, sodiumNote: "No published nutrition data — estimated. Marinated/grilled meats, salsa, and guac across 3 tacos add up; treat this sodium figure as a rough floor given the BP meds, not a precise number." },
  { date: "2026-09-02", time: "14:32", name: "Afternoon Snack — Gummy Bears, Fruit Crunchables & Chobani Yogurt", photo: "food-photos/2026-09-02-snack-gummybears-crunchables-yogurt.jpeg",
    description: "2 pouches Black Forest Organic Gummy Bears (label exact: 40 cal/9g carb/0g fiber/7g sugar/0g fat/~0g protein/0mg sodium per 10g pouch) + 2 pouches That's It Organic Fruit Crunchables Apple + Cinnamon Crisps (same product as the Sept 1 snack — 40 cal/9g carb/0g fat/0g protein/0mg sodium per 10g pouch) + 1 Chobani Greek Yogurt Strawberry (label exact, same product as prior entries — 110/11/15/0/55).",
    calories: 270, protein: 11, carbs: 51, fat: 0, sodium: 55 },
  { date: "2026-09-02", time: "20:06", name: "Gai Roasted Chicken Bowl", photo: "food-photos/2026-09-02-dinner-gai-chicken-rice.jpeg",
    description: "After-gym dinner at Gai Chicken & Rice — heavily charred roasted chicken thigh over white rice with a side salad (lettuce, corn, cherry tomatoes, cucumber). Same specific menu item as the Aug 8/28/31 entries ('Gai Roasted Chicken Bowl'), so macros are reused directly from that established baseline rather than re-estimated from scratch. Note: no Sept 2 gym session has been logged in gymWorkoutsData yet, even though Bobby referenced 'after the gym' — worth backfilling if a session happened.",
    calories: 820, protein: 60, carbs: 78, fat: 29, sodium: 950, sodiumNote: "Restaurant-cooked, no label — reused from the Aug 8 estimate for the same menu item." },
  { date: "2026-09-03", time: "09:47", name: "Peanut Butter & Jelly Sandwich (Made Here) & Chobani Strawberry Yogurt", photo: "food-photos/2026-09-03-breakfast-pbj-sandwich-open.jpeg",
    description: "Got to work late and the office cafe kitchen was closed, so picked up a grab-and-go PB&J sandwich (Made Here brand, 2 slices wheat bread, peanut butter, jelly, $4.50 — no nutrition panel on the label, just price/barcode) + a Chobani Greek Yogurt Strawberry (label exact, same product as prior entries — 110/11/15/0/55). Sandwich macros estimated from typical PB&J proportions: ~2 tbsp peanut butter, ~1 tbsp jelly, 2 slices sandwich bread.",
    calories: 490, protein: 24, carbs: 58, fat: 18, sodium: 490, sodiumNote: "Estimated — no nutrition label on the sandwich; sodium mostly from the bread, peanut butter's contribution is smaller." },
  { date: "2026-09-03", time: "12:04", name: "Tuna Salad & 2 Hard Boiled Eggs", photo: "food-photos/2026-09-03-lunch-tuna-salad-eggs.jpeg",
    description: "0.34 lb tuna salad (with celery/green onion) + 2 whole hard boiled eggs. Same recurring lunch combo — macros built from the established per-lb tuna-salad rate (840.5 cal/76.8g protein/13.2g carb/57.8g fat/1800mg sodium per lb, isolated from the standard 2-egg baseline) plus the standard 2-egg baseline (156/12.6/1.1/10.6/124).",
    calories: 442, protein: 39, carbs: 6, fat: 30, sodium: 736 },
  { date: "2026-09-03", time: "12:33", name: "Rice Protein, Peanut Butter & Banana Shake", photo: "food-photos/2026-09-03-shake-pb-banana-rice-protein.jpeg",
    description: "Ice + unsweetened almond milk + 6 tsp (2 tbsp) chunky peanut butter + 1 banana + 3 scoops rice protein powder. Standard recipe, macros reused directly from the August 1 post-workout shake baseline (same as the Aug 6 shake).",
    calories: 750, protein: 59, carbs: 46, fat: 22, sodium: 291 },
  { date: "2026-09-03", time: "15:50", name: "365 Organic Reduced Fat & Sodium Popcorn", photo: "food-photos/2026-09-03-snack-popcorn-front-bag.jpeg",
    description: "4 small (~8oz) paper coffee cups of popcorn — treated as ~4 label servings-by-volume (label serving is 3 2/3 cups/28g = 140 cal, an 8oz cup being ~1 US measuring cup). Label exact per-serving values (see food-photos/2026-09-03-snack-popcorn-nutrition-label.jpeg) scaled 4/3.667x: 140→153 cal, 6g→6.5g fat, 85mg→93mg sodium, 18g→20g carb (3g→3g fiber, 0g sugar), 3g→3g protein.",
    calories: 153, protein: 3, carbs: 20, fat: 7, sodium: 93, sodiumNote: "Reduced-sodium variety — 55% less than Whole Foods' regular organic salted popcorn per the label." },
  { date: "2026-09-03", time: "19:39", name: "Grilled Pork Chop, Sweet Potato, Corn, Broccoli & Salad", photo: "food-photos/2026-09-03-dinner-pork-chop-veggies.jpeg",
    description: "Sliced grilled boneless pork chop (~7oz raw, per Bobby — cross-checked against a $20 bill placed in-frame for scale, pixel-measured footprint ~6.6in x 2.6in, consistent with that weight) + steamed broccoli (~3 florets) + half an ear of corn + half a small sweet potato + mixed greens salad (spinach/mesclun, walnuts, dried cranberries, no visible dressing). Pork estimated from raw-weight USDA boneless pork loin values; sides estimated visually from portion size — no labels/scale for those.",
    calories: 585, protein: 52, carbs: 57, fat: 19, sodium: 295, sodiumNote: "Estimated — light seasoning on the pork, otherwise all whole-food sides with no added salt visible." },
  { date: "2026-09-04", time: "09:17", name: "Eggs Over-Hard (No Salt), Sausage Patty & Chobani Blueberry Yogurt", photo: "food-photos/2026-09-04-breakfast-eggs-sausage.jpeg",
    description: "Standard breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty (~2oz) — same combo reused directly (350/21/2/29/550). Plus a Chobani Greek Yogurt Blueberry (label exact, see food-photos/2026-09-04-breakfast-yogurt-nutrition.jpeg — 110 cal/12g protein/15g carb/0g fat/55mg sodium; slightly more protein than the usual Strawberry variety's 11g).",
    calories: 460, protein: 33, carbs: 17, fat: 29, sodium: 605 },
  { date: "2026-09-04", time: "11:43", name: "Tuna Salad & 2 Hard Boiled Eggs", photo: "food-photos/2026-09-04-lunch-tuna-salad-eggs.jpeg",
    description: "Standard lunch: 0.34 lb tuna salad (with celery) + 2 whole hard boiled eggs. Same recurring combo and same weight as the Sep 3 lunch — macros reused directly.",
    calories: 442, protein: 39, carbs: 6, fat: 30, sodium: 736 },
  { date: "2026-09-04", time: "12:02", name: "Sun Chips Garden Salsa", photo: "food-photos/2026-09-04-snack-sunchips-front.jpeg",
    description: "1 oz package (1 serving per container), label exact — same product/rate as prior Sun Chips Garden Salsa entries, macros reused directly.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140 },
  { date: "2026-09-04", time: "12:14", name: "Black Forest Organic Gummy Bears", photo: "food-photos/2026-09-04-lunch-gummybears.jpeg",
    description: "2 pouches — same product as the Sep 2 snack, macros reused directly at the established rate (40 cal/9g carb/0g fat/0g protein/0mg sodium per 10g pouch, matches the That's It Fruit Crunchables rate).",
    calories: 80, protein: 0, carbs: 18, fat: 0, sodium: 0 },
  { date: "2026-09-04", time: "20:00", name: "Oh Taisho's (St. Mark's Place): Yakitori & Sapporo Beer", photo: "food-photos/2026-09-04-dinner-ohtaisho-skewers.jpeg",
    description: "Izakaya dinner at Oh Taisho's (yakitoritaishony.com), logged retroactively 2026-09-18 — a 12oz Sapporo Premium Beer, a grilled soy-glazed rice ball (yaki onigiri) with pickled radish, 3 pork belly (buta bara) skewers, 2 tsukune (chicken meatball) skewers, 1 bacon-wrapped asparagus (asparabacon) skewer, 1 Berkshire pork sausage skewer, and a cabbage side with dipping sauce. No menu/nutrition data from the restaurant, so every component is a visual estimate from typical yakitori-skewer and izakaya-side reference values — wider uncertainty than usual, especially for the tare-glazed items where sauce quantity varies a lot by skewer.",
    calories: 1490, protein: 65, carbs: 91, fat: 80, sodium: 2460, sodiumNote: "Estimated, but flagged as high — tare glaze (soy-based) on the rice ball, tsukune, and pork belly, plus the sausage and cabbage dipping sauce, stack up fast at an izakaya. This single dinner is roughly a full day's sodium guideline on its own; worth keeping in mind given the Lisinopril/Nifedipine, same flag as the recent BBQ lunch." },
  { date: "2026-09-08", time: "09:28", name: "Eggs Over-Hard (No Salt) & Sausage Patty", photo: "food-photos/2026-09-08-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast, back on track after the holiday weekend (Sep 5-7 not logged, by request). 2 large eggs, over-hard, no salt + 1 breakfast sausage patty (~2oz) — same combo reused directly.",
    calories: 350, protein: 21, carbs: 2, fat: 29, sodium: 550 },
  { date: "2026-09-08", time: "09:46", name: "Whole Foods 365 Organic Reduced Fat & Sodium Popcorn", photo: "food-photos/2026-09-08-snack-popcorn-cup.jpeg",
    description: "3 small (~8oz) paper cups of popcorn — same product/formulation as the Sep 3 popcorn snack (identical label: 140 cal/6g fat/85mg sodium/18g carb/3g fiber/3g protein per 3 2/3-cup, 28g serving). Same per-cup scaling convention (1 small cup ≈ 1 label cup): 3/3.667 × label values.",
    calories: 115, protein: 2, carbs: 15, fat: 5, sodium: 70 },
  { date: "2026-09-08", time: "11:53", name: "Shrimp, Hard Boiled Eggs & Chobani Blueberry Yogurt", photo: "food-photos/2026-09-08-lunch-shrimp.jpeg",
    description: "0.36 lb (163g, scale-weighed) herb-seasoned shrimp, no butter/label — macros scaled from the established Aug 4 herb-seasoned-shrimp rate (180 cal/36g protein/2g carb/3g fat/350mg sodium per 0.33 lb). Made Here \"Eggs, Romaine\" pack, 2 hard boiled eggs + romaine (114g net wt, label exact — see food-photos/2026-09-08-lunch-egg-ingredients-label.jpeg). Chobani Greek Yogurt Blueberry, 1 container (150g), label exact.",
    calories: 456, protein: 64, carbs: 18, fat: 13, sodium: 567, sodiumNote: "Shrimp estimate is scaled, not labeled — eggs and yogurt are exact from their labels." },
  { date: "2026-09-08", time: "20:26", name: "Panko-Crusted Fluke (Self-Caught) & Spring Mix Salad", photo: "food-photos/2026-09-08-dinner-panko-fluke-salad.jpeg",
    description: "Fluke fillet(s) from a fishing trip, panko-breaded and baked — no label/receipt, raw weight confirmed by Bobby at ~6-8oz (used 7oz/198g midpoint): USDA flatfish raw reference (91 cal/18.8g protein/1.2g fat per 100g) plus an estimated panko/egg-wash/light-oil breading (~180 cal/7g protein/22g carb/8g fat). Side salad: spring mix/spinach with avocado, dried cranberries, and a mixed nut medley (almonds, walnuts, pistachios, pecans — looks like TJ's trail mix tossed in) with a light vinaigrette — all portions sized by eye from the photo, no label. Rough visual estimate overall, not label-exact.",
    calories: 667, protein: 50, carbs: 43, fat: 33, sodium: 700, sodiumNote: "Estimated throughout — breading salt, trail mix salt, and vinaigrette are the main assumed sodium sources; no label to check against." },
  { date: "2026-09-09", time: "13:00", name: "Dainobu Chicken Karaage over Rice, Sesame Dango & Chobani Blueberry Yogurt", photo: "food-photos/2026-09-09-lunch-karaage-rice.jpeg",
    description: "No breakfast today. Chicken karaage (fried, soy-marinated chicken thigh) over white rice with a spicy mayo drizzle, from Dainobu (56th St) — no receipt/menu, so averaged from 3 comparable restaurant chicken-karaage-rice-bowl references (~832 cal/28g protein/102g carb/33g fat average) plus the visible extra spicy mayo drizzle on top (~150 cal/15g fat). Sesame Dango, 5 pieces (99g package, black sesame paste-filled mochi balls) — our label's nutrition panel was torn/illegible, so scaled from the equivalent Sakuraya Sesame Dango product (80 cal/1g protein/14g carb/1.5g fat/30mg sodium per piece) × 5. Chobani Greek Yogurt Blueberry, 1 container (150g), label exact.",
    calories: 1510, protein: 45, carbs: 188, fat: 56, sodium: 1705, sodiumNote: "Karaage/rice/mayo and dango sodium are both estimated (soy marinade, mayo, and packaged-dango salt) — only the yogurt is label-exact. Wide-than-usual uncertainty since neither main item had a readable nutrition panel." },
  { date: "2026-09-09", time: "16:30", name: "Whole Foods 365 Organic Reduced Fat & Sodium Popcorn", photo: "food-photos/2026-09-08-snack-popcorn-cup.jpeg",
    description: "3 small (~8oz) paper cups of popcorn — same product/formulation/cup size as the Sep 3 and Sep 8 popcorn snacks (identical label: 140 cal/6g fat/85mg sodium/18g carb/3g fiber/3g protein per 3 2/3-cup, 28g serving). Same per-cup scaling convention: 3/3.667 × label values. Time is a rough placeholder — not logged live.",
    calories: 115, protein: 2, carbs: 15, fat: 5, sodium: 70 },
  { date: "2026-09-09", time: "20:03", name: "Trader Joe's Trail Mix", photo: "food-photos/2026-09-09-snack-trailmix-bowl.jpeg",
    description: "2 tbsp (~20g) of a nut-heavy Trader Joe's trail mix (almonds, walnuts, pistachios, pumpkin seeds, dried cranberries/cherries) — no label photo, estimated from a generic nuts+seeds+dried-fruit trail mix reference (~460 cal/100g) scaled to the small portion shown.",
    calories: 90, protein: 2, carbs: 9, fat: 6, sodium: 30, sodiumNote: "Estimated — unclear if the nuts are salted; assumed lightly salted." },
  { date: "2026-09-09", time: "20:21", name: "Rice Protein, Peanut Butter & Almond Milk Shake (No Banana)", photo: "food-photos/2026-09-09-shake-pb-almond-milk-rice-protein.jpeg",
    description: "3 scoops rice protein + 3 tbsp chunky peanut butter + ice + almond milk, no banana — same recipe as the Aug 8 4:45 PM shake (3 tbsp PB, no banana), macros reused directly.",
    calories: 740, protein: 62, carbs: 21, fat: 32, sodium: 365 },
  { date: "2026-09-09", time: "20:31", name: "Steak, Avocado, Broccoli, Sweet Potato & Garlic Naan", photo: "food-photos/2026-09-09-dinner-steak-avocado-broccoli-sweetpotato-naan.jpeg",
    description: "Pan-seared steak (~4-5oz cooked) topped with caramelized onions, a couple avocado slices, steamed broccoli, one round of roasted sweet potato, and a sliver of garlic naan — homemade, no label/receipt, all portions sized by eye from the photo. Rough visual estimate, not label-exact.",
    calories: 724, protein: 44, carbs: 54, fat: 38, sodium: 454, sodiumNote: "Estimated throughout — naan and any salt on the steak/onions are the likely main sodium sources; no label to check against." },
  { date: "2026-09-10", time: "09:27", name: "Eggs Over-Hard (No Salt), Sausage Patty & PB Banana Rice Protein Shake", photo: "food-photos/2026-09-10-breakfast-eggs-sausage.jpeg",
    description: "2 large eggs, over-hard, no salt + 1 breakfast sausage patty (~2oz), same recurring combo, macros reused directly. Plus a Rice Protein, Peanut Butter & Banana Shake: 3 scoops rice protein + 6 tsp (2 tbsp) chunky peanut butter + 1 banana + almond milk + ice in a 700ml blender cup — standard recipe, macros reused directly from the August 1 post-workout shake baseline.",
    calories: 1100, protein: 80, carbs: 48, fat: 51, sodium: 841, sodiumNote: "Sausage patty and the shake's almond milk/rice protein are the main sodium sources — nothing unusual." },
  { date: "2026-09-10", time: "19:30", name: "Mamoun's Falafel — 2 Shawarma Sandwiches", photo: "",
    description: "2 traditional lamb shawarma sandwiches from Mamoun's Falafel (mamouns.com/menu) — thinly sliced rotisserie lamb in pita with lettuce, tomato, pickles, and a creamy garlic sauce (per the photo; Mamoun's traditional sandwiches normally come with tahineh, but this one looks like the garlic sauce swap/addition). Mamoun's doesn't publish nutrition facts, so this is a generic-reference estimate for a fully-loaded lamb shawarma pita sandwich (~550 cal/30g protein/55g carb/25g fat each, published ranges run 400-700 cal depending on sauce/bread), doubled for 2 sandwiches — wider-than-usual estimate. Confirmed by Bobby as Sep 10 dinner.",
    calories: 1100, protein: 60, carbs: 110, fat: 50, sodium: 1800, sodiumNote: "Estimated — garlic/tahineh sauce and pita are the likely main sodium sources; no Mamoun's nutrition label exists to check against.",
    note: "Photo received but not saved to food-photos — the upload didn't sync to the file system this session; re-send if you want it archived." },
  { date: "2026-09-11", time: "09:33", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-09-11-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty (~2oz), macros reused directly. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container), label-exact. Plus a Sun Chips Garden Salsa 1oz single-serve bag, label-exact — same product/rate as prior Sun Chips Garden Salsa entries, macros reused directly.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "Sausage patty (550mg) is the main sodium source; yogurt (55mg) and chips (140mg) are minor, both label-exact." },
  { date: "2026-09-11", time: "12:15", name: "Chicken Salad, Jerk Shrimp & Chobani Strawberry Yogurt", photo: "food-photos/2026-09-11-lunch-chickensalad-scale.jpeg",
    description: "Deli chicken salad (0.36 lb / 163g, mayo-based, from a self-serve case — no label, generic-reference estimate at ~300 cal/100g for a mayo-heavy deli-style chicken salad) and Jerk Shrimp (0.31 lb / 141g, soy-marinade per the case label's allergen note — scaled from the established herb-seasoned-shrimp baseline but with carbs/sodium bumped up for the jerk marinade's sugar and soy sauce). Plus a second Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g), label-exact, same product as this morning's breakfast yogurt.",
    calories: 770, protein: 73, carbs: 25, fat: 44, sodium: 1240, sodiumNote: "Weights are exact (0.36 lb chicken salad, 0.31 lb shrimp, both from the photo scale readings) — the per-gram nutrition rate is estimated since neither product has a label, only the deli case's allergen tags (shrimp: soy). Chicken salad's mayo content is the largest sodium contributor." },
  { date: "2026-09-11", time: "15:31", name: "Rice Protein, Peanut Butter & Banana Shake (with Creatine)", photo: "food-photos/2026-09-11-shake-pb-banana-rice-protein-creatine.jpeg",
    description: "3 scoops rice protein + 6 tsp (2 tbsp) chunky peanut butter + 1 banana + almond milk + ice — standard recipe, macros reused directly from the established baseline. New this time: 1 tsp creatine monohydrate added — no calorie/macro impact, plain creatine monohydrate is negligible (0 cal/carb/protein/fat per typical label).",
    calories: 750, protein: 59, carbs: 46, fat: 22, sodium: 291, sodiumNote: "Almond milk and rice protein are the main sodium sources — nothing unusual, no change from the standard recipe." },
  { date: "2026-09-11", time: "19:30", name: "Ribeye Steak, Avocado, Broccoli & Sweet Potato", photo: "food-photos/2026-09-11-dinner-ribeye-avocado-broccoli-sweetpotato.jpeg",
    description: "Sliced ribeye steak (~6 slices, pan-seared with garlic slices) with 2 sweet potato wedges (from a round slice), 2 avocado wedges, and steamed broccoli florets, plus a dipping sauce on the side (untouched/unclear if used — not counted). No visible added salt on the veggies; the higher-resolution photo confirms garlic pieces cooked into the steak, slightly bumping the estimate from the first pass. Portions and macros remain a visual estimate, no label. Logged retroactively.",
    calories: 680, protein: 44, carbs: 30, fat: 40, sodium: 340, sodiumNote: "Estimated — steak seasoning plus the cooked garlic are the main likely sodium sources; avocado, broccoli, and sweet potato appear unsalted; dipping sauce not counted since it's unclear if it was used." },
  { date: "2026-09-12", time: "12:15", name: "Grilled Jerk Chicken Leg (Post-Pilates)", photo: "",
    description: "One boneless, skin-on grilled jerk chicken thigh piece from a grocery hot bar, eaten after the 10:31 AM Pilates class. Label on the hot bar tray read \"Grilled Jerk Chicken Legs,\" 260 cal per 4 oz serving (ingredients: chicken legs, expeller pressed canola oil, organic Caribbean jerk seasoning — sea salt, paprika, garlic, onion, ancho chili, thyme, black pepper, cayenne, rice concentrate, clove, allspice, cinnamon — and green onion). Single piece, confirmed boneless (correcting an earlier bone-in assumption), sized to roughly match the labeled 4 oz serving; calories taken directly from the label, protein/carb/fat split estimated from typical skin-on dark-meat chicken since no macro breakdown was posted. Photo received but not saved to food-photos — re-send if you want it archived.",
    calories: 260, protein: 23, carbs: 2, fat: 18, sodium: 480, sodiumNote: "Estimated — no sodium value on the label; jerk seasoning lists sea salt as its first ingredient, so this is a moderate-to-high estimate for a single seasoned, skin-on piece." },
  { date: "2026-09-12", time: "15:00", name: "Gai Chicken & Rice: Grilled Chicken Bowl (Double Chicken)", photo: "food-photos/2026-09-12-dinner-gai-chicken-rice-bowl.jpeg",
    description: "After-workout meal at Gai Chicken & Rice (Fulton St) — same grilled/glazed chicken bowl as prior visits (white rice, side salad of lettuce, corn, cherry tomato, cucumber), but this time with a double portion of grilled chicken, served as the usual bowl plus a separate side plate of extra charred chicken pieces. Rice and salad portions assumed unchanged from the established single-portion baseline (Aug 26 entry: 735 cal/46g protein/66g carb/28g fat/715mg sodium for ~6oz chicken + rice + salad); the chicken macros from that baseline are doubled and added back to the unchanged rice/salad macros to account for the extra portion. Time is an estimate, based on the Full-Body C gym session ending 1:49 PM and the surrounding Fitbit walk timestamps (2:21 PM, 3:46 PM) bracketing a walk to and from the restaurant.",
    calories: 1200, protein: 86, carbs: 75, fat: 56, sodium: 1410, sodiumNote: "Estimated and roughly doubled from the single-portion baseline's soy-marinade chicken sodium — no restaurant nutrition data available, so treat as a floor, not a ceiling, especially with the extra chicken portion." },
  { date: "2026-09-13", time: "20:00", name: "Panko-Crusted Fluke (Self-Caught) & Salad", photo: "food-photos/2026-09-13-dinner-panko-fluke-salad.jpeg",
    description: "Two fluke fillets from the fishing trip with the boys, salt-and-pepper seasoned, dredged in flour then panko, air-fried — a noticeably bigger portion than the Sept 8 single-fillet catch, roughly doubled here for two full fillets (~14oz/400g raw combined, visual estimate against the $20 bill in the photo). Side salad: mixed greens (spinach, red leaf) with cherry tomatoes, pumpkin seeds, sesame seeds, sliced almonds, and dried cranberries, lightly dressed — similar composition to the Sept 8 salad, swapping out that day's avocado for cherry tomatoes and pumpkin seeds. Also one small round breaded/fried item on the plate (looks like a fritter or hushpuppy) — unidentified, given a rough placeholder estimate; let me know what it was if you want it corrected. Day otherwise not logged — this was the fishing day expected to include cold cut sandwiches, beer, and chips, none of which were detailed.",
    calories: 1130, protein: 97, carbs: 80, fat: 43, sodium: 800, sodiumNote: "Estimated throughout — breading salt, salad dressing/seeds, and the unidentified fried item are the main assumed sodium sources; no label to check against." },
  { date: "2026-09-13", time: "13:00", name: "2 Deli Hero Sandwiches (Fishing Trip)", photo: "",
    description: "No photo — logged from Bobby's description: two 8-inch hero sandwiches, each with 2 thin slices Boar's Head Lower Sodium ham, 2 thin slices Boar's Head Honey Turkey, and 2 thin slices salami, no mayo. No other toppings mentioned, so assumed bread and meat only. Macros estimated per standard Boar's Head deli nutrition (thin slices, ~0.5oz ham/turkey and ~0.25oz salami per slice) plus a generic 8\" Italian hero roll (~300 cal each) — no labels or receipts, fully estimated. Time is a rough midday placeholder for the fishing trip.",
    calories: 810, protein: 46, carbs: 116, fat: 15, sodium: 2290, sodiumNote: "Estimated — bread and salami are the biggest contributors even with the lower-sodium ham; turkey adds a fair amount too. Treat as a rough figure, not label-exact." },
  { date: "2026-09-14", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty & Chobani Strawberry Yogurt", photo: "food-photos/2026-09-14-breakfast-eggs-sausage.jpeg",
    description: "Usual office breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Greek Yogurt, Strawberry on the Bottom (150g container), label-exact.",
    calories: 460, protein: 32, carbs: 17, fat: 29, sodium: 605, sodiumNote: "Sausage patty (550mg) is the main sodium source; yogurt (55mg, label-exact) is minor." },
  { date: "2026-09-14", time: "12:30", name: "Chick-fil-A 4-Count Chicken Strips Meal & Chobani Blueberry Yogurt", photo: "food-photos/2026-09-14-lunch-chickfila-strips-fries.jpeg",
    description: "Chick-fil-A 4-count Chicken Strips with a medium Waffle Potato Fries and a Barbeque sauce packet — no receipt, so calories/macros are estimated from Chick-fil-A's typically published nutrition info for these standard menu items rather than confirmed against today's exact order (fry size assumed medium based on the cup in the photo). Plus a Chobani Non-Fat Greek Yogurt, Blueberry on the Bottom (150g container), label-exact.",
    calories: 885, protein: 45, carbs: 87, fat: 38, sodium: 1505, sodiumNote: "Estimated from Chick-fil-A's published nutrition — chicken strips and BBQ sauce packet are the main contributors, with fries adding a moderate amount; yogurt's 55mg is label-exact and minor by comparison." },
  { date: "2026-09-14", time: "16:25", name: "Rice Protein, Peanut Butter & Banana Shake (with Creatine)", photo: "food-photos/2026-09-14-shake-pb-banana-rice-protein-creatine.jpeg",
    description: "3 scoops rice protein + 6 tsp (2 tbsp) peanut butter + 1 banana + unsweetened almond milk + ice — standard recipe, macros reused directly from the established baseline. Plus 1.5 tsp creatine monohydrate (up slightly from the usual 1 tsp) — still no meaningful calorie/macro impact, plain creatine monohydrate is negligible.",
    calories: 750, protein: 59, carbs: 46, fat: 22, sodium: 291, sodiumNote: "Almond milk and rice protein are the main sodium sources — nothing unusual, no change from the standard recipe." },
  { date: "2026-09-15", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty & Chobani Strawberry Yogurt", photo: "food-photos/2026-09-15-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container), label-exact.",
    calories: 460, protein: 32, carbs: 17, fat: 29, sodium: 605, sodiumNote: "Sausage patty (550mg) is the main sodium source; yogurt (55mg, label-exact) is minor." },
  { date: "2026-09-15", time: "13:00", name: "BBQ Shrimp, 2 Hard Boiled Eggs, Chobani Blueberry Yogurt, Sun Chips & Gummy Bears", photo: "food-photos/2026-09-15-lunch-shrimp-eggs-box.jpeg",
    description: "0.39 lb BBQ shrimp from the office cafe salad bar (self-serve case labeled \"Waldorf Chicken / Tuna Salad / BBQ Shrimp,\" no nutrition panel) — macros scaled from the established herb-seasoned-shrimp rate (180 cal/36g protein/2g carb/3g fat/350mg sodium per 0.33 lb), then bumped up for the BBQ glaze's added sugar and sodium since a sauced preparation runs higher on both than plain herb seasoning. Plus 2 whole hard boiled eggs (standard reused baseline: 156/12.6/1.1/10.6/124), a Chobani Non-Fat Greek Yogurt Blueberry (150g, label-exact), a Sun Chips Garden Salsa 1.5oz bag (label-exact per photo: 140 cal/2g protein/18g carb/6g fat/140mg sodium), and 2 small pouches Black Forest Organic Gummy Bears (same product/rate as prior entries, 40 cal/9g carb/0g fat/~0g protein/0mg sodium per pouch).",
    calories: 740, protein: 69, carbs: 62, fat: 21, sodium: 880, sodiumNote: "Estimated for the shrimp only (BBQ glaze, no label) — everything else is label-exact or a reused baseline. Shrimp and Sun Chips are the two biggest sodium contributors." },
  { date: "2026-09-15", time: "14:00", name: "Smash Foods Jam-Packed Bites — Sunflower Butter & Strawberry", photo: "food-photos/2026-09-15-snack-smashfoods-strawberry-front.jpeg",
    description: "1 package (5 bites, 50g) — dates, sunflower butter, oat flour, strawberry juice concentrate, date powder, chia seeds, sea salt, vanilla powder, fruit pectin. Label-exact.",
    calories: 220, protein: 6, carbs: 28, fat: 9, sodium: 170, sodiumNote: "Label-exact, 170mg — moderate for a snack, not a concern given the source (sea salt in a whole-food recipe, not a processed-food sodium load)." },
  { date: "2026-09-15", time: "19:45", name: "Half Whole Foods Classic Rotisserie Chicken", photo: "food-photos/2026-09-15-dinner-wholefoods-chicken.jpeg",
    description: "Half a Whole Foods Market Classic Rotisserie Chicken (chicken, organic salt & pepper blend only, packed 09.15.26), net wt 1lb 12oz (794g) whole bird including bone — identical product/weight to the Aug 4 entry, macros reused directly from that established calculation (label: 200 cal/18g protein/14g fat/0g carb/360mg sodium per 3oz edible serving; half the bird's edible meat+skin estimated at ~278g/~3.3 servings, assuming ~70% edible yield). Bobby photographed what was left on the plate, not the portion eaten, so the eaten half is inferred from his stated \"half the chicken,\" not visually confirmed.",
    calories: 650, protein: 58, carbs: 0, fat: 46, sodium: 1160, sodiumNote: "Confirmed via label — Whole Foods rotisserie chicken runs 360mg sodium per 3oz, well above home-roasted (brined/seasoned before cooking). Single biggest sodium contributor of the day." },
  { date: "2026-09-16", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips", photo: "food-photos/2026-09-16-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Logged retroactively 2026-09-18.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "Sausage patty (550mg) is the main sodium source; yogurt (55mg) and Sun Chips (140mg) both label-exact and minor by comparison." },
  { date: "2026-09-16", time: "12:30", name: "Company BBQ: Brisket, Pulled Pork, Green Beans & Cornbread", photo: "food-photos/2026-09-16-lunch-bbq-brisket-pulledpork.jpeg",
    description: "Catered company BBQ, no menu/nutrition info available — fully a visual portion estimate, wider uncertainty than usual. ~3oz smoked brisket (bark visible, some fat), ~4.5oz sauced pulled pork, ~1 cup Southern-style green beans cooked with diced onion (likely with bacon/ham fat and added salt, typical of this style), and 2 pieces cornbread (~2.5oz total). No receipt, no label — estimated from typical values for each component at a catered BBQ.",
    calories: 900, protein: 52, carbs: 57, fat: 48, sodium: 2000, sodiumNote: "Estimated, but flagged as notably high — Southern-style green beans, BBQ sauce on the pulled pork, and a dry-rub bark on the brisket are all salt-heavy prep styles, and this is a single-meal total near the daily 2,300mg sodium guideline on its own. Worth keeping in mind given the Lisinopril/Nifedipine." },
  { date: "2026-09-16", time: "19:30", name: "Whole Foods Rotisserie Chicken (Leg & Thigh) & Side Salad", photo: "food-photos/2026-09-16-dinner-wholefoods-chicken-salad.jpeg",
    description: "A Whole Foods Classic Rotisserie Chicken leg quarter (thigh + drumstick, salt & pepper only, skin-on) — same product as the Aug 4 entry, scaled from that label (200 cal/18g protein/14g fat/0g carb/360mg sodium per 3oz edible serving) assuming ~5.5oz edible meat+skin for a leg quarter. Plus a homemade-looking side salad — baby spinach/mixed greens, cherry tomatoes, almonds, pumpkin seeds, walnuts, sesame seeds, and what looks like dried cranberries or roasted beets, dressed in a glossy vinaigrette. No label for the salad (nut/seed content estimated as generous based on the photo), so this half of the meal carries more uncertainty than the chicken.",
    calories: 705, protein: 39, carbs: 20, fat: 51, sodium: 820, sodiumNote: "Chicken (label-based estimate) and the vinaigrette are the two main sodium sources; the nuts/seeds/greens themselves are low-sodium." },
  { date: "2026-09-17", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips", photo: "food-photos/2026-09-17-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Logged retroactively 2026-09-18 (\"yesterday's breakfast\").",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "Sausage patty (550mg) is the main sodium source; yogurt (55mg) and Sun Chips (140mg) both label-exact and minor by comparison." },
  { date: "2026-09-17", time: "13:00", name: "Shrimp, 2 Hard Boiled Eggs, Chobani Raspberry Yogurt & Lemon Raspberry Cheesecake", photo: "food-photos/2026-09-17-lunch-shrimp-eggs.jpeg",
    description: "0.36 lb shrimp (plain/lightly seasoned, no visible sauce or butter) — same weight as the Sept 8 lunch, so macros scaled from the established herb-seasoned-shrimp rate (180 cal/36g protein/2g carb/3g fat/350mg sodium per 0.33 lb) the same way. Plus 2 whole hard boiled eggs (standard reused baseline: 156/12.6/1.1/10.6/124, no romaine pack this time) and a Chobani Non-Fat Greek Yogurt Raspberry (150g, label-exact: 110 cal/12g protein/15g carb/0g fat/80mg sodium — note this flavor's label differs slightly from the strawberry variant used on other days, 80mg sodium vs. 55mg). Dessert: a Made Here Lemon Raspberry Cheesecake (shortbread base, raspberry jam layer, cheesecake, white chocolate curls) — the catering label photographed shows all zeros (Cal 0, Net Weight: 0), clearly a broken/placeholder label rather than real data, so this is a from-scratch visual estimate for a rich individual bakery cheesecake (~420 cal/30g fat/34g carb/5g protein/220mg sodium for a full ~4oz portion), of which Bobby ate about 60% (~252 cal/18g fat/20g carb/3g protein/132mg sodium) — wider-than-usual uncertainty given there's no usable label or restaurant data at all for this item.",
    calories: 714, protein: 67, carbs: 38, fat: 32, sodium: 718, sodiumNote: "Shrimp is the single biggest contributor (scaled estimate, no label); the cheesecake's sodium is also a rough estimate. Eggs and yogurt are exact/reused baselines." },
  { date: "2026-09-17", time: "19:30", name: "Gai Chicken & Rice: Grilled Chicken Bowl", photo: "food-photos/2026-09-17-dinner-gai-chicken-rice-bowl.jpeg",
    description: "Dinner at Gai Chicken & Rice (Fulton St) — grilled/glazed chicken over white rice (mix of a heavily charred piece and a lighter roasted piece), with the usual side salad of lettuce, corn, cherry tomatoes, and cucumber. Logged retroactively 2026-09-18 (\"yesterday's dinner\"). Confirmed by Bobby as the standard single-chicken dinner plate despite the generous look in the photo, so macros stay at the established single-portion baseline (Aug 26 entry: 735 cal/46g protein/66g carb/28g fat/715mg sodium for ~6oz chicken + rice + salad). Time is a rough estimate (no Fitbit walk timestamp available for the 17th yet), based on the usual dinner timing for this recurring meal.",
    calories: 735, protein: 46, carbs: 66, fat: 28, sodium: 715, sodiumNote: "Estimated — no restaurant nutrition data available; soy-based marinades on grilled chicken like this typically run high in sodium, so treat this as a floor, not a ceiling." },
  { date: "2026-09-19", time: "12:30", name: "Whole Foods Hot Bar: Roasted Pork with Grilled Pineapple & Lime + Apple Pie Cookie", photo: "food-photos/2026-09-19-lunch-roasted-pork-pineapple-tray.jpeg",
    description: "0.64 lb (10.24 oz) Whole Foods hot bar Roasted Pork with Grilled Pineapple & Lime, weighed on the store scale. Label gives only calories and serving size (280 cal per 4oz), no protein/carb/fat/sodium breakdown, so those are a from-scratch estimate built from the ingredient list (pork, canola oil, chicken broth concentrate, pineapple, Cuban mojo seasoning with sea salt/garlic/oregano/citrus) at roughly 24g protein/8g carb/17g fat/480mg sodium per 4oz, scaled by 2.56x for the 10.24oz portion — wider uncertainty than a full nutrition label. Plus 1 Apple Pie Cookie (bakery shortbread with apple jam filling and streusel/sugar topping, label gives 170 cal per 1 ea only, no macro breakdown — estimated ~23g carb/8g fat/2g protein/70mg sodium typical for this style of cookie).",
    calories: 887, protein: 63, carbs: 43, fat: 52, sodium: 1299, sodiumNote: "Pork sodium is a built-up estimate (chicken broth concentrate + salt + Cuban mojo seasoning, no label breakdown) and the biggest single contributor — treat the ~1,300mg total as approximate but likely in the right range, and notably high for one meal given the Lisinopril/Nifedipine." },
  { date: "2026-09-19", time: "19:00", name: "Family Dinner: Sausage, Pepperoni & Ham Pizza, No Cheese (4 slices)", photo: "food-photos/2026-09-19-dinner-pizza-sausage-pepperoni-ham.jpeg",
    description: "4 slices of a large, thick artisanal-crust pizza shared with family at a restaurant — the pie was half regular, half no-cheese, and Bobby ate from the no-cheese half: sausage crumbles, pepperoni, and ham/Canadian bacon rounds, diced tomato, fresh herbs, and red sauce directly on the crust with no melted cheese layer. No breakfast this day (confirmed) and no menu/nutrition data available, so portion and macros are a from-scratch visual estimate for 4 slices of a generously topped, three-meat, thick-crust no-cheese pizza — hard to gauge exact size as Bobby noted, so treat this as directionally right rather than precise.",
    calories: 1120, protein: 44, carbs: 136, fat: 48, sodium: 2920, sodiumNote: "High — three cured/processed meats (sausage, pepperoni, ham) plus tomato sauce on 4 slices, even without cheese in the mix. Worth being aware of given the Lisinopril/Nifedipine, even though this was a one-off family meal, not a daily pattern." },
  { date: "2026-09-20", time: "12:30", name: "Whole Foods Hot Bar: Oven Roasted Turkey + 2 Hard Boiled Eggs", photo: "food-photos/2026-09-20-lunch-turkey-eggs-box.jpeg",
    description: "~4oz Whole Foods hot bar Oven Roasted Turkey (label-exact ingredients: turkey breast, water, <2% sea salt and cane sugar — a plain, lean whole-muscle turkey, not processed deli-style) plus 2 whole hard boiled eggs (standard reused baseline). Label gives only 80 cal per 3oz serving, no protein/carb/fat/sodium breakdown, so those are estimated from the very short, lean ingredient list and scaled to the visually-estimated ~4oz portion (no scale photo this time, so portion size carries more uncertainty than the Sept 19 pork).",
    calories: 263, protein: 36, carbs: 2, fat: 12, sodium: 657, sodiumNote: "Light day so far on sodium — the turkey's ingredient list (just sea salt, no broth/brine additives) suggests it's on the lower end for a deli-style meat, and the eggs are a known-low baseline." },
  { date: "2026-09-20", time: "19:00", name: "Ground Beef with Onions, Baked Sweet Potato & Avocado", photo: "",
    description: "No photo — described by Bobby: about 1 cup cooked ground beef sautéed with onions, half a baked sweet potato, and about half an avocado. No lean/fat percentage given for the beef, so estimated as a typical 80/20 blend; onion quantity/seasoning also unspecified, so this is a from-scratch estimate on all fronts, wider uncertainty than a photographed or labeled meal.",
    calories: 790, protein: 61, carbs: 26, fat: 53, sodium: 480, sodiumNote: "Naturally low unless the beef was salted heavily during cooking — no seasoning info given, so this assumes light/moderate salt. Avocado and sweet potato are both inherently low-sodium." },
  { date: "2026-09-20", time: "21:30", name: "Rice Protein, Peanut Butter & Banana Shake", photo: "",
    description: "Almond milk + ice + 3 scoops rice protein + 1 banana + 2 tbsp peanut butter (the last of what he had). Standard recipe, macros reused directly from the established August 1 post-workout shake baseline. No photo shared; time is an estimate (evening, after dinner).",
    calories: 750, protein: 59, carbs: 46, fat: 22, sodium: 291 },
  { date: "2026-09-21", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty & Chobani Raspberry Yogurt", photo: "food-photos/2026-09-21-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Raspberry on the Bottom (150g container, label-exact: 110 cal/12g protein/15g carb/0g fat/80mg sodium — matches the same flavor's label used on Sep 17).",
    calories: 460, protein: 33, carbs: 17, fat: 29, sodium: 630, sodiumNote: "Sausage patty (550mg) is the main sodium source; yogurt (80mg) is label-exact and minor by comparison." },
  { date: "2026-09-21", time: "12:30", name: "Tandori Shrimp, 2 Hard Boiled Eggs & Sun Chips", photo: "food-photos/2026-09-21-lunch-shrimp-eggs-tray.jpeg",
    description: "0.34 lb Tandori Shrimp from a salad bar (scale-weighed, net/tared), scaled from the established herb-seasoned-shrimp rate (180 cal/36g protein/2g carb/3g fat/350mg sodium per 0.33 lb) the same way prior shrimp lunches have been — tandoori spice profile is broadly similar in macro terms, though the sodium could run a bit higher with a yogurt-based marinade, not reflected in this estimate. Plus a pre-packaged 2 hard boiled eggs + romaine (arugula-looking greens in the photo, but the container's label explicitly says 'Ingredients: Eggs, Romaine' — trusting the label) container, label-exact: 150 cal/13g protein/1g carb/10g fat/130mg sodium for the whole 114g package. Plus a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium, same product as prior breakfasts).",
    calories: 476, protein: 52, carbs: 21, fat: 19, sodium: 631, sodiumNote: "Shrimp sodium is a scaled estimate and could run higher given the tandoori marinade; eggs+romaine and Sun Chips are both label-exact." },
  { date: "2026-09-21", time: "19:00", name: "Pork Chop with Spring Mix Salad, Avocado & Red Wine Vinegar Dressing", photo: "food-photos/2026-09-21-dinner-porkchop-salad-avocado.jpeg",
    description: "A sliced boneless pork chop (~5oz cooked, black pepper only, no visible added salt), estimated from a lean pork loin baseline. Plus a spring mix salad (spinach/frisee/mesclun blend) with roughly half an avocado sliced in, a few cherry tomato halves, and a light red wine vinegar dressing — no label, so this side is a from-scratch visual estimate.",
    calories: 530, protein: 43, carbs: 16, fat: 35, sodium: 182, sodiumNote: "Naturally low — no salt visible on the pork, and the dressing looks light. Lowest-sodium meal logged in a while." },
  { date: "2026-09-21", time: "20:00", name: "Trader Joe's Peanut Butter Chewy Coated & Drizzled Granola Bar", photo: "food-photos/2026-09-21-snack-pb-granola-bar-front.jpeg",
    description: "1 bar (35g), label-exact: 170 cal/4g protein/20g carb/8g fat/85mg sodium.",
    calories: 170, protein: 4, carbs: 20, fat: 8, sodium: 85 },
  { date: "2026-10-03", time: "12:00", name: "2-Egg Spring Mix Omelette & 4 Strips Thin Bacon", photo: "food-photos/2026-10-03-brunch-eggs-spring-mix-bacon.jpeg",
    description: "2 large eggs folded into an omelette with a handful of spring mix (mixed baby greens, likely including some radicchio per the reddish leaf visible), cooked with a small amount of oil, no label/scale — visual estimate. Plus 4 strips of thin-cut bacon, cooked crispy. First meal logged since Sep 21, a 12-day gap in food logging.",
    calories: 345, protein: 24, carbs: 2, fat: 27, sodium: 745, sodiumNote: "Bacon is the dominant sodium source (~600mg for 4 strips); eggs and spring mix are both minor. Visual estimate, no labels or scale." },
  { date: "2026-10-03", time: "14:00", name: "2 Onigiri (Tuna Mayo & Karaage Chicken)", photo: "food-photos/2026-10-03-lunch-onigiri-tuna-mayo.jpeg",
    description: "2 Japanese-style onigiri wrapped in nori from Obentoyasan: one Tuna Mayo (cooked tuna with mayo), one Karaage (Japanese fried chicken, one piece). The shop's menu PDF lists flavors/prices but no nutrition data, so this is a from-scratch visual estimate: ~110g cooked rice each (~145 cal/31g carb), plus roughly 1 tbsp mayo and ~20g tuna for the tuna mayo, and a single ~35g piece of karaage for the chicken one. Per onigiri: tuna mayo ~240 cal/8g protein/33g carb/9g fat/~400mg sodium; karaage ~240 cal/9g protein/33g carb/7g fat/~420mg sodium. Time is an estimate (between the brunch and snack photos).",
    calories: 480, protein: 17, carbs: 66, fat: 16, sodium: 820, sodiumNote: "Estimate only, no label or menu nutrition data. Sodium could run higher than this if the rice is lightly salted (shio-style) or the karaage marinade is soy-heavy." },
  { date: "2026-10-03", time: "15:00", name: "PayDay Peanut Caramel Bar", photo: "food-photos/2026-10-03-snack-payday-front.jpeg",
    description: "1 bar (52g), label-exact: 250 cal/6g protein/29g carb/13g fat/115mg sodium (22g total sugars, 20g added). Snack time is an estimate (afternoon, between the brunch and dinner photos).",
    calories: 250, protein: 6, carbs: 29, fat: 13, sodium: 115 },
  { date: "2026-10-03", time: "19:00", name: "Chipotle Carnitas Burrito (Brown Rice, Pinto Beans, Salsas, Sour Cream, Fajita Veggies, Romaine)", photo: "food-photos/2026-10-03-dinner-chipotle-carnitas-burrito.jpeg",
    description: "Chipotle carnitas burrito, all ingredients summed from Chipotle's official published nutrition facts (US-Nutrition-Facts-Paper-Menu-3-2025.pdf), standard portions: flour tortilla (320 cal/600mg), carnitas 4oz (210/450), cilantro-lime brown rice 4oz (210/190), pinto beans 4oz (130/210), fresh tomato salsa 4oz (25/550), roasted chili-corn salsa 4oz (80/330), sour cream 2oz (110/30), fajita veggies 2oz (20/150), romaine 1oz (5/0). Totals match the chipotle.com nutrition calculator for the same build (1110 cal/39g fat/49g protein/135g carbs). Real-world portions can vary from the standard serving sizes.",
    calories: 1110, protein: 49, carbs: 135, fat: 39, sodium: 2510, sodiumNote: "One meal alone exceeds the 2,300mg daily ceiling. Biggest contributors: the burrito flour tortilla (600mg), fresh tomato salsa (550mg, unusually high for a salsa), carnitas (450mg), and roasted chili-corn salsa (330mg). Dropping the fresh tomato salsa alone would cut ~550mg." },
  { date: "2026-10-04", time: "15:00", name: "Gai Chicken & Rice: Grilled Chicken Bowl (Double Chicken)", photo: "food-photos/2026-10-04-dinner-gai-chicken-rice-extra-chicken.jpeg",
    description: "After-gym meal at Gai Chicken & Rice — the usual grilled/glazed chicken bowl over white rice with the side salad (lettuce, corn, cherry tomato, cucumber), plus a separate container of extra grilled chicken (double portion), same setup as the Sept 12 order. Macros reused directly from the Sept 12 double-chicken entry (rice and salad at the established single-portion baseline, chicken doubled). Time is an estimate, shortly after the gym session ended at 2:24 PM.",
    calories: 1200, protein: 86, carbs: 75, fat: 56, sodium: 1410, sodiumNote: "Reused from the Sept 12 double-chicken estimate; the extra chicken and sauce are the main sodium drivers." },
  { date: "2026-10-04", time: "20:00", name: "PayDay Peanut Caramel Bar", photo: "food-photos/2026-10-04-snack-payday-front.jpeg",
    description: "1 bar (52g), label-exact: 250 cal/6g protein/29g carb/13g fat/115mg sodium (same product as Oct 3). Time is an estimate.",
    calories: 250, protein: 6, carbs: 29, fat: 13, sodium: 115 },
  { date: "2026-10-04", time: "21:00", name: "Rice Protein & Peanut Shake (3 Scoops + 1/3 Cup Whole Peanuts)", photo: "food-photos/2026-10-04-shake-protein-peanuts.jpeg",
    description: "3 scoops rice protein + ice + almond milk + 1/3 cup whole peanuts (~49g). No banana and no peanut butter this time. Estimated by taking the established shake baseline (750 cal/59g protein/46g carb/22g fat/291mg sodium), backing out the 2 tbsp peanut butter and banana (leaving ~455 cal/50g protein/12g carb/6g fat/~140mg sodium for the powder + almond milk), then adding ~280 cal/13g protein/8g carb/24g fat for the peanuts. Time is an estimate.",
    calories: 735, protein: 63, carbs: 20, fat: 30, sodium: 145, sodiumNote: "Assumes unsalted peanuts (~5mg). If they were salted, add up to ~290mg." },
  { date: "2026-10-05", time: "10:00", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-10-05-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time is an estimate, shortly before the photos were uploaded at ~10:03 AM.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "Sausage patty (550mg) is the main sodium source; yogurt (55mg) and Sun Chips (140mg) both label-exact and minor by comparison." },
  { date: "2026-10-05", time: "11:00", name: "Community Snacks Sour Cream & Onion Kettle Cooked Potato Chips (2 oz bag)", photo: "food-photos/2026-10-05-snack-community-chips-front.jpeg",
    description: "1 bag (2 oz / 56g, 1 serving per package), label-exact: 300 cal/3g protein/33g carb/18g fat/350mg sodium (3g total sugars, 0g added). Nutrition label photo: food-photos/2026-10-05-snack-community-chips-nutrition.jpeg. Time per Bobby (~11 AM).",
    calories: 300, protein: 3, carbs: 33, fat: 18, sodium: 350 },
  { date: "2026-10-05", time: "12:30", name: "Tuna Salad, 2 Hard Boiled Eggs (on Arugula) & Chobani Blueberry Yogurt", photo: "food-photos/2026-10-05-lunch-tuna-salad-eggs.jpeg",
    description: "0.47 lb mayo-based tuna salad with celery, no label, weighed exact on the scale (see food-photos/2026-10-05-lunch-tuna-salad-scale.jpeg) + 2 whole hard boiled eggs (served on a little arugula, negligible) + a Chobani Non-Fat Greek Yogurt, Blueberry on the Bottom (150g, label-exact: 110 cal/12g protein/15g carb/0g fat/55mg sodium). Tuna salad from the established per-lb rate (840.5 cal/76.8g protein/13.2g carb/57.8g fat/1800mg sodium per lb) = ~395 cal/36g protein/6g carb/27g fat/846mg; eggs from the standard 2-egg baseline (156/12.6/1.1/10.6/124). Time is an estimate, just before the photos were uploaded at ~12:35 PM.",
    calories: 661, protein: 61, carbs: 22, fat: 38, sodium: 1025, sodiumNote: "Tuna salad (~846mg at the established per-lb rate) is the main sodium source; this is the largest tuna portion of the recurring lunch so far." },
  { date: "2026-10-05", time: "19:00", name: "Boar's Head Oven Roasted Turkey Wrap (Spinach Wrap, Lettuce & Tomato)", photo: "",
    description: "No photo, described only: a Boar's Head oven roasted turkey breast wrap in a spinach-flavored wrap with lettuce and tomato, about 7 in long and 2.5 in in diameter (~34 cubic inches, roughly a standard burrito-size 10-12 in wrap rolled tight). Rough estimate, not label-exact: wrap ~200 cal/5g protein/34g carb/5g fat/~550mg sodium; ~4.5 oz turkey at Boar's Head's ~60 cal/12g protein/~440mg sodium per 2 oz = ~135 cal/27g protein/1g carb/2g fat/~900mg sodium; lettuce and tomato ~15 cal/1g protein/3g carb. No condiment or cheese mentioned, none assumed. Time is an estimate (dinner).",
    calories: 350, protein: 33, carbs: 37, fat: 7, sodium: 1450, sodiumNote: "Estimate only. The turkey portion is the biggest uncertainty (a thicker stack adds ~200mg sodium and ~6g protein per extra oz) and the wrap itself is ~400-600mg depending on brand. Any mayo, mustard, or cheese would add more." },
  { date: "2026-10-06", time: "09:50", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-10-06-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time is an estimate, just before the photos were uploaded at ~9:52 AM.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "Sausage patty (550mg) is the main sodium source; yogurt (55mg) and Sun Chips (140mg) both label-exact and minor by comparison." },
  { date: "2026-10-06", time: "12:30", name: "Tuna Salad, 2 Hard Boiled Eggs & Chobani Raspberry Yogurt", photo: "food-photos/2026-10-06-lunch-tuna-salad-scale.jpeg",
    description: "0.34 lb mayo-based tuna salad with celery, no label, weighed exact on the scale + 2 whole hard boiled eggs (not pictured) + a Chobani Non-Fat Greek Yogurt, Raspberry on the Bottom (150g, label-exact: 110 cal/12g protein/15g carb/0g fat/80mg sodium; photo food-photos/2026-10-06-lunch-yogurt-raspberry.jpeg). Tuna salad from the established per-lb rate (840.5 cal/76.8g protein/13.2g carb/57.8g fat/1800mg sodium per lb) = ~286 cal/26g protein/4.5g carb/20g fat/612mg; eggs from the standard 2-egg baseline (156/12.6/1.1/10.6/124). Same tuna/egg total as the Sep 3 and Sep 4 lunches. Time is an estimate (usual lunch time; photos were uploaded at ~3:10 PM).",
    calories: 552, protein: 51, carbs: 21, fat: 30, sodium: 816, sodiumNote: "Tuna salad (~612mg at the established per-lb rate) is the main sodium source; this raspberry yogurt runs 80mg vs 55mg for the strawberry/blueberry ones." },
  { date: "2026-10-06", time: "19:00", name: "Grilled Jerk Chicken Legs (Whole Foods)", photo: "food-photos/2026-10-06-dinner-jerk-chicken-scale.jpeg",
    description: "Whole Foods hot bar Grilled Jerk Chicken, 0.60 lb (9.6 oz) per the checkout scale, all eaten. Labeled 'legs' but actually boneless thighs (same mislabeling as the Aug 11, Aug 29, and Aug 31 entries of this product). Hot bar label confirms 260 cal per 4oz serving (see food-photos/2026-10-06-dinner-jerk-chicken-label.jpeg); macros scaled from the established per-oz rate for this exact item (65 cal / 7.25g protein / 3.75g fat / ~100mg sodium per oz). Dinner time is an estimate.",
    calories: 624, protein: 70, carbs: 1, fat: 36, sodium: 960, sodiumNote: "Jerk seasoning (sea salt is the first ingredient) is the main driver; estimated from the established per-oz rate, no sodium figure on the label." },
  { date: "2026-10-07", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Raspberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-10-07-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Raspberry on the Bottom (150g container, label-exact: 110 cal/12g protein/15g carb/0g fat/80mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time is an estimate (the usual breakfast time); the photos were uploaded at ~9:06 PM.",
    calories: 600, protein: 35, carbs: 35, fat: 35, sodium: 770, sodiumNote: "Sausage patty (550mg) is the main sodium source; the raspberry yogurt (80mg) runs 25mg above the strawberry/blueberry ones, and Sun Chips (140mg) is label-exact." },
  { date: "2026-10-07", time: "11:00", name: "Community Snacks Sour Cream & Onion Kettle Cooked Potato Chips (2 oz bag)", photo: "food-photos/2026-10-07-snack-community-chips-front.jpeg",
    description: "1 bag (2 oz / 56g, 1 serving per package), label-exact: 300 cal/3g protein/33g carb/18g fat/350mg sodium (3g total sugars, 0g added). Same product as Oct 5. Nutrition label photo: food-photos/2026-10-07-snack-community-chips-nutrition.jpeg. Midday snack per Bobby; 11:00 is an estimate.",
    calories: 300, protein: 3, carbs: 33, fat: 18, sodium: 350 },
  { date: "2026-10-07", time: "12:30", name: "Tuna Salad, 2 Hard Boiled Eggs, Chobani Raspberry Yogurt & Nature's Bakery Blueberry Fig Bar", photo: "food-photos/2026-10-07-lunch-tuna-salad-scale.jpeg",
    description: "0.45 lb mayo-based tuna salad with celery, no label, weighed exact on the scale + 2 whole hard boiled eggs (not pictured; standard 2-egg baseline 156 cal/12.6g protein/1.1g carb/10.6g fat/124mg sodium) + a Chobani Non-Fat Greek Yogurt, Raspberry on the Bottom (150g, label-exact: 110 cal/12g protein/15g carb/0g fat/80mg sodium; photo food-photos/2026-10-07-lunch-yogurt-raspberry.jpeg) + a Nature's Bakery Blueberry Fig Bar (1 package, 57g, label-exact: 200 cal/3g protein/38g carb/5g fat/75mg sodium; 19g total sugars, 14g added; photo food-photos/2026-10-07-lunch-fig-bar-blueberry.jpeg). Tuna salad from the established per-lb rate (840.5 cal/76.8g protein/13.2g carb/57.8g fat/1800mg sodium per lb) = ~378 cal/35g protein/6g carb/26g fat/810mg. Bobby confirmed the 2 hard boiled eggs after the first log omitted them. Time is an estimate (usual lunch time; photos were uploaded at ~9:07 PM).",
    calories: 844, protein: 62, carbs: 60, fat: 42, sodium: 1089, sodiumNote: "Tuna salad (~810mg at the established per-lb rate) is the main sodium source; eggs (124mg, standard estimate), yogurt (80mg) and fig bar (75mg, label-exact) add the rest." },
  { date: "2026-10-07", time: "19:30", name: "Grilled Ribeye Steaks (1.5 Steaks)", photo: "food-photos/2026-10-07-dinner-ribeye-steaks.jpeg",
    description: "1.5 ribeye steaks, cooked and served on a plate (three pieces pictured); no sides, sauce or seasoning details given. Portion per Bobby (no raw or cooked weight). Macros are 1.5x the recurring single-steak baseline used across this log (720 cal/65g protein/0g carb/55g fat/380mg sodium per steak, last used for Aug 19), the same approach as the Aug 16 1.5-steak dinner. Dinner time is an estimate (photos were uploaded at ~9:08 PM).",
    calories: 1080, protein: 98, carbs: 0, fat: 83, sodium: 570, sodiumNote: "Estimated from the single-steak baseline assuming light dry seasoning only; real sodium could be higher if the steaks were salted more heavily." },
  { date: "2026-10-13", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-10-13-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time is an estimate (the usual breakfast time).",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "Sausage patty (550mg) is the main sodium source; strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-10-14", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-10-14-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Logged on Oct 15 as 'yesterday's breakfast'; time is an estimate (the usual breakfast time).",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "Sausage patty (550mg) is the main sodium source; strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-10-14", time: "11:00", name: "Community Snacks Sour Cream & Onion Kettle Cooked Potato Chips (2 oz bag)", photo: "food-photos/2026-10-14-snack-community-chips-front.jpeg",
    description: "1 bag (2 oz / 56g, 1 serving per package), label-exact: 300 cal/3g protein/33g carb/18g fat/350mg sodium (3g total sugars, 0g added). Same product as Oct 5 and Oct 7. Nutrition label photo: food-photos/2026-10-14-snack-community-chips-nutrition.jpeg. Logged on Oct 15 as 'yesterday's snack'; 11:00 is an estimate.",
    calories: 300, protein: 3, carbs: 33, fat: 18, sodium: 350 },
  { date: "2026-10-14", time: "12:30", name: "Tuna Salad, 2 Hard Boiled Eggs & Chobani Raspberry Yogurt", photo: "food-photos/2026-10-14-lunch-tuna-salad-scale.jpeg",
    description: "0.37 lb mayo-based tuna salad with celery, no label, weighed exact on the scale (net) + 2 whole hard boiled eggs (halved in the photo; standard 2-egg baseline 156 cal/12.6g protein/1.1g carb/10.6g fat/124mg sodium) + a Chobani Non-Fat Greek Yogurt, Raspberry on the Bottom (150g, label-exact: 110 cal/12g protein/15g carb/0g fat/80mg sodium; photo food-photos/2026-10-14-lunch-yogurt-raspberry.jpeg). Tuna salad from the established per-lb rate (840.5 cal/76.8g protein/13.2g carb/57.8g fat/1800mg sodium per lb) = ~311 cal/28g protein/5g carb/21g fat/666mg. Logged on Oct 15 as 'yesterday's lunch'; time is an estimate (usual lunch time). Egg photo: food-photos/2026-10-14-lunch-tuna-eggs.jpeg.",
    calories: 577, protein: 53, carbs: 21, fat: 32, sodium: 870, sodiumNote: "Tuna salad (~666mg at the established per-lb rate) is the main sodium source; raspberry yogurt (80mg) is label-exact." },
  { date: "2026-10-14", time: "19:00", name: "Ribeye Steak (1 Whole, No Salt) & Small Side Salad", photo: "food-photos/2026-10-14-dinner-ribeye-salad.jpeg",
    description: "1 whole ribeye steak, cooked with no salt, cut up on the plate; no weight given. Macros from the recurring single-steak baseline used across this log (720 cal/65g protein/0g carb/55g fat). Plus a small side salad per Bobby: mixed greens, broccoli, a cherry tomato half, apple slices, almonds, pecan/walnut pieces, dried cranberries, pumpkin and sesame seeds; no visible dressing. Salad estimated at ~230 cal/6g protein/22g carb/14g fat/60mg sodium (nuts, seeds, cranberries and apple drive the calories). Logged on Oct 15 as 'yesterday's dinner'; time is an estimate.",
    calories: 950, protein: 71, carbs: 22, fat: 69, sodium: 210, sodiumNote: "Steak sodium set to ~150mg (natural only, since cooked with no salt) rather than the 380mg used on earlier salted-or-unspecified steak entries; the salad adds ~60mg. Salad macros are a rough visual estimate and the steak portion is unweighed, so treat this as medium-low confidence." },
  { date: "2026-10-15", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-10-15-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Logged late in the evening; time is an estimate (the usual breakfast time).",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-10-15", time: "12:30", name: "Cuban Sandwich (No Cheese), Pickle Spear, Chobani Strawberry Yogurt, Sun Chips Garden Salsa & Nature's Bakery Blueberry Fig Bar", photo: "food-photos/2026-10-15-lunch-cuban-sandwich.jpeg",
    description: "Cuban sandwich on a ciabatta-style roll with sliced ham, sliced roast pork, pickle slices, mustard and a mayo-type spread, no cheese per Bobby, plus a dill pickle spear on the side. No label or weight, so estimated visually: sandwich ~520 cal/38g protein/42g carb/20g fat/~1,250mg sodium (roll ~200 cal, ham and pork ~230 cal, spread and mustard ~50-90 cal), pickle spear ~5 cal/~300mg sodium. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium; photo food-photos/2026-10-15-lunch-yogurt-strawberry.jpeg), a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium), and a Nature's Bakery Blueberry Fig Bar (57g, label-exact: 200 cal/3g protein/38g carb/5g fat/75mg sodium; photo food-photos/2026-10-15-lunch-fig-bar-blueberry.jpeg). Time is an estimate (usual lunch time).",
    calories: 975, protein: 54, carbs: 114, fat: 31, sodium: 1820, sodiumNote: "Deli ham, roast pork, the roll and the pickles all run salty; ~1,550mg of this comes from the unlabeled sandwich and pickle spear, so the sodium figure is a rough estimate (could plausibly be 1,200 to 2,000mg total). The yogurt, chips and fig bar are label-exact." },
  { date: "2026-10-15", time: "16:30", name: "Rice Protein, Peanut Butter & Almond Milk Shake (No Banana, 2 tbsp PB)",
    description: "3 scoops rice protein + 6 tsp (2 tbsp) peanut butter + almond milk, no banana, per Bobby (no photo). Same recipe as the Sep 9 shake (740 cal/62g protein/21g carb/32g fat/365mg sodium at 3 tbsp chunky PB), scaled down by 1 tbsp of peanut butter (~95 cal/3.5g protein/3g carb/8g fat/~75mg sodium). Time is an estimate (logged ~4:35 PM).",
    calories: 645, protein: 58, carbs: 18, fat: 24, sodium: 290, sodiumNote: "Scaled from the Sep 9 shake; peanut butter brand and almond milk volume not specified, so treat as medium confidence." },
  { date: "2026-10-15", time: "20:00", name: "Whole Foods Hot Bar Chicken Thighs", photo: "food-photos/2026-10-15-dinner-chicken-thighs.jpeg",
    description: "Whole Foods hot bar chicken thighs, 0.52 lb (8.3 oz) per the checkout scale (photo food-photos/2026-10-15-dinner-chicken-scale.jpeg), all eaten per Bobby ('chicken thighs', post-workout meal; the workout ended 7:35 PM). Macros use the established per-oz rate for the Whole Foods Grilled Jerk Chicken boneless thighs (65 cal/7.25g protein/3.75g fat/~100mg sodium per oz) since no label was shown and the exact seasoning of this batch isn't known (one piece looks plain-herbed, one darker and glazed). Time is an estimate.",
    calories: 541, protein: 60, carbs: 1, fat: 31, sodium: 830, sodiumNote: "Estimated from the jerk-chicken per-oz rate; if this batch was a less heavily seasoned recipe, real sodium could be notably lower. Skin-on pieces would push fat higher than this." },
  { date: "2026-10-15", time: "20:15", name: "Whole Foods Pumpkin Pie Slice", photo: "food-photos/2026-10-15-dessert-pumpkin-pie-label.jpeg",
    description: "1 slice (4 oz / 113g), label-exact: 320 cal/7g protein/44g carb (28g total sugars, 3g added per the label)/13g fat (7g sat)/250mg sodium. Packed 10.15.26 at 17:09, $3.49. Eaten with the chicken as part of the post-workout meal. Time is an estimate.",
    calories: 320, protein: 7, carbs: 44, fat: 13, sodium: 250 },
  { date: "2026-10-16", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-10-16-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g container, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time is an estimate (the usual breakfast time).",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-10-16", time: "12:30", name: "Cuban Sandwich (No Cheese), Pickle Spear, Chobani Strawberry Yogurt & Community Snacks Sour Cream & Onion Chips", photo: "food-photos/2026-10-16-lunch-cuban-sandwich.jpeg",
    description: "Second Cuban sandwich in two days (Oct 15 was the previous one), no cheese per Bobby: ciabatta-style roll with sliced ham, roast pork, pickle slices, mustard and a mayo-type spread, plus a dill pickle spear on the side. No label or weight, so the same visual estimate as Oct 15 is reused: sandwich ~520 cal/38g protein/42g carb/20g fat/~1,250mg sodium, pickle spear ~5 cal/~300mg sodium. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium; photo food-photos/2026-10-16-lunch-yogurt-strawberry.jpeg) and a Community Snacks Sour Cream & Onion Kettle Cooked Potato Chips 2 oz bag (label-exact: 300 cal/3g protein/33g carb/18g fat/350mg sodium; photo food-photos/2026-10-16-lunch-chips-community-front.jpeg). Time is an estimate (usual lunch time).",
    calories: 935, protein: 52, carbs: 91, fat: 38, sodium: 1955, sodiumNote: "~1,550mg of this comes from the unlabeled sandwich and pickle spear (deli ham, pork, roll and pickles all run salty), so the total could plausibly be 1,600 to 2,400mg; the yogurt and chips are label-exact." },
  { date: "2026-10-16", time: "19:00", name: "Plain Smash Burger (No Cheese, Pickles)", photo: "food-photos/2026-10-16-dinner-smash-burger.jpeg",
    description: "A plain single-patty smash burger on a brioche-style bun with a couple of pickles and nothing else, no cheese, per Bobby ('that's about it'). Restaurant unknown, no weight or label, so estimated visually: patty ~5 oz cooked (~350 cal/34g protein/24g fat), bun ~160 cal/28g carb/5g protein/3g fat/230mg sodium, pickles ~5 cal, plus griddle fat. Logged on Oct 17 as 'yesterday's dinner'; time is an estimate.",
    calories: 540, protein: 40, carbs: 29, fat: 28, sodium: 800, sodiumNote: "Rough estimate (griddle seasoning on the patty, bun and pickles); plausible range 600 to 1,100mg. Calories carry a wide range too since the patty weight is a guess, roughly 450 to 700." },
  { date: "2026-10-17", time: "11:45", name: "Whole Foods Grilled Jerk Chicken Legs (Boneless Thighs)", photo: "food-photos/2026-10-17-post-pilates-jerk-chicken-chicken.jpeg",
    description: "Whole Foods hot bar Grilled Jerk Chicken, 0.55 lb (8.8 oz) per the checkout scale (photo food-photos/2026-10-17-post-pilates-jerk-chicken-scale.jpeg), the post-Pilates meal per Bobby, all eaten. Labeled 'legs' but boneless thighs, same as the Oct 6 entry of this product. Hot bar label confirms 260 cal per 4oz serving (photo food-photos/2026-10-17-post-pilates-jerk-chicken-label.jpeg); macros scaled from the established per-oz rate for this item (65 cal/7.25g protein/3.75g fat/~100mg sodium per oz). Time is an estimate (the Pilates ended around 11:20 AM).",
    calories: 572, protein: 64, carbs: 1, fat: 33, sodium: 880, sodiumNote: "Jerk seasoning (sea salt is the first seasoning ingredient) is the main driver; estimated from the established per-oz rate, no sodium figure on the label." },
  { date: "2026-10-17", time: "14:45", name: "Whole Foods Chimichurri Roasted Chicken Legs (Boneless Thighs)", photo: "food-photos/2026-10-17-post-workout-chimichurri-chicken-chicken.jpeg",
    description: "Whole Foods hot bar Chimichurri Roasted Chicken Legs, 0.69 lb (11.0 oz) per the checkout scale (photo food-photos/2026-10-17-post-workout-chimichurri-chicken-scale.jpeg), the after-weight-training meal per Bobby, all eaten. Labeled 'legs' but boneless thighs, per Bobby (all of the hot bar chicken he eats is boneless thighs), so the full scale weight is edible. Hot bar label: 270 cal per 4 oz serving = 67.5 cal/oz (photo food-photos/2026-10-17-post-workout-chimichurri-chicken-label.jpeg), giving ~745 cal; protein and fat from the same per-oz thigh rates used for the Whole Foods jerk chicken (7.25g protein/oz, ~4.2g fat/oz incl. the olive-oil chimichurri). Time is an estimate (Strength training ended 2:00 PM and a walk ran 2:05-2:26 PM). Corrected from a first entry (560 cal) that wrongly assumed bone-in legs.",
    calories: 745, protein: 80, carbs: 2, fat: 46, sodium: 1050, sodiumNote: "Estimated at ~95mg/oz (salt in both the chicken and the chimichurri; the label gives no sodium); plausible range 800 to 1,300mg." },
  { date: "2026-10-19", time: "09:21", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-10-19-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label visible in photo: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label visible in photo: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time (9:21 AM) is from the photos' EXIF timestamps; they were uploaded later that afternoon.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-10-19", time: "12:30", name: "Tuna Salad (0.38 lb), 2 Hard Boiled Eggs on Arugula, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-10-19-lunch-tuna-salad-eggs.jpeg",
    description: "Tuna salad weighed on a Mettler Toledo scale with the clamshell tared out (ZERO NET, 0.38 lb), using the per-lb tuna salad baseline (840.5 cal/76.8g protein/13.2g carb/57.8g fat/1,800mg sodium per lb): ~319 cal/29g protein/5g carb/22g fat/~684mg sodium. Plus 2 hard boiled eggs on a few arugula leaves (156 cal/12.6g protein/1.1g carb/10.6g fat/124mg sodium; arugula negligible). Plus one Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and one Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Bobby clarified there was only one yogurt and one chip bag; the extra photos are front and back of the same items. Broccoli visible in the background of the yogurt photos is not Bobby's and is not counted. Time (12:30 PM) is from the photos' EXIF timestamps (scale shot 12:30, plated shots 12:33); they were uploaded later that afternoon.",
    calories: 725, protein: 55, carbs: 39, fat: 39, sodium: 1003, sodiumNote: "~684mg of the sodium is the tuna salad (scaled from a per-lb baseline, so the real figure could differ), eggs ~124mg, yogurt and chips label-exact." },
  { date: "2026-10-23", time: "09:37", name: "Eggs Over-Hard (No Salt), Sausage Patty & Chobani Strawberry Yogurt", photo: "food-photos/2026-10-23-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast without the chips, per Bobby: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty (baseline macros reused), plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium). Totals are the usual 600 cal breakfast minus the Sun Chips bag (140 cal/2g protein/18g carb/6g fat/140mg sodium). Time (9:37 AM) is from the photos' EXIF timestamps. The eggs-and-patty photo was taken partway through eating (a bite is missing), so it is not the full plate.",
    calories: 460, protein: 32, carbs: 17, fat: 29, sodium: 605, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); the strawberry yogurt (55mg) is label-exact." },
  { date: "2026-11-14", time: "11:34", name: "Grilled Jerk-Style Chicken (Takeout Box)", photo: "food-photos/2026-11-14-lunch-grilled-chicken.jpeg",
    description: "Grilled, jerk-style boneless chicken pieces in a kraft takeout box, eaten with a plastic fork. No label, scale or restaurant known. Estimated at about 8 oz using the Whole Foods hot bar jerk chicken baseline (65 cal/7.25g protein/3.75g fat/~100mg sodium per oz): ~520 cal/58g protein/0g carb/30g fat/~800mg sodium. Very low confidence on the portion (plausible range 6 to 12 oz). Time is from the photo's EXIF timestamp. Logged from the Food Inbox folder.",
    calories: 520, protein: 58, carbs: 0, fat: 30, sodium: 800, sodiumNote: "Seasoned and likely salted; source unknown, so treat the sodium as a rough placeholder (500 to 1,200mg plausible)." },
  { date: "2026-11-14", time: "14:38", name: "Rice & Beans with Three Pork Ribs (Takeout)", photo: "food-photos/2026-11-14-late-lunch-rice-beans-ribs.jpeg",
    description: "Large takeout container of yellow rice with beans topped with three glazed pork ribs. A bottle of white sauce sits on the table behind it (not counted, no sign it was eaten). No label or weight. Visual estimate: rice and beans about 2 cups (~450 cal/9g protein/85g carb/9g fat/~900mg sodium) plus three ribs (~450 cal/30g protein/36g fat/~600mg sodium): ~900 cal/39g protein/85g carb/45g fat/~1,500mg sodium. Low confidence, plausible range 700 to 1,300 cal. Time is from the photo's EXIF timestamp. Logged from the Food Inbox folder.",
    calories: 900, protein: 39, carbs: 85, fat: 45, sodium: 1500, sodiumNote: "Restaurant rice, beans and glazed ribs run salty; ~1,500mg is an estimate with a wide range (1,000 to 2,200mg)." },
  { date: "2026-11-14", time: "16:48", name: "Pumpkin Pie Slice with Whipped Cream (Restaurant)", photo: "food-photos/2026-11-14-dessert-pumpkin-pie.jpeg",
    description: "One restaurant slice of pumpkin pie with whipped cream and caramel drizzle. No label. Estimated ~380 cal/5g protein/50g carb/18g fat/~330mg sodium (low confidence, range 300 to 500 cal). Bobby confirmed 2026-11-26 this was the only dessert he ate. Time is from the photo's EXIF timestamp. Logged from the Food Inbox folder.",
    calories: 380, protein: 5, carbs: 50, fat: 18, sodium: 330, sodiumNote: "" },
  { date: "2026-11-16", time: "21:21", name: "Steak (177 g) & Steamed Broccoli (149 g)", photo: "food-photos/2026-11-16-dinner-steak-broccoli.jpeg",
    description: "Pan-seared steak weighed on a kitchen scale in grams (177 g, assumed net of the bowl) and 149 g of steamed broccoli. Steak at a generic cooked-steak baseline of 275 cal/26g protein/18g fat/~65mg sodium per 100g (cut not identified, looks like a strip or ribeye): ~487 cal/46g protein/32g fat/~115mg sodium. Broccoli ~52 cal/3.6g protein/10.7g carb/0.6g fat/~61mg sodium. Totals ~539 cal/50g protein/11g carb/33g fat/~476mg sodium. Bobby said the steak was lightly salted and peppered (confirmed 2026-11-26), so about 300mg is added for the salt (a guess for 'lightly', real range roughly 150 to 600mg). Time is from the photo's EXIF timestamp. Logged from the Food Inbox folder.",
    calories: 539, protein: 50, carbs: 11, fat: 33, sodium: 476, sodiumNote: "Includes ~300mg for light salt on the steak (his description, an estimate); the steak itself is ~115mg and the broccoli ~61mg." },
  { date: "2026-11-17", time: "09:17", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-11-17-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused directly from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label visible in photo: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label visible in photo: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Bobby sent these photos as 'breakfast and snack' and the chip bag was photographed with the breakfast items, so the chips are counted here with breakfast and the gummies below as the snack (assumption). Time (9:17 AM) is from the photos' EXIF timestamps.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-11-17", time: "10:08", name: "Gummy Bears (8 pieces)", photo: "food-photos/2026-11-17-snack-gummy-bears.jpeg",
    description: "8 gummy bear candies on a napkin, no package or label shown, brand unknown. Rough estimate from a typical gummy bear (about 8 cal and 2g carb per piece): ~65 cal/1g protein/15g carb/0g fat/~10mg sodium. Real range roughly 50 to 90 cal depending on piece size and brand (these look slightly larger than standard bears, so lean toward the upper end). Time (10:08 AM) is from the photo's EXIF timestamp.",
    calories: 65, protein: 1, carbs: 15, fat: 0, sodium: 10, sodiumNote: "" },
  { date: "2026-11-17", time: "11:56", name: "Tuna Salad (0.32 lb), 2 Hard Boiled Eggs on Arugula, Chobani Blueberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-11-17-lunch-tuna-salad-eggs.jpeg",
    description: "Tuna salad weighed on a Mettler Toledo scale with the clamshell tared out (ZERO NET, 0.32 lb), using the per-lb tuna salad baseline (840.5 cal/76.8g protein/13.2g carb/57.8g fat/1,800mg sodium per lb): ~269 cal/25g protein/4g carb/18.5g fat/~576mg sodium. Plus 2 hard boiled eggs on a few arugula leaves (156 cal/12.6g protein/1.1g carb/10.6g fat/124mg sodium; arugula negligible). Plus a Chobani Non-Fat Greek Yogurt, Blueberry on the Bottom (150g, label visible in photo: 110 cal/12g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label visible in photo: 140 cal/2g protein/18g carb/6g fat/140mg sodium). A 0-sodium sparkling water can is visible and not counted. Time (11:56 AM) is from the earliest photo's EXIF timestamp.",
    calories: 675, protein: 51, carbs: 38, fat: 35, sodium: 895, sodiumNote: "~576mg of the sodium is the tuna salad (scaled from a per-lb baseline, so the real figure could differ), eggs ~124mg, yogurt and chips label-exact." },
  { date: "2026-11-17", time: "18:53", name: "Mixed Greens Salad (No Dressing Visible)", photo: "food-photos/2026-11-17-dinner-mixed-greens-salad.jpeg",
    description: "A bowl of baby mixed greens and spinach with no dressing, toppings or oil visible. Estimated about 3 cups (~85g): ~20 cal/2g protein/3g carb/0g fat/~40mg sodium. Time is from the photo's EXIF timestamp. Logged from the Food Inbox folder.",
    calories: 20, protein: 2, carbs: 3, fat: 0, sodium: 40, sodiumNote: "" },
  { date: "2026-11-17", time: "19:14", name: "Bran Flake Cereal with Banana Slices & Milk", photo: "food-photos/2026-11-17-dinner-bran-cereal-banana.jpeg",
    description: "A bowl of dark bran-style flakes with sliced banana and milk. Cereal brand, bowl size and milk type are unknown. Rough estimate: ~55g cereal (~190 cal), half a banana (~50 cal) and about 3/4 cup of unsweetened almond milk (~25 cal): ~300 cal/8g protein/62g carb/3g fat/~300mg sodium. Low confidence, plausible range 250 to 420 cal (higher if it was dairy milk). Time is from the photo's EXIF timestamp. Logged from the Food Inbox folder.",
    calories: 300, protein: 8, carbs: 62, fat: 3, sodium: 300, sodiumNote: "" },
  { date: "2026-11-18", time: "09:30", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-11-18-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label visible in photos: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label visible: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-11-18", time: "12:05", name: "Pastrami & Coleslaw Sandwich on Rye with Pickle Spear", photo: "food-photos/2026-11-18-lunch-beef-coleslaw-sandwich.jpeg",
    description: "Pastrami (confirmed by Bobby 2026-11-26) on rye-style bread with a thick layer of coleslaw, cut in halves, plus a dill pickle spear, in a takeout clamshell. No label, scale or shop known. Visual estimate: bread ~150 cal/6g protein/28g carb/2g fat/~340mg sodium, about 4 oz pastrami ~190 cal/24g protein/10g fat/~1,300mg sodium, coleslaw ~120 cal/12g carb/8g fat/~200mg sodium, pickle ~5 cal/~300mg sodium: ~510 cal/32g protein/45g carb/23g fat/~2,150mg sodium. Low confidence, range 400 to 750 cal. Time is from the photo's EXIF timestamp. Logged from the Food Inbox folder.",
    calories: 510, protein: 32, carbs: 45, fat: 23, sodium: 2150, sodiumNote: "Pastrami, bread, slaw and a pickle are all salty; ~2,150mg is an estimate with a wide range (1,600 to 2,800mg)." },
  { date: "2026-11-18", time: "20:38", name: "Steak (153 g) & Mixed Greens Salad", photo: "food-photos/2026-11-18-dinner-steak-salad.jpeg",
    description: "Pan-seared steak weighed on a kitchen scale in grams (153 g, assumed net of the bowl), plated with a bowl of mixed greens (no dressing visible) and chopsticks. Steak at the generic cooked-steak baseline (275 cal/26g protein/18g fat/~65mg sodium per 100g): ~421 cal/40g protein/28g fat/~100mg sodium. Salad ~20 cal/2g protein/3g carb/~40mg sodium. Totals ~441 cal/42g protein/3g carb/28g fat/~440mg sodium. Bobby said the steak was lightly salted and peppered (confirmed 2026-11-26), so about 300mg is added for the salt (a guess for 'lightly', real range roughly 150 to 600mg). Time is from the earliest photo's EXIF timestamp (the scale photo). Logged from the Food Inbox folder.",
    calories: 441, protein: 42, carbs: 3, fat: 28, sodium: 440, sodiumNote: "Includes ~300mg for light salt on the steak (his description, an estimate); the steak itself is ~100mg and the salad ~40mg." },
  { date: "2026-11-19", time: "09:49", name: "Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-11-19-breakfast-yogurt-chips.jpeg",
    description: "Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label-exact: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Only the yogurt and chips were photographed this morning; Bobby confirmed 2026-11-26 this breakfast was just the yogurt and chips (no eggs or sausage). Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 250, protein: 13, carbs: 33, fat: 6, sodium: 195, sodiumNote: "" },
  { date: "2026-11-19", time: "12:40", name: "Community Sea Salt Kettle Chips & Nature's Bakery Blueberry Fig Bar", photo: "food-photos/2026-11-19-lunch-chips-fig-bar.jpeg",
    description: "Community Snacks Simply Sea Salt kettle cooked potato chips, 1 oz bag (label-exact: 150 cal/2g protein/17g carb/9g fat/115mg sodium) and a Nature's Bakery Blueberry Fig Bar (label-exact: 200 cal/3g protein/38g carb/5g fat/75mg sodium). Only these two items were photographed at lunch time; if there was more food it is not counted. Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 350, protein: 5, carbs: 55, fat: 14, sodium: 190, sodiumNote: "" },
  { date: "2026-11-20", time: "09:29", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-11-20-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label visible in photos: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label visible: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-11-20", time: "10:42", name: "Sun Chips Garden Salsa (Second Bag)", photo: "food-photos/2026-11-20-snack-sun-chips.jpeg",
    description: "A Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium), photographed front and back about 73 minutes after the breakfast bag. Counted as a separate second bag (confirmed by Bobby 2026-11-26). Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 140, protein: 2, carbs: 18, fat: 6, sodium: 140, sodiumNote: "" },
  { date: "2026-11-21", time: "11:42", name: "Whole Foods Hot Bar Grilled Jerk Chicken Legs (0.58 lb)", photo: "food-photos/2026-11-21-lunch-jerk-chicken-hot-bar.jpeg",
    description: "Whole Foods hot bar grilled jerk chicken legs (boneless thighs; the case label reads 260 cal per 4 oz serving, so 65 cal/oz). The register scale showed 0.58 lb (~9.3 oz), assumed to be mostly chicken though a container may be included. Using the established per-oz jerk baseline (65 cal/7.25g protein/3.75g fat/~100mg sodium): ~603 cal/67g protein/0g carb/35g fat/~928mg sodium. Only this item was photographed for the day. Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 603, protein: 67, carbs: 0, fat: 35, sodium: 928, sodiumNote: "Jerk seasoning with sea salt, ~100mg/oz baseline; the label itself gives no sodium figure." },
  { date: "2026-11-23", time: "09:06", name: "Eggs Over-Hard (No Salt), Sausage Patty & Chobani Strawberry Yogurt", photo: "food-photos/2026-11-23-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast without the chips (none photographed): 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, baseline macros, plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label visible: 110 cal/11g protein/15g carb/0g fat/55mg sodium). One extra photo (a HEIC file) from the same minute could not be opened in the sandbox, so it was not reviewed. Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 460, protein: 32, carbs: 17, fat: 29, sodium: 605, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); the strawberry yogurt (55mg) is label-exact." },
  { date: "2026-11-23", time: "13:24", name: "Pastrami & Coleslaw Sandwich, Pickle Spear & Sun Chips", photo: "food-photos/2026-11-23-lunch-beef-coleslaw-sandwich.jpeg",
    description: "Same pastrami sandwich as Nov 18 (confirmed pastrami): rye-style bread with coleslaw, cut in halves, plus a dill pickle spear, in a takeout clamshell. Visual estimate reused from Nov 18: ~510 cal/32g protein/45g carb/23g fat/~2,150mg sodium (low confidence). Plus a Sun Chips Garden Salsa 1oz bag (label-exact: 140 cal/2g protein/18g carb/6g fat/140mg sodium). A sparkling water can is visible and has 0 sodium. Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 650, protein: 34, carbs: 63, fat: 29, sodium: 2290, sodiumNote: "~2,150mg is the unlabeled pastrami sandwich, bread, slaw and pickle (range 1,600 to 2,800mg); the chips are label-exact." },
  { date: "2026-11-23", time: "21:32", name: "Sliced Steak (262 g)", photo: "food-photos/2026-11-23-dinner-steak.jpeg",
    description: "Sliced, medium-rare steak in a bowl on a kitchen scale reading 262 g (assumed net of the bowl). Generic cooked-steak baseline (275 cal/26g protein/18g fat/~65mg sodium per 100g): ~721 cal/68g protein/47g fat/~470mg sodium (including ~300mg for light salt: Bobby said it was lightly salted and peppered, confirmed 2026-11-26, a guess for 'lightly' with a real range of roughly 150 to 600mg), in line with the earlier whole-ribeye baseline. No sides were photographed. Time is from the photo's EXIF timestamp (after that evening's workout). Logged from the Food Inbox folder.",
    calories: 721, protein: 68, carbs: 0, fat: 47, sodium: 470, sodiumNote: "Includes ~300mg for light salt on the steak (his description, an estimate); the steak itself is ~170mg." },
  { date: "2026-11-24", time: "09:09", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-11-24-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label visible in photos: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label visible: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-11-25", time: "09:23", name: "Eggs Over-Hard (No Salt), Sausage Patty, Chobani Strawberry Yogurt & Sun Chips Garden Salsa", photo: "food-photos/2026-11-25-breakfast-eggs-sausage.jpeg",
    description: "Usual breakfast: 2 large eggs, over-hard, no salt + 1 breakfast sausage patty, macros reused from the established baseline. Plus a Chobani Non-Fat Greek Yogurt, Strawberry on the Bottom (150g, label visible in photos: 110 cal/11g protein/15g carb/0g fat/55mg sodium) and a Sun Chips Garden Salsa 1oz bag (label visible: 140 cal/2g protein/18g carb/6g fat/140mg sodium). Time is from the photos' EXIF timestamps. Logged from the Food Inbox folder.",
    calories: 600, protein: 34, carbs: 35, fat: 35, sodium: 745, sodiumNote: "The eggs and sausage patty together are ~550mg (the patty is the larger share; the unsalted eggs add only ~140mg naturally); strawberry yogurt (55mg) and Sun Chips (140mg) are label-exact." },
  { date: "2026-11-25", time: "18:16", name: "Sliced Roast Chicken over Rice with Salad & Sauce (Takeout)", photo: "food-photos/2026-11-25-dinner-chicken-rice-plate.jpeg",
    description: "Takeout tray of sliced roast chicken (skin on) over white rice, with lettuce, cucumber, cherry tomatoes and a small cup of pink-orange sauce (looks mayo-based). Eaten after that afternoon's workout. No label or weight. Visual estimate: ~6 oz chicken ~380 cal/40g protein/22g fat, about 1 cup rice ~200 cal/45g carb, vegetables ~25 cal, sauce ~150 cal/15g fat: ~780 cal/45g protein/50g carb/40g fat/~1,600mg sodium. Low confidence, plausible range 600 to 950 cal. Time is from the photo's EXIF timestamp. Logged from the Food Inbox folder.",
    calories: 780, protein: 45, carbs: 50, fat: 40, sodium: 1600, sodiumNote: "Restaurant chicken, rice seasoning and sauce are likely salty; ~1,600mg is an estimate (1,000 to 2,300mg)." }
];

// Narrative timeline for the "Activity" feed. Quantitative history
// (weight/sleep/steps/calories over time) lives in the arrays above and
// drives the charts; this is the log of notable one-off events.
const events = [
  { date: "2026-07-27", text: "Walk: Lunchtime walk logged" },
  { date: "2026-07-29", text: "Walk: Lunchtime walk (12:43 PM) · 1.58 mi · 35 min · pace ~22 min/mi" },
  { date: "2026-07-29", text: "<strong>Daily stats:</strong> 11,875 steps · 5.7 mi · 19 floors · 3,162 cal burned · 11 zone min · Readiness 25 (Low)" },
  { date: "2026-07-30", text: "Walk: Lunchtime walk (12:13 PM) · 0.74 mi · 17 min · pace ~23 min/mi" },
  { date: "2026-07-30", text: "<strong>Daily stats:</strong> 15,425 steps · 7.47 mi · 20 floors · 3,434 cal burned · 8 zone min · Readiness 65 (High)" },
  { date: "2026-07-31", text: "Walk: Lunchtime walk (12:04 PM) · 1.44 mi · 29 min · pace ~20.1 min/mi" },
  { date: "2026-07-31", text: "<strong>Daily stats:</strong> 9,723 steps · 4.65 mi · 12 floors · 2,853 cal burned · 3 zone min · Readiness 56 (Moderate) · RHR 67 bpm · Cardio Load 9 · 5/5 exercise days this week" },
  { date: "2026-08-01", text: "<strong>Daily stats:</strong> 8,136 steps · 3.84 mi · 17 floors · 2,986 cal burned · 0 zone min · Readiness 68 (High) · RHR 65 bpm (range 52–125) · Cardio Load 16 · 6 of 5 exercise days last week" },
  { date: "2026-08-02", text: "Fishing day — nutrition not logged (off normal pattern, skipped by request)" },
  { date: "2026-08-02", text: "<strong>Daily stats:</strong> 5,059 steps · 2.51 mi · 3 floors · 3,346 cal burned · 0 zone min · Readiness 67 (High) · RHR 66 bpm (range 54–118) · Cardio Load 62 · 0 of 5 exercise days this week" },
  { date: "2026-08-03", text: "<strong>Daily stats:</strong> 7,908 steps · 3.85 mi · 11 floors · 2,792 cal burned · 0 zone min · Readiness 56 (Moderate) · RHR 66 bpm (range 55–111) · Cardio Load 2 · 0 of 5 exercise days this week" },
  { date: "2026-08-04", text: "<strong>Daily stats:</strong> 16,419 steps · 7.76 mi · 20 floors · 3,585 cal burned · 39 zone min · Sleep 7h21m (score 93) · Readiness 67 (High) · RHR 66 bpm (range 54–153) · Cardio Load 41 · 5 of 5 exercise days this week" },
  { date: "2026-08-05", text: "<strong>Daily stats:</strong> 14,654 steps · 7.05 mi · 17 floors · 3,257 cal burned · 12 zone min · Sleep 6h56m (score 86) · Readiness 58 (Moderate) · RHR 65 bpm · Cardio Load 17 · 2 of 5 exercise days this week" },
  { date: "2026-08-06", text: "<strong>Daily stats (backfilled):</strong> 11,760 steps · 5.7 mi · 12 floors · 3,054 cal burned · 17 zone min · Sleep 5h25m (score 79) · Readiness 59 (Moderate) · RHR 64 bpm (range 52–112) · Cardio Load 21 · 3 of 5 exercise days this week" },
  { date: "2026-08-07", text: "<strong>Daily stats:</strong> 10,845 steps · 5.19 mi · 12 floors · 3,053 cal burned · 56 zone min · Sleep 6h28m (score 89) · Readiness 69 (High) · RHR 64 bpm (range 52–141) · Cardio Load 39 · 5 of 5 exercise days this week" },
  { date: "2026-08-08", text: "Pilates class, 51 min (10:32 AM, 110 cal per Fitbit)" },
  { date: "2026-08-08", text: "<strong>Daily stats (as of 4:55 PM, day in progress):</strong> 12,830 steps · 6.15 mi · 19 floors · 2,798 cal burned · 92 zone min · Sleep 5h57m (score 76) · Readiness 37 (Moderate) · RHR 66 bpm · Cardio Load 72 · 5 of 5 exercise days this week" },
  { date: "2026-08-09", text: "Family day — visited the cemetery to see his grandmother. Fitness plan intentionally off pattern; nutrition not logged." },
  { date: "2026-08-09", text: "<strong>Daily stats:</strong> 9,370 steps · 4.39 mi · 10 floors · 3,133 cal burned · 27 zone min · Sleep 6h48m (score 85) · Readiness 78 (High) · RHR 64 bpm (range 50–120) · Cardio Load 24 · 0 of 5 exercise days this week" },
  { date: "2026-08-10", text: "<strong>Daily stats:</strong> 11,300 steps · 5.47 mi · 16 floors · 2,996 cal burned · 2 zone min · Sleep 6h47m (score 87) · Readiness 59 (Moderate) · RHR 63 bpm (range 52–111) · Cardio Load 10 · 1 of 5 exercise days this week" },
  { date: "2026-08-11", text: "<strong>Daily stats:</strong> 12,516 steps · 5.99 mi · 15 floors · 3,256 cal burned · 7 zone min · Sleep 5h11m (score 72) · Readiness 90 (High) · RHR 61 bpm (range 48–118, below personal range) · HRV 57ms (above personal range) · Cardio Load 18 · 2 of 5 exercise days this week" },
  { date: "2026-08-12", text: "<strong>Daily stats:</strong> 10,642 steps · 5.23 mi · 10 floors · 3,488 cal burned · 16 zone min · Sleep 6h24m (score 88) · Readiness 99 (High) · RHR 59 bpm (range 46–108, below personal range) · HRV 61ms (above personal range) · Cardio Load 29 · 4 of 5 exercise days this week" },
  { date: "2026-08-13", text: "<strong>Daily stats:</strong> 10,497 steps · 5.07 mi · 12 floors · 3,137 cal burned · 28 zone min · Sleep 6h43m (score 83) · Readiness 60 (Moderate) · RHR 61 bpm (range 54–126) · Cardio Load 23 · 4 of 5 exercise days this week" },
  { date: "2026-08-14", text: "Flew down to Cape Coral, FL — unusually early wake-up for the flight, which explains the short 4h23m sleep this morning." },
  { date: "2026-08-14", text: "<strong>Daily stats:</strong> 9,487 steps · 4.62 mi · 5 floors · 3,223 cal burned · 7 zone min · Sleep 4h23m (score 76) · Readiness 58 (Moderate) · RHR 62 bpm (range 53–113) · Cardio Load 12 · 4 of 5 exercise days this week" },
  { date: "2026-08-15", text: "<strong>Daily stats:</strong> 11,482 steps · 5.21 mi · 0 floors · 3,404 cal burned · 62 zone min · Sleep 7h26m (score 92) · Readiness 58 (Moderate) · RHR 63 bpm (range 53–132) · Cardio Load 49 · 4 of 5 exercise days this week" },
  { date: "2026-08-16", text: "Mowed the lawn, 34 min (6:36 PM, 1.22 mi per Fitbit) — strenuous; Fitbit auto-detected it as an 'Outdoor Bike Ride' but Bobby confirmed it was yard work, not biking. First exercise day of the new Fitbit week (resets Sunday)." },
  { date: "2026-08-16", text: "<strong>Daily stats:</strong> 12,547 steps · 5.94 mi · 0 floors · 3,825 cal burned · 158 zone min · Sleep 6h50m (score 86) · Readiness 67 (High) · RHR 63 bpm (range 51–141) · Cardio Load 121 · 1 of 5 exercise days this week" },
  { date: "2026-08-17", text: "<strong>Daily stats:</strong> 6,092 steps · 3 mi · 2 floors · 2,962 cal burned · 45 zone min · Sleep 6h01m (score 87) · Readiness 45 (Moderate) · RHR 65 bpm (range 56–143) · Cardio Load 35 · 1 of 5 exercise days this week — also a cheat-day dinner at Outback Steakhouse." },
  { date: "2026-08-18", text: "<strong>Daily stats:</strong> 5,366 steps · 2.51 mi · 0 floors · 3,154 cal burned · 75 zone min · Sleep 7h27m (score 91) · Readiness 43 (Moderate) · RHR 67 bpm (range 56–135) · Cardio Load 57 · 2 of 5 exercise days this week. Strength training (Home B) logged 2:28–3:24 PM, 418 cal per Fitbit — matches the workout already in gymWorkoutsData." },
  { date: "2026-08-19", text: "<strong>Daily stats:</strong> 5,158 steps · 2.56 mi · 0 floors · 2,779 cal burned · 1 zone min · Sleep 7h19m (score 90) · Readiness 52 (Moderate) · RHR 68 bpm (range 54–108) · Cardio Load 1 · 2 of 5 exercise days this week. Rest day — no workout." },
  { date: "2026-08-20", text: "<strong>Daily stats (backfilled 2026-08-24):</strong> 4,803 steps · 2.39 mi · 0 floors · 2,698 cal burned · 5 zone min · Sleep 7h05m (no score shown) · Readiness: no score · RHR 68 bpm (range 49–115) · Cardio Load 3 · 2 of 5 exercise days last week. Bacon-burger dinner at Dad's. Correction (2026-08-26): Fitbit's numbers above reflect a missed auto-detect, not an actual rest day — Bobby did a Home C dumbbell session 11:25 AM-12:20 PM this day, logged through the guide app (source of truth for workouts) and pulled from JSONBin after the fact. See gymWorkoutsData for the full session." },
  { date: "2026-08-21", text: "<strong>Daily stats (backfilled 2026-08-24):</strong> 7,012 steps · 3.43 mi · 1 floor · 3,068 cal burned · 16 zone min · Sleep 8h10m (no score shown) · Readiness: no score · RHR 68 bpm (range 52–124) · Cardio Load 20 · 2 of 5 exercise days last week." },
  { date: "2026-08-22", text: "<strong>Daily stats (backfilled 2026-08-24):</strong> 12,810 steps · 6.36 mi · 0 floors · 3,818 cal burned · 17 zone min · Sleep 5h53m (no score shown) · Readiness: no score · RHR 69 bpm (range 47–114) · Cardio Load 47 · 2 of 5 exercise days last week. Highest-activity day of the stretch." },
  { date: "2026-08-23", text: "Flew home to NYC, wrapping up the Cape Coral trip." },
  { date: "2026-08-23", text: "<strong>Daily stats (backfilled 2026-08-24):</strong> 8,405 steps · 4.01 mi · 8 floors · 2,799 cal burned · 4 zone min · Sleep 6h02m (no score shown) · Readiness: no score · RHR 68 bpm (range 56–114) · Cardio Load 7 · new Fitbit week, 1 of 5 exercise days so far. Walk: 4:11 PM · 0.46 mi · 24 min." },
  { date: "2026-08-25", text: "Pilates class, actual session ~6:30-7:30 PM (60 min per Bobby). Fitbit (Versa 4) tracking window was offset — started 6:39 PM, stopped 7:44 PM (1hr5min logged), since Bobby started it ~9 min late and forgot to stop it until ~14 min after class ended. Watch stats for that offset window: Cardio Load 23, 41 zone min (1 vigorous, 38 moderate, 27 light — sums to 66 min, 1 min rounding vs. the 65 total, likely Fitbit's own rounding), 1,087 steps, 369 cal, avg HR 107 bpm. Treat duration as ~60 min (Bobby's account); the calorie/HR/zone figures are directionally solid but run slightly high since the tracked window included a few extra minutes before/after the actual class." },
  { date: "2026-08-29", text: "Pilates class, 10:30-11:20 AM (~50 min per Bobby). No Fitbit auto-detect screenshot sent for this one yet." },
  { date: "2026-08-30", text: "Walk: 8:16 PM · 0.33 mi · 21 min · pace ~63.6 min/mi" },
  { date: "2026-08-30", text: "<strong>Daily stats (backfilled 2026-08-31):</strong> 4,576 steps · 2.21 mi · 11 floors · 2,447 cal burned · 8 zone min · Sleep 9h19m (score 93) · Readiness 69 (High) · RHR 60 bpm (range 48–124) · Cardio Load 6 · 2 of 5 exercise days this week. No gym session or meals logged this day." },
  { date: "2026-08-31", text: "Walk: 6:35 PM · 0.73 mi · 28 min · pace ~38.4 min/mi (Lifetime Gym → Gai Chicken & Rice, post-workout)" },
  { date: "2026-08-31", text: "<strong>Daily stats (backfilled 2026-09-01):</strong> 14,567 steps · 6.97 mi · 15 floors · 3,508 cal burned · 131 zone min · Sleep 8h18m (score 89) · Readiness 56 (Moderate) · RHR 63 bpm (range 53–140) · Cardio Load 95 · 2 of 5 exercise days this week. Full-Body B gym session (see gymWorkoutsData)." },
  { date: "2026-09-01", text: "Walk: 5:00 PM · 1.39 mi · 38 min" },
  { date: "2026-09-01", text: "<strong>Daily stats (backfilled 2026-09-02):</strong> 9,789 steps · 4.7 mi · 18 floors · 2,901 cal burned · 9 zone min · Sleep 5h40m (score 89) · Readiness 56 (Moderate) · RHR 63 bpm (range 54–123) · Cardio Load 7 · 3 of 5 exercise days this week. Weight 201.8 lb." },
  { date: "2026-09-12", text: "Pilates class, 10:31 AM, 1h40m (Versa 4) — 389 cal per Fitbit, avg HR 85 bpm, Cardio Load 2, Zone Min 2, 2,535 steps. Time in zone: 98% Light (1h40m), 1% Moderate (2m), 0% Vigorous/Peak. Went to Lifetime Gym after class — session details not yet logged." },
  { date: "2026-09-19", text: "Pilates class, 10:31 AM, 52m59s (Versa 4) — 117 cal per Fitbit, avg HR 85 bpm, Cardio Load 0, 95 steps. Time in zone: 100% Light (54m), 0% Moderate/Vigorous/Peak. Backfilled from a Sep 20 screenshot labeled 'Yesterday' — counts as this day's exercise activity alongside the steps/sleep/weight already logged." },
  { date: "2026-09-22", text: "Pilates class, 6:32 PM, 1h14m — 318 cal per Fitbit. Backfilled from an Oct 3 screenshot viewing the Sep 22 date page directly; screenshot only showed time/duration/calories, no HR or zone-time breakdown this round." },
  { date: "2026-09-29", text: "Pilates class, 6:34 PM, 53 min — 195 cal per Fitbit. Backfilled from an Oct 3 screenshot viewing the Sep 29 date page directly; screenshot only showed time/duration/calories, no HR or zone-time breakdown this round." },
  { date: "2026-10-06", text: "Pilates class, ~6:30 PM, ~50 min. Not tracked on Fitbit (Bobby forgot to start the watch), so there are no calorie, HR, or zone-time figures. Time and duration are his recollection from Oct 7. Fitbit may still have counted the movement in that day's steps and calories, just not as an exercise." },
  { date: "2026-10-17", text: "Pilates class, started 10:32 AM, about 50 min actual (Bobby's recollection). Fitbit logged it as 1h 55m because he forgot to stop the watch, so its figures are inflated by the extra ~65 min of wearing it afterward: 371 cal, 2,141 steps, avg HR 78 bpm, all of it in the Light zone (1h 56m), Cardio Load 0, 0 zone min. Treat the duration and calories as unreliable. Backfilled from an Oct 17 screenshot of the Exercise list." },
];

// Structured facts that don't fit a time series — just a one-line goals
// summary. (Gym status and medications used to live here too — removed
// 2026-08-03. See the comment near the top of this file for why.)
const meta = {
  goalsSummary: "Overall health · muscle gain (arms, chest, back) · belly fat reduction · weight management. Full detail: profile/goals.md"
};

const DAILY_CALORIE_TARGET = 2400;
const DAILY_PROTEIN_TARGET = 180;
// Placeholder, not a confirmed target — nutrition/goals.md still lists sodium
// as "TBD, track it" (Bobby is on Lisinopril + Nifedipine for BP; sodium
// works directly against both, see health/medications.md). 2,300mg is the
// general FDA/AHA adult daily limit; some hypertension-specific guidance
// recommends a stricter 1,500mg instead. Update this once Bobby (ideally
// with his doctor) settles on a real number, and update goals.md to match.
const DAILY_SODIUM_TARGET = 2300;

const proteinData = [
  { date: "2026-07-27", value: 199 },
  { date: "2026-07-28", value: null, note: "incomplete - party day" },
  { date: "2026-07-29", value: 194 },
  { date: "2026-07-30", value: 192, note: "final — meals[] sums to only 178g protein (checked 2026-08-18); same gap as calorieData, see that entry's note." },
  { date: "2026-07-31", value: 184, note: "final — meals[] sums to only 181g protein (checked 2026-08-18); same gap as calorieData, see that entry's note." },
  { date: "2026-08-01", value: 152, note: "final" },
  { date: "2026-08-02", value: null, note: "not logged — fishing day, off pattern" },
  { date: "2026-08-03", value: 193, note: "final — right in the 180–200g target range" },
  { date: "2026-08-04", value: 179, note: "final — corrected after chicken label, just under the 180–200g target" },
  { date: "2026-08-05", value: 175, note: "final — close to the 180–200g target" },
  { date: "2026-08-06", value: 148, note: "final — just under the 180–200g target" },
  { date: "2026-08-07", value: 132, note: "partial — breakfast+shake, lunch, and fig bar/crisps snack so far" },
  { date: "2026-08-08", value: 159, note: "partial — pre-workout meal, post-workout Gai bowl, and afternoon shake so far" },
  { date: "2026-08-09", value: null, note: "not logged — family day, cemetery visit, off pattern" },
  { date: "2026-08-10", value: 190, note: "final — breakfast, morning shake, lunch, dinner, and banana chip dessert; past the 180g target" },
  { date: "2026-08-11", value: 177, note: "partial — breakfast, morning shake, lunch, fig bar snack, and dinner so far" },
  { date: "2026-08-12", value: 106, note: "breakfast, lunch + chips, Sun Chips snack, and dinner now logged (lunch/chips/dinner backfilled 2026-08-13) — treating as complete unless Bobby flags another missed meal" },
  { date: "2026-08-13", value: 151, note: "partial — breakfast, Sun Chips snack, Little Beet lunch, and afternoon shake so far" },
  { date: "2026-08-14", value: 75, note: "final — fast-food breakfast, cereal/coconut milk/trail mix, ribeye salad, and popcorn" },
  { date: "2026-08-15", value: 65, note: "final — cereal+banana breakfast and BBQ ribs lunch, confirmed that's all he ate that day" },
  { date: "2026-08-16", value: 132, note: "final — cereal+banana, Chobani yogurt, ribeye+salad dinner, cherry pies, and a post-dinner trail mix handful" },
  { date: "2026-08-17", value: 206, note: "final — brunch, a Chobani yogurt + trail mix snack, a full cup of trail mix, a cereal+banana snack, and a cheat-day Outback dinner" },
  { date: "2026-08-18", value: 65, note: "final — cereal+banana breakfast, an Epsa Orangeade, a beef & lamb shawarma wrap with fries, and a small baklava slice" },
  { date: "2026-08-19", value: 124, note: "cereal+banana breakfast, a Chobani blueberry yogurt, a grilled ribeye lunch, an Entenmann's mini cherry pie, a half-ribeye dinner with a large dressed spring mix salad, and stovetop popcorn (olive oil) before bed" },
  { date: "2026-08-20", value: 138, note: "final — ribeye steak + spinach-herb omelette brunch, a trail mix snack, and a bacon burger patty dinner with 2 mini Coronitas at Dad's" },
  { date: "2026-08-21", value: 140, note: "final — ribeye steak + spring mix omelette breakfast, a cereal/coconut milk/banana bowl, and a cheat-day dinner (whole 12\" no-cheese Domino's Meatzza + a 20oz Coke) logged retroactively 2026-08-24" },
  { date: "2026-08-22", value: 120, note: "final — company fishing/grilling day, logged retroactively 2026-08-24: 3 sausage links, thick-cut ribeye (~1/3) and salad in the day, a separate thinner ribeye (~half) at night. No breakfast, confirmed." },
  { date: "2026-08-23", value: 111, note: "final — travel/flight-home day, logged retroactively 2026-08-24: cereal x2 with dried strawberries, JetBlue snacks (plantain chips + Biscoff), and a large Chinese takeout dinner (fried rice + boneless ribs)." },
  { date: "2026-08-24", value: 148, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast, a tuna salad and hard boiled egg lunch, a Chobani Blueberry Greek Yogurt after-walk snack, a ribeye + sweet potato dinner, and a stovetop popcorn snack so far; day likely complete but not explicitly confirmed" },
  { date: "2026-08-25", value: 112, note: "partial — takeout eggs-over-easy and sausage patty breakfast, a Chobani strawberry Greek yogurt snack, a tuna salad and hard boiled egg lunch, a Sun Chips snack, a Whole Foods Sonoma Chicken Salad Wrap after-workout dinner, a whole container of coconut water, and a bakery coffee caramel cookie for dessert so far; day likely complete but not explicitly confirmed" },
  { date: "2026-08-26", value: 137, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast (takeout), a tuna salad and hard boiled egg lunch, a Chobani blueberry Greek yogurt, a Sun Chips snack, a Chobani strawberry Greek yogurt, and an after-gym Gai Chicken & Rice dinner so far; day likely complete but not explicitly confirmed" },
  { date: "2026-08-27", value: 149, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast, a Sun Chips snack, a Chobani strawberry Greek yogurt, a tuna salad and hard boiled egg lunch, a Berry Yogurt Parfait with Granola, a second Sun Chips + Nature's Bakery Blueberry Fig Bar before leaving work, a pork cutlet/romaine/steamed sweet potato dinner, and a PB banana almond milk shake (no protein powder) for dessert so far; day likely complete but not explicitly confirmed" },
  { date: "2026-08-28", value: 127, note: "partial — breakfast + ginger beef wrap lunch + Chobani yogurt + Sun Chips + after-gym Gai Roasted Chicken Bowl dinner so far" },
  { date: "2026-08-29", value: 72, note: "partial — post-Pilates Whole Foods jerk chicken + a 2-cookie treat so far" },
  { date: "2026-08-31", value: 103, note: "partial — Whole Foods jerk chicken thigh, a full bottle of coconut water sipped through the Full-Body B workout, an after-gym Gai Roasted Chicken Bowl dinner, and half a Canada Dry ginger ale; day likely complete but not explicitly confirmed" },
  { date: "2026-09-01", value: 158, note: "final — usual eggs-over-hard-and-sausage-patty breakfast, a Chobani strawberry Greek yogurt, a SunChips Garden Salsa snack, a tuna salad/crackers (3 packs)/Chobani blueberry yogurt lunch, a That's It Apple + Cinnamon Crisps treat, a late ribeye/romaine/sweet potato dinner, and a before-bed stovetop popcorn snack" },
  { date: "2026-09-02", value: 152, note: "partial — Los Tacos No. 1 lunch (2 adobada + 1 carne asada), eggs-over-hard-and-sausage-patty breakfast (later than usual, ~2:35 PM), a SunChips Garden Salsa snack, an afternoon gummy bears/fruit crisps/Chobani yogurt snack, and an after-gym Gai Roasted Chicken Bowl dinner; day likely complete but not explicitly confirmed" },
  { date: "2026-09-03", value: 177, note: "final — grab-and-go PB&J sandwich + Chobani strawberry yogurt for breakfast (usual office cafe breakfast unavailable, kitchen closed), a tuna salad + 2 hard boiled eggs lunch, a rice protein/PB/banana shake, a reduced-sodium popcorn snack, and a grilled pork chop/sweet potato/corn/broccoli/salad dinner; just 3g short of the 180g target" },
  { date: "2026-09-04", value: 139, note: "final — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani blueberry yogurt, a tuna salad + 2 hard boiled eggs lunch, a Sun Chips Garden Salsa snack, 2 pouches of Black Forest Organic Gummy Bears, and an Oh Taisho's yakitori dinner with a Sapporo beer, logged retroactively 2026-09-18 — fills what had been a known dinner gap for this day." },
  { date: "2026-09-08", value: 137, note: "final — usual eggs-over-hard-and-sausage-patty breakfast, a small popcorn snack, lunch (shrimp, hard boiled eggs, Chobani yogurt), and dinner (panko-crusted self-caught fluke with a spring mix salad). Sep 5-7 (holiday weekend) not logged, by request." },
  { date: "2026-09-09", value: 155, note: "final — no breakfast; a Dainobu (56th St) chicken karaage over rice with spicy mayo, a Sesame Dango (5 pieces), and a Chobani blueberry yogurt for lunch; a small popcorn snack (3 cups); a Trader Joe's trail mix snack; a rice protein/PB/almond milk shake (no banana); and a steak/avocado/broccoli/sweet potato/naan dinner." },
  { date: "2026-09-10", value: 140, note: "final — usual eggs-over-hard-and-sausage-patty breakfast, a rice protein/PB/banana shake, and 2 Mamoun's Falafel shawarma sandwiches for dinner." },
  { date: "2026-09-11", value: 210, note: "final — usual eggs-over-hard-and-sausage-patty breakfast, a Chobani strawberry yogurt, a Sun Chips Garden Salsa bag, a lunch of chicken salad, jerk shrimp, and a second Chobani strawberry yogurt, an afternoon PB/banana/rice protein shake (with creatine), and a ribeye steak/avocado/broccoli/sweet potato dinner logged retroactively." },
  { date: "2026-09-12", value: 109, note: "partial — a single grilled jerk chicken leg/thigh (grocery hot bar) after the morning Pilates class, and an after-gym double-chicken Gai Chicken & Rice bowl (Fulton St) so far." },
  { date: "2026-09-13", value: 143, note: "partial — 2 deli hero sandwiches (Boar's Head lower-sodium ham, honey turkey, salami, no mayo, no photo) during the fishing trip, plus the self-caught panko fluke & salad dinner; beer and chips from the fishing day still not detailed or logged." },
  { date: "2026-09-14", value: 136, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt, a Chick-fil-A 4-count Chicken Strips meal with a Chobani blueberry yogurt for lunch, and an afternoon PB/banana/rice protein shake (with creatine) so far." },
  { date: "2026-09-15", value: 165, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt, a BBQ shrimp/2 hard boiled eggs/Chobani blueberry yogurt/Sun Chips/gummy bears lunch, a Smash Foods Jam-Packed Bites snack, and half a Whole Foods rotisserie chicken for dinner, logged retroactively 2026-09-18. Day likely complete but not explicitly confirmed." },
  { date: "2026-09-16", value: 125, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips bag, a company BBQ lunch (brisket, pulled pork, green beans, cornbread), and a Whole Foods rotisserie chicken leg quarter with a side salad for dinner, all logged retroactively 2026-09-18. Day likely complete but not explicitly confirmed." },
  { date: "2026-09-17", value: 147, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips bag, a shrimp/2 hard boiled eggs/Chobani raspberry yogurt/Lemon Raspberry Cheesecake (60% eaten) lunch, and a Gai Chicken & Rice dinner, all logged retroactively 2026-09-18. Anything else from the day (snacks) not logged." },
  { date: "2026-09-19", value: 107, note: "final — no breakfast (confirmed skipped), a Whole Foods hot bar Roasted Pork with Grilled Pineapple & Lime (0.64lb, scale-weighed) plus an Apple Pie Cookie for lunch, and 4 slices of a family-dinner sausage/pepperoni/ham pizza (no cheese — ate from the cheese-free half of the pie), logged retroactively 2026-09-20." },
  { date: "2026-09-20", value: 156, note: "partial — a Whole Foods hot bar Oven Roasted Turkey (~4oz) with 2 hard boiled eggs for lunch, ~1 cup ground beef with onions, half a baked sweet potato, and half an avocado for dinner (no photo, described only), and a standard rice protein/PB/banana shake in the evening, same-day entries. Breakfast not confirmed either way." },
  { date: "2026-09-21", value: 132, note: "final — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani raspberry yogurt, a Tandori Shrimp (0.34lb, scale-weighed)/2 hard boiled eggs/Sun Chips lunch, a pork chop with spring mix salad/avocado/red wine vinegar dressing for dinner, and a Trader Joe's PB granola bar. Bobby confirmed these are the final totals — the planned protein shake never happened, so the day landed 48g short of the 180g target." },
  { date: "2026-10-03", value: 96, note: "final — a 2-egg spring mix omelette with 4 strips thin bacon for brunch, 2 onigiri (tuna mayo + karaage, estimated) for lunch, a PayDay Peanut Caramel Bar snack, and a Chipotle carnitas burrito (brown rice, pinto beans, two salsas, sour cream, fajita veggies, romaine) for dinner. Bobby confirmed he's done with meals for the day, so the day landed 84g short of the 180g target. First meals logged since Sep 21, a 12-day gap in food logging." },
  { date: "2026-10-04", value: 155, note: "partial — an after-gym Gai Chicken & Rice double-chicken bowl, a PayDay Peanut Caramel Bar, and a rice protein/whole peanut shake (no banana or peanut butter) so far; no earlier meals logged yet today. Already within 25g of the 180g target." },
  { date: "2026-10-05", value: 131, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, a Community Snacks Sour Cream & Onion chips bag at ~11 AM, a 0.47 lb tuna salad with 2 hard boiled eggs and a Chobani blueberry yogurt for lunch, and a Boar's Head oven roasted turkey spinach wrap for dinner (described only, rough estimate). Not explicitly confirmed as the final meal of the day." },
  { date: "2026-10-06", value: 155, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, a 0.34 lb tuna salad with 2 hard boiled eggs and a Chobani raspberry yogurt for lunch, and 0.60 lb of Whole Foods grilled jerk chicken (boneless thighs) for dinner. Not explicitly confirmed as the final meals of the day." },
  { date: "2026-10-07", value: 198, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani raspberry yogurt and a Sun Chips Garden Salsa bag, a Community Snacks Sour Cream & Onion chips bag midday, a 0.45 lb tuna salad with 2 hard boiled eggs, a Chobani raspberry yogurt and a Nature's Bakery Blueberry Fig Bar for lunch, and 1.5 ribeye steaks for dinner. Not explicitly confirmed as the final meals of the day." },
  { date: "2026-10-13", value: 34, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag. Later meals (including any pie slices) not yet logged." },
  { date: "2026-10-14", value: 161, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, a Community Snacks Sour Cream & Onion chips bag at ~11 AM, a 0.37 lb tuna salad with 2 hard boiled eggs and a Chobani raspberry yogurt for lunch, and 1 whole no-salt ribeye with a small side salad for dinner. Any pie slices after dinner not yet logged." },
  { date: "2026-10-15", value: 213, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, lunch of an unlabeled Cuban sandwich with no cheese (rough visual estimate), a pickle spear, a Chobani strawberry yogurt, a Sun Chips Garden Salsa bag and a Nature's Bakery Blueberry Fig Bar, an afternoon rice protein/2 tbsp PB/almond milk shake, and a post-workout 0.52 lb Whole Foods hot bar chicken thighs plus a Whole Foods pumpkin pie slice. Breakfast not logged (may have been skipped, not confirmed); day not confirmed complete." },
  { date: "2026-10-16", value: 126, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with a Chobani strawberry yogurt and a Sun Chips Garden Salsa bag, plus a lunch of an unlabeled Cuban sandwich with no cheese (rough visual estimate), a pickle spear, a Chobani strawberry yogurt and a Community Snacks Sour Cream & Onion chips bag. Dinner was a plain no-cheese smash burger with pickles (rough visual estimate). Not explicitly confirmed as the final meal of the day." },
  { date: "2026-10-17", value: 144, note: "partial — post-Pilates 0.55 lb Whole Foods grilled jerk chicken (boneless thighs) and an after-weight-training 0.69 lb Whole Foods chimichurri roasted chicken legs (boneless thighs); breakfast and other meals not yet logged." },
  { date: "2026-10-19", value: 89, note: "partial — usual breakfast plus a 0.38 lb tuna salad, 2 hard boiled eggs, Chobani strawberry yogurt and Sun Chips Garden Salsa for lunch; dinner and any other meals not logged yet." },
  { date: "2026-10-23", value: 32, note: "partial — usual eggs-over-hard-and-sausage-patty breakfast with Chobani strawberry yogurt only (no chips); no other Oct 23 meals logged yet." },
  { date: "2026-11-14", value: 102, note: "partial — from Food Inbox photos: grilled chicken, rice/beans/ribs and a pumpkin pie slice (all estimates); other meals not logged." },
  { date: "2026-11-16", value: 50, note: "partial — only the steak and broccoli dinner (weighed) was photographed; other meals not logged." },
  { date: "2026-11-17", value: 96, note: "partial — breakfast, a gummy bear snack (rough estimate), a tuna salad lunch, and a salad and bran cereal dinner (estimates); any other food not logged." },
  { date: "2026-11-18", value: 108, note: "partial — usual breakfast, a pastrami sandwich lunch (estimate) and a steak and salad dinner (weighed steak); no other meals logged." },
  { date: "2026-11-19", value: 18, note: "partial — breakfast was just yogurt and Sun Chips (confirmed), lunch was chips and a fig bar; dinner and any other food not logged." },
  { date: "2026-11-20", value: 36, note: "partial — usual breakfast plus a second bag of Sun Chips (confirmed); no other meals logged." },
  { date: "2026-11-21", value: 67, note: "partial — only the Whole Foods hot bar jerk chicken was photographed; other meals not logged." },
  { date: "2026-11-23", value: 134, note: "partial — breakfast without chips, a pastrami sandwich and chips lunch (estimate) and a 262 g steak dinner; no sides or other food logged." },
  { date: "2026-11-24", value: 34, note: "partial — usual breakfast only; other meals not logged." },
  { date: "2026-11-25", value: 79, note: "partial — usual breakfast and a takeout chicken and rice dinner (estimate); lunch and other food not logged." }
];
