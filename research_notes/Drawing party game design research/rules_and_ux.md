# Pictionary rules and drawing-and-guessing party game UX

## 1. What are the exact official rules, and how do variants differ?

### Takeaway
There is no single official rule set: the 1993 Milton Bradley sheet and Mattel's 2013 sheet agree on the core loop (60-second timer, roll only after a correct guess, rotating picturist, All Play races, no letters, numbers or talking) but differ on the fifth category, how All Play triggers, wild squares, and the winning condition. An implementation should pick one as the default (the 2013 Mattel sheet is the most complete of the two) and expose the differences as settings.

### Cited Findings

**Edition A: "Rules for Pictionary", Milton Bradley, ©1993 Pictionary Inc.** All bullets from [Hasbro instruction PDF](https://www.hasbro.com/common/instruct/pictionary.pdf) (a scanned image PDF, read page by page):
- Equipment: board, one-minute timer, 496 cards, 4 category cards, die, 4 playing pieces, 4 pads, 4 pencils.
- Teams: divide equally into teams of two to four (the sheet's wording, "see instructions on number of players"). Uneven teams are allowed. With three players there are two teams and one person draws for both all game. Above 16 players, add a fifth team or enlarge teams.
- Categories: P = Person/Place/Animal (proper names included); O = Object (nouns that can be touched or seen); A = Action (verbs that can be performed); D = Difficult; AP = All Play (any type of word or expression). A triangle before any word on a card also makes it All Play.
- Start: all pieces on Start; each team picks a picturist; each team rolls and the highest picks the first card. The first word is an All Play. The die is not rolled to advance at the start.
- Turn: the category is that of the square the team's piece is on. The picturist gets 5 seconds to study the word, then the 60-second timer starts.
- Correct guess in time: roll the die, move, draw a new card, change picturist, keep playing.
- Timeout: play passes left. The next team draws a new card for the square it already occupies and does not roll.
- The die is rolled only after a word is identified in time, or when a team is first to identify an All Play word. Any number of pieces may share a square.
- Picturist rotates every time a team must sketch.
- All Play: every team's picturist sees the word; all sketch at once; first team to identify it takes the die, rolls, moves and continues its turn. If nobody gets it in 60 seconds, play passes left.
- Winning: the first team to land on Finish and guess the word wins. It does not have to be on that team's turn; it can be another team's All Play.
- Drawer may not: use verbal or physical communication with teammates; include letters or numbers; use secret or pre-arranged clues (an ear for "sounds like", dashes for letter counts).
- Allowed: homophones (draw "mail" for "male"); an X only to cross something out or mark a spot, never as a letter; unlimited paper.
- Answer precision is agreed by the teams before the game (e.g., whether a variant word form counts).

**Edition B: Mattel Pictionary, ©2013 (BJM16).** All bullets from [Mattel BJM16 sheet](https://service.mattel.com/instruction_sheets/BJM16-ENG.pdf):
- Contents: 120 adult cards, 80 junior cards, board, 4 movers, sand timer, die, category cards, pad, 4 pencils. Ages 8+, 2 to 4 teams, equal sizes, maximum four.
- Colour-coded categories: Yellow = Object; Blue = Person/Place/Animal; Orange = Action; Green = Difficult; Red = Miscellaneous (any type of word).
- Start: highest die roll starts; no roll to leave Start. The Start space is yellow, so the first word is an Object (no opening All Play, unlike 1993).
- Timer is one minute. Same roll-on-success, pass-left-on-failure loop as 1993; picturist must change for every new word.
- All Play is a board square: all teams' picturists draw the word in the category matching the All Play square's colour, simultaneously. First correct team gets the die, rolls and continues.
- Mixed ages in an All Play: if one picturist is junior, both use a junior card.
- Wild squares: the picturist may choose any category on the card, and must announce it before drawing (adult deck).
- Winning: reach the final All Play square (exact roll not required), then, while controlling the die, be first to identify the All Play word. If another team gets it, the die passes to them. A team on the final square cannot win on another team's turn; it must regain the die first.
- Drawer may: draw anything related to the word; split it into syllables; use homophones.
- Drawer may not: use "ears" for "sounds like" or dashes for letter count; use letters or numbers; speak to teammates; use sign language.

**Edition C: a 2023 variant (Pictionary Adults Only, HRN40)**, showing how far official variants drift. From [Mattel HRN40 sheet](https://service.mattel.com/instruction_sheets/HRN40-Eng.pdf):
- 2 teams, two parallel linear tracks, no die. Each card offers three clues worth 1, 2 or 3 points; the picturist picks one and the team moves that many spaces.
- No letters, numbers or symbols; arrows are allowed. The picturist may not speak but may motion to indicate teammates are close (not charades). This is looser than the 1993 and 2013 sheets.
- All Play triggers when the mover is on a triangle space at the start of the turn. Win by reaching the final space and winning an All Play on your own turn.

**Other variants**
- Card subject count varies (5 or 6) by edition; some editions have a square that lets the player choose the word; by 1994 there were 11 US versions — [Wikipedia](https://en.wikipedia.org/wiki/Pictionary)
- Junior Pictionary makes the Start square an All Play (from a search summary only, sheet not read) — [Mattel DWV65 sheet](https://service.mattel.com/instruction_sheets/dwv65-eng.pdf)

### Inferences
- Implementable state machine: `pick teams → order by die → [turn: category = square(team); reveal word (5 s); 60 s draw; success → roll, move, rotate picturist, same team; fail → next team, no roll] → All Play branch (all picturists, first correct team takes control) → win check`.
- Settings worth exposing: timer length (default 60 s); peek time (default 5 s); fifth category (All Play card vs. Miscellaneous); opening All Play (1993) vs. Object (2013); wild squares; win rule (1993 loose vs. 2013 strict final All Play); answer strictness; gesture leniency.
- House rules commonly played (steals on timeout, no board and first to N points, shorter or longer timers) can be offered as modes. I did not source these; treat them as design options and not as documented conventions.

### Gaps
- Neither sheet read gives the number of board squares, the square layout or sequence, or the die's faces. Do not claim these as official; design an original board.
- No current (2024–2026) classic-edition Mattel sheet was located and read. 2013 is the latest classic sheet reviewed.
- wikiHow could not be fetched (the tool refused the site), so it contributed nothing.

## 2. How do digital drawing-and-guessing games handle lobbies, joining, scoring, hints, close guesses, tools, mobile and complaints?

### Takeaway
The dominant pattern is link or code joining without an account, host-configurable rounds, timer and custom words, time-weighted scoring with a drawer bonus, and timed letter hints. The recurring complaints are trolls, written words on the canvas, weak moderation, bots and lag (web games) and unreliable camera tracking (Pictionary Air).

### Cited Findings

**skribbl.io**
- Private room options: 2–20 players; many languages; draw time 15, 20, 30, 40, 50, 60, 70, 80, 90, 100, 120, 150, 180, 210 or 240 s; 2–10 rounds; game modes Normal, Hidden, Combination; 1–5 word choices; 0–5 hints (can be disabled); custom-words-only option. Defaults were not visible. — [skribbl.io](https://skribbl.io/)
- Loop: drawer picks one of the offered words, others guess, most points wins; spelling is not allowed. — [skribbl.io](https://skribbl.io/)
- Scoring (fan guide, unofficial): first correct guess earns the most, scaled by time remaining; later guessers earn less; drawer gets a bonus per correct guess; no penalty for wrong guesses. — [iogameguide](https://iogameguide.com/guides/skribbl-io-guide)
- Hints (same guide): blanks show word length; letters are revealed one by one as time runs out. — [iogameguide](https://iogameguide.com/guides/skribbl-io-guide)
- Tools (same guide): brush, roughly 20-colour picker, size slider, undo, clear; no layers or opacity. The list omits any fill tool, so treat it as possibly incomplete. — [iogameguide](https://iogameguide.com/guides/skribbl-io-guide)
- Mobile (same guide): runs in mobile browsers with touch controls. — [iogameguide](https://iogameguide.com/guides/skribbl-io-guide)
- Moderation and complaints (same guide): written words are not auto-detected; private-room owners can kick and ban; public rooms rely on reporting with limited enforcement. — [iogameguide](https://iogameguide.com/guides/skribbl-io-guide)

**Drawize** (all from the [official FAQ](https://www.drawize.com/frequently-asked-questions))
- Private rooms for 2–100 players plus unlimited spectators; join by room link or room code, including mid-game; host can hide the code (for streaming).
- Host sets rounds, draw time, language, custom words (minimum 5, 20+ recommended) and a Teams Mode with named teams, player- or host-assigned.
- Responsive, touch-optimised mobile web, no app needed.
- Public rooms use automated filters for profanity and inappropriate drawings; private rooms recommended for children and classrooms.
- A third-party listing says room codes are 4 letters and offers QR joining (search summary, unverified) — [onlineparty.games](https://onlineparty.games/games/drawing-games/drawize)

**Gartic.io**
- Public rooms or create a public or private room; web, Android and iOS. Unofficial portals say first to 120 points wins, faster guesses score more, the drawer often scores when others guess, and a hint button trades points for help. These are unverified portal claims. — [igre.games](https://en.igre.games/gartic-io-draw-guess-win/), [causalzap](https://causalzap.com/en/games/gartic-io/)
- App Store reviews: toxic chat and harassment are the most common complaint; no chat filter and unsuitable for children; bots filling rooms and kicking players (Arabic servers); slow loading and lag; mobile differs from PC with undo limited to two steps; requests for owner kick/ban, a friends feature and revealing the answer when nobody guesses. Praise: fun, accessible, few ads. These are individual reviews, not measured prevalence. — [App Store reviews](https://apps.apple.com/us/app/gartic-io/id1270393677?see-all=reviews)
- Gartic Phone is a different (telephone-style) game; do not merge its features or reviews with Gartic.io.

**Pictionary Air** (camera tracks a light pen; reviews span several years)
- Complaints: stray light (reflections, TVs, outdoor lights) registered as strokes; pen drops out or loses fast movements; sensitive to room lighting and camera placement; pen connection faults; app lag and crashes. — [Amazon reviews](https://www.amazon.com/gp/aw/reviews/B07P5PQZY7), [Google Play](https://play.google.com/store/apps/details/Pictionary_Air?id=com.mattel.pictionaryair&hl=en_SG), [BoardGameGeek comments](https://boardgamegeek.com/boardgame/272889/pictionary-air/ratings?rated=1&comment=1) (from a search summary; individual pages not read)

**Close-guess feedback**
- Open-source skribbl clones implement an "is close!" message visible only to the guesser; thresholds vary (one letter off for words of 4+ letters; or edit distance 1, or 2 for words longer than 6). This is clone behaviour from a search summary, not verified skribbl.io behaviour. — [betterskribbl PR](https://github.com/CodeWithInferno/betterskribbl/pull/9), [scribble-clone](https://github.com/Mayankvatsal901/scribble-clone)

### Inferences
- Recommended online defaults: join by link plus short code, no account; host kick/ban; private by default; configurable rounds, timer (around 60–80 s) and hints.
- Close guess: normalise (case, spaces, hyphens, accents), then Damerau-Levenshtein distance 1 (2 for long words); show the notice only to that guesser and hide near-misses and correct answers from others' chat.
- Scoring: guesser points proportional to time left plus a floor; drawer points per correct guesser; zero for the drawer if nobody guesses.
- Mobile layout: canvas on top with fixed aspect ratio, compact tool strip, guess input pinned above the keyboard, chat collapsible; block page scroll and pinch on the canvas; sync strokes in normalised coordinates. This is design judgement, not sourced.
- Lessons from complaints: multi-step undo, reveal the word after every round, chat filter and reporting, anti-bot limits on joins and kick votes, reconnect handling.

### Gaps
- No primary documentation of skribbl.io's scoring formula, hint timing or close-guess threshold.
- No reliable source on mobile layouts of any of these games; no hands-on testing was done.
- Gartic.io's official rules page was not read; Drawize's scoring, hints and tools are not documented in its FAQ.

## 3. What works best for in-person play (phone shows the word, people draw on paper)?

### Takeaway
The established one-phone pattern is press-and-hold to reveal, hide on release or loss of focus, and a locked "next" button until the player has actually looked. Timer and scoring can follow the official rules (5 s peek, 60 s draw, winner of an All Play takes control).

### Cited Findings
- A pass-and-play word game (Undercover Pass) uses press-and-hold to see the word and release to hide; auto-hides on app switch, lost focus or leaving the card; keeps "Next" locked until the player has peeked; holds word assignments only in memory. — [GitHub README](https://github.com/peterkuo/undercover-pass)
- Other open-source party games use the same pattern, some with a "Hide & Pass" step, a setting to disable hold-to-peek, or keyboard hold (Space/Enter). — [mr-impostor](https://github.com/steven23lz/mr-impostor), [undercover-mr-white](https://github.com/abrahamjamesdomingo/undercover-mr-white) (search summary)
- Official timing: 5 seconds to examine the word, then a 60-second timer. — [1993 rules](https://www.hasbro.com/common/instruct/pictionary.pdf)
- For All Play, every team's picturist sees the same word before all start together. — [1993 rules](https://www.hasbro.com/common/instruct/pictionary.pdf), [2013 rules](https://service.mattel.com/instruction_sheets/BJM16-ENG.pdf)
- Answer strictness should be agreed before play. — [2013 rules](https://service.mattel.com/instruction_sheets/BJM16-ENG.pdf)

### Inferences
- Flow: handoff screen ("Pass to <name>, team <X>") → press-and-hold to reveal word and category → release hides → explicit "Start timer" (never auto-start on reveal) → large countdown with sound and vibration, word hidden → big "Got it" (choose team for All Play) and "Time's up" buttons → show the word → update score/board → next handoff.
- For All Play, show the word once to all picturists huddled together, or let each hold in turn before the single shared start.
- Keep the screen awake (Wake Lock), handle iOS long-press side effects (disable text selection and callout), work offline, persist score across reloads but not the visible word.
- Allow "re-peek" (hold again) during the timer, an undo for mis-tapped results, and a limited "skip word" before the timer starts.
- Scoring modes: board mode (die and categories, as official) and quick mode (1 point per word, first to N or fixed rounds).

### Gaps
- No user research or comparative usability evidence on hold-to-reveal versus tap-to-reveal was found; the sources are example implementations.

## 4. Trademark and IP: who owns the name, and what is protected?

### Takeaway
"Pictionary" is a registered trademark tied to Mattel and/or Pictionary Inc.; do not use it, its logo or look in the product's name or branding. Copyright does not cover game methods or titles, but does cover the expression (rules text, art, and potentially card content), so write original rules text, art and word lists. This is research, not legal advice.

### Cited Findings
- Copyright does not protect a game's basic concept, title or methods of play; parts with sufficient literary or pictorial expression (written rules, board or packaging artwork) can be protected. — [US Copyright Office, Games](https://www.copyright.gov/register/tx-games.html)
- Mattel's 2013 sheet: "PICTIONARY and associated trademarks and trade dress are owned by Pictionary Incorporated." — [BJM16 sheet](https://service.mattel.com/instruction_sheets/BJM16-ENG.pdf)
- Mattel's 2023 sheet: © Mattel, with ® and ™ designating "U.S. trademarks of Mattel, except as noted", under the Pictionary ® logo. — [HRN40 sheet](https://service.mattel.com/instruction_sheets/HRN40-Eng.pdf)
- US serial 73529303 (Reg. 1392492, filed 1985) is listed to Pictionary, Inc. — [Justia](https://trademarks.justia.com/735/29/pictionary-73529303.html); foreign records list Mattel, e.g. Canada application 546201 — [TrademarkElite](https://www.trademarkelite.com/canada/trademark/trademark-detail/546201/PICTIONARY)
- History: created by Robert Angel, published 1985 by Angel Games; licensed 1986 to Western Publishing; Hasbro acquired rights in 1994. Wikipedia's text does not describe the later move to Mattel. — [Wikipedia](https://en.wikipedia.org/wiki/Pictionary)

### Inferences
- Safe approach: original name (not "-tionary" sound-alikes), original logo, colours, board art and packaging look (trade dress is claimed), original rules wording, self-authored word lists. Avoid "Pictionary" in the title, domain, app-store keywords and marketing; get legal advice before any comparative reference.
- Generic mechanics (draw and guess, teams, timer, category squares, All Play-style races) are methods of play. Consider renaming "All Play" and "Picturist" as a precaution; I did not check whether either is a registered mark.
- Card word lists: individual words are generally not copyrightable, but a creatively selected and arranged compilation can be. This is general legal background that I did not verify with a source here. Do not copy commercial lists.
- Patents on specific hardware or tracking technology (relevant to Pictionary Air-style camera drawing) were not researched.

### Gaps
- The chain of title from Pictionary Inc. to Mattel and the current USPTO owner of record were not confirmed; check USPTO TSDR and assignment records.
- Trademark status in any specific launch market was not checked.
- The current Copyright Office circular (FL-108 or its successor) was not read directly; only the Office's "Games" registration page was.

## Constraint compliance
No commercial card word lists were collected or reproduced. (The HRN40 sheet prints a sample card as an illustration; its clues are deliberately not copied here.)
