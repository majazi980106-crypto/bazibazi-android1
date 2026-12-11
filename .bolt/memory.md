# Project memory

## Product intent & audience

- "بازی بازی" (Bazi Bazi): lightweight, modular, kid-friendly mobile game app (ages 7–8); Persian-language UI.
- Flow: splash → main menu → level roadmap (now 30 levels, locks/stars, header "از ۱ تا ۳۰") → playable levels 1–15; shop for avatars/accessories; 7-day daily-gift streak.
- Credit "ساخته شده توسط طهماسبی" on splash + menu footer.
- Levels 16–30 are friendly placeholders ("Game ready to load").

## Brand personality & voice

- Cheerful cartoon tone; playful, simple Persian labels (e.g., "نقشه بازی", "فروشگاه", "بپر!").
- Child-friendly UX: big targets, prominent circular back buttons, bouncy animations.

## Visual design & UX direction

- Vibrant gradients, soft shadows, floating cartoon cloud background, bouncy UI buttons.
- Coins pill + avatar preview (with equipped accessory) on home; animated star rating (1–3) in win/loss modal; daily-gift button with notification dot and streak calendar.
- Canvas API for action games; React-state UIs for educational/tap games; big on-screen controls.

## Decisions, constraints & rationale

- Stack: React + Tailwind + Lucide icons; Vite web app; direct imports (no lazy registry). Base screens/state/localStorage/back-button behavior preserved; audio engine untouched.
- Sound: fully synthesized via Web Audio API; audio starts after first tap (autoplay policy).
- Navigation: screens `menu`, `map`, `shop`, `game`; single-page state router synced with `pushState`/`popstate` for hardware back; circular Back button (with click sound) top-left on Map/Shop/Game.
- Persistence (localStorage, unchanged): `coins` (default 100), `unlockedLevels` ([1]), `levelScores` ({}), `ownedAvatars` (['cat']), `selectedAvatar` ('cat'), `dailyReward` ({ lastClaimDate, streak }). Streak resets if a day is skipped.
- Daily gift: 7-day streak pays 50/75/100/150/200/250/500 coins; once per day via date check.
- Shop: Cat free/default; Puppy 150, Panda 300, Dino 400, Astronaut 500; accessories Sunglasses 120, Crown 250; buying auto-equips; accessories render on home preview, removable by tapping.
- All games reuse a shared shell (HUD with coins/hearts/pause, circular back button, win/lose modal, animated stars, reward-once logic); GameScreen shell picks engine per level; 1–3 stars saved as best rating; next level unlocks via existing save system.
- Gameplay duration rule (levels 1–7): runner/driver/flyer tracks extended ~2x to 45–60s per run, more coins/stars spawned, star thresholds raised to match. Puzzle/tap games use 10 rounds with more variety (Supermarket: extra shelf items; Pattern Detective: mixed pattern types like red-red-blue, red-blue-red, red-blue-blue).
- Levels 1–7: L1–2 originals; L3 Sky Aviator (plane, dodge storms), L4 Space Cadet (rocket, asteroids), L5 Speedy Buggy (jump oil slicks), L6 Supermarket Fun (tap correct shelf items, wrong = red flash), L7 Pattern Detective (sequence puzzles, green flash + chime).
- Levels 8–15 (new batch):
  - L8 Ocean Cleanup (اقیانوس پاکیزه): steer yellow submarine; collect trash + pearls, dodge sharks.
  - L9 Jungle Leap (پرش در جنگل): timed jumps across logs/lily pads; missed jump splashes, costs a heart.
  - L10 Happy Farm (مزرعه شاد): herd wandering sheep into barn before 45s sunset timer.
  - L11 Little Pizza Chef (سرآشپز پیتزا): place ordered toppings (mushrooms/tomatoes/cheese) on dough, 6 orders.
  - L12 Fire Hero (آتش‌نشان قهرمان): steer fire truck through traffic, tap to spray water on flames.
  - L13 Rainbow Fishing (ماهیگیری رنگین‌کمان): catch only the requested colored fish, 8 to win.
  - L14 Dino Adventure (ماجراجویی دایناسور): jump lava rocks, collect golden eggs (worth 5) + coins.
  - L15 Shadow Match (بازی سایه‌ها): tap toy then its dark silhouette; match all 8 pairs.

## Open questions & assumptions

- Levels 16–30: placeholders until more mini-games are built.
- Verified only via build (zero errors); user play-test of extended levels 1–7 and new levels 8–15 pending.
- Monetization, difficulty tuning, and parent-facing features not specified.