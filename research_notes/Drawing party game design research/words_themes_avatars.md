# Word library (themes, difficulty, drawability, sources, safety, avatars)

Researched 2026-12-29. "(search summary)" means the claim comes from a search-result synthesis and the page itself was not opened. Theme counts, tiering formulas and allocations under Inferences are design proposals, not sourced facts. No commercial game-card word lists were collected.

## 1. Theme taxonomy for a family/friends audience (Indian and international), and thin themes

### Takeaway
No source found gives a validated theme taxonomy or drawable-word counts per theme, so the taxonomy below is a proposal. Festival themes (Diwali, Holi, Christmas) are narrow. Reach 3000 unique words with broad evergreen themes and treat festivals as small overlay packs that borrow tagged words from them.

### Cited Findings
- A children's parenting site suggests Diwali drawing cards made from festival objects, colour-coded by difficulty, and category cards as an alternative to single words; motifs it mentions include lamps, a brass vessel, a rocket and sparklers (search summary) — [ParentCircle](https://www.parentcircle.com/diwali-activities-and-games-for-kids/article)
- A commercial teaching resource's Diwali word wall has only 27 vocabulary cards (search summary), one indication of how small the common Diwali vocabulary is — [Teach Starter](https://www.teachstarter.com/us/teaching-resource/diwali-word-wall-vocabulary-us/)
- Google's Quick, Draw! list (345 categories) covers animals, everyday objects, food, clothing, body parts, weather, vehicles, tools, instruments, buildings, sports and a few landmarks. It contains no India-specific foods, clothing, landmarks or cultural objects (from a summary of the file) — [Quick Draw categories.txt](https://raw.githubusercontent.com/googlecreativelab/quickdraw-dataset/master/categories.txt)

### Inferences
**Proposed structure:** each word has one primary theme (counted toward 3000) plus any number of tags (`diwali`, `india`, `kids`, `winter`). A theme pack is a tag query, so shared words ("sweets", "lamp", "fireworks") are stored once.

**Proposed primary allocation (sums to 3000):**

| Primary theme | Unique words |
|---|---|
| Animals and nature creatures | 300 |
| Food and drink (Indian and international) | 350 |
| Household and everyday objects | 400 |
| Actions and activities | 350 |
| Places, buildings, landmarks, travel, vehicles | 250 |
| People, jobs, characters (generic) | 180 |
| Nature, weather, seasons | 180 |
| Sports and games (cricket about 60, football about 50, rest 90) | 200 |
| Clothing, body, school, technology, music | 300 |
| Fun and silly phrases | 180 |
| Party and celebrations (general) | 80 |
| Countries, flags, world culture | 60 |
| Films and entertainment, incl. Bollywood (generic film concepts) | 80 |
| Festivals: Diwali 35, Holi 25, Christmas 30 | 90 |
| **Total** | **3000** |

**Rough realistic ceilings for good single words or short phrases (editorial estimates to test by drafting):** Diwali 30–60, Holi 20–40, Christmas 60–100, cricket 60–100, football 50–80, seasons (all four) 80–150, drawable countries 30–60 (most countries are identifiable only by flag or map outline, which is hard to draw). Bollywood is thin if actor names and film titles are excluded (see section 4).

- Show pack sizes honestly in the UI and offer "Festive mix" (festival words plus tagged evergreen words) so a Diwali game does not repeat within a few sessions. A game of 8 players × 3 rounds × 3 word choices consumes up to 72 words shown.
- For international players, tag India-specific words (for example "diya", "auto rickshaw", "dosa") with a `region` flag and let the host choose Global, India or Mixed. Offer spelling aliases for guesses (rangoli/rangoly, diya/deepak, football/soccer).

### Gaps
- No data on which themes Indian or international party-game players prefer.
- No authoritative source for per-theme drawable word counts; the ceilings above are untested.
- Holi, Christmas, cricket and Bollywood vocabulary sources were not searched.

## 2. Drawability criteria, difficulty tiers, and mapping to classic categories

### Takeaway
Concreteness, imageability and age of acquisition are the best available measurable proxies, but no study found shows they predict drawing-game difficulty. Use them for a first-pass score, then recalibrate tiers from the game's own guess-rate and time-to-guess data.

### Cited Findings
- Brysbaert et al. collected concreteness ratings on a 1 (abstract) to 5 (concrete) scale for 37,058 English words and 2,896 two-word expressions from over 4,000 participants (search summary) — [McMaster record](https://experts.mcmaster.ca/scholarly-works/57343)
- The Glasgow Norms rate about 5,500 English words on nine dimensions including imageability, age of acquisition, concreteness and familiarity — [University of Glasgow repository](https://eprints.gla.ac.uk/165799)
- Classic Pictionary categories are Person/Place/Animal, Object, Action, Difficult and All Play (search summary) — [Mattel instruction sheet](https://service.mattel.com/instruction_sheets/H9164-0726.pdf), [Game Rules](https://gamerules.com/rules/pictionary/)
- Usual drawing rules forbid letters, numbers and verbal or physical hints (search summary) — [Wikipedia: Pictionary](https://en.wikipedia.com/wiki/Pictionary)
- Quick, Draw! gives players 20 seconds to draw a prompt that a neural network then guesses (search summary) — [Wikipedia: Quick, Draw!](https://www.wikipedia.org/wiki/Quick,_Draw!)

### Inferences
**Drawability checklist (accept a word if all pass):**
1. A recognisable sketch is possible in about 60 seconds with a finger on a phone.
2. It can be conveyed without letters, numbers, logos or a specific person's likeness.
3. It has a distinctive visual feature separating it from near-neighbours (leopard/cheetah and jam/jelly fail).
4. A typical player (about age 10+ for family mode) knows the word.
5. It has one dominant meaning, or the theme shown disambiguates it.
6. One to three words, with simple spelling and listed accepted variants.
7. Safe under the content rules in section 4.

**Proposed tiers (thresholds are starting guesses, not research-derived):**

| Tier | Heuristic | Original examples | Share of 3000 |
|---|---|---|---|
| Easy | concreteness ≥ 4.5, early age of acquisition, single object, few strokes | kite, mango, ladder | 40% (1200) |
| Medium | concrete but needs a scene, parts or a distinctive detail; common actions | lighthouse, juggling, auto rickshaw | 35% (1050) |
| Hard | concreteness about 2.5–4, or needs a metaphor or sequence | jealousy, traffic jam, echo | 20% (600) |
| Fun/challenge | silly combinations, opt-in | penguin on a scooter | 5% (150) |

**Mapping:** Person/Place/Animal ← animals, jobs, places; Object ← household, food, clothing, tech, vehicles; Action ← verbs and activities; Difficult ← hard tier from any theme; All Play ← a round type where everyone guesses, not a word attribute. Store `category`, `theme tags` and `difficulty` as separate fields.

**Scoring pipeline:** draft original words by theme → join against concreteness/AoA norms → flag words with no rating (most phrases and Indian terms) for manual review → family playtest → update tiers from live data: share of guessers who solve it, median time to guess, and how often drawers skip it.

- Concreteness is not drawability: "air" or "vitamin" can be fairly concrete yet hard to draw, while some abstract words ("love") are easy because of a conventional symbol. Manual override is required.

### Gaps
- Found no study validating concreteness or imageability against draw-and-guess success.
- Full instructions and methods of the Brysbaert paper could not be fetched (Springer returned 503, CORE 403), nor could a PMC page (bot check).
- Norms are for English; Indian-English and Hindi-origin words are likely under-covered (not verified).

## 3. Openly licensed word lists and concreteness datasets

### Takeaway
Safest inputs are Quick Draw categories (CC BY 4.0), Wikidata (CC0) and the Glasgow Norms (CC BY 4.0, on the paper record). Brysbaert ratings are very useful but their original licence was not confirmed, so use them offline for scoring and do not ship the ratings until checked.

### Cited Findings
- Quick Draw dataset: CC BY 4.0, 345 categories; drawings were moderated but the repository warns they may still contain inappropriate content — [googlecreativelab/quickdraw-dataset](https://github.com/googlecreativelab/quickdraw-dataset)
- Wikidata structured data is CC0 1.0; other namespace text is CC BY-SA 4.0 — [Wikidata:Licensing](https://www.wikidata.org/wiki/Wikidata:Licensing)
- Glasgow Norms paper: published under CC BY 4.0; the repository record marks the data availability statement "No" — [Glasgow repository](https://eprints.gla.ac.uk/165799); article (not fetched, 503) at [Springer](https://link.springer.com/article/10.3758/s13428-018-1099-3)
- Brysbaert ratings appear in the NoRaRe database, whose page states CC BY 4.0 for the database — [NoRaRe](https://norare.clld.org/sources/Brysbaert2014). A third-party re-upload labels them MIT (search summary) — [Hugging Face](https://huggingface.co/datasets/StephanAkkerman/concreteness-ratings). These labels differ and neither is a confirmed statement from the original authors.
- WordNet is not public domain, and Wiktionary notes it is unclear whether the WordNet 3.0 licence is compatible with CC BY-SA 4.0 — [Wiktionary:Public domain sources](https://en.wiktionary.org/wiki/Wiktionary:Public_domain_sources)
- SCOWL (spelling word lists by Kevin Atkinson) has a multi-part licence including BSD-style material from Ispell (search summary) — [Debian copyright file](https://metadata.ftp-master.debian.org/changelogs/main/s/scowl/stable_copyright)
- wordfreq code is Apache-licensed, but its data may be CC BY-SA 4.0 with further source-specific conditions such as crediting SUBTLEX authors (search summary) — [NOTICE](https://cdn.jsdelivr.net/npm/nodewordfreq@0.2.1/NOTICE.md)

### Inferences
- Write the 3000 words as an original list; use datasets to validate, score and spot gaps rather than bulk-import.
- Avoid mixing CC BY-SA text (Wiktionary) into the shipped word list, to keep ShareAlike obligations off it.
- Keep a credits screen for any CC BY source used (Quick Draw, Glasgow, LDNOOBW).
- Quick Draw's 345 categories can seed only about a tenth of the library and none of the Indian content.

### Gaps
- Original Brysbaert supplementary-file licence: check the Springer article or the Ghent lab download page.
- Kuperman age-of-acquisition norms' licence not researched.
- Whether Glasgow ratings files carry the same CC BY licence as the article should be confirmed on the journal page.

## 4. Content safety for family play

### Takeaway
A curated original list covers what the game shows, but player guesses, names, chat, custom words and drawings are user-generated content that needs filtering, reporting and blocking. Real people's names and likenesses, especially Bollywood actors, are best left out.

### Cited Findings
- Google Play requires apps with user-generated content to have users accept terms, define and prohibit objectionable content, moderate on an ongoing basis, and offer in-app reporting and blocking (search summary) — [Play UGC policy](https://support.google.com/googleplay/android-developer/answer/9876937)
- Google Play restricts social apps mainly focused on chatting with strangers or anonymously from targeting children (search summary; check the live Families text) — [Play Families help](https://support.google.com/googleplay/android-developer/answer/9893335)
- LDNOOBW offers profanity lists in 28 language entries including Hindi and Filipino, under CC BY 4.0 (© Shutterstock); the maintainers note such lists are subjective and vary by culture and region — [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words)
- The Delhi High Court has granted interim personality-rights protection to several Bollywood figures, largely against merchandise and AI/deepfake misuse, including Abhishek Bachchan (Sept 2025) — [SCC Online](https://www.scconline.com/blog/post/2025/09/12/del-hc-protects-abhishek-bachchans-personality-rights/) — and Hrithik Roshan — [Bar and Bench](https://www.barandbench.com/news/delhi-high-court-protects-hritik-roshans-personality-rights). No game-specific case was found.

### Inferences
- Exclude from the built-in list: sexual content, slurs, drugs, alcohol and tobacco (in family mode), weapons and gore, death and disasters, body-shaming, caste, religion-based stereotypes, politics and contested borders or maps.
- Religious figures (deities, Rama, Sita, Ganesha, Jesus) appear in festival vocabulary, but a timed, joke-friendly drawing may offend. Prefer objects and customs (diya, rangoli, star, stocking) and leave figures out by default.
- Bollywood pack: use generic film concepts (hero, villain, dance number, clapperboard, popcorn, interval) rather than actors, dialogue, song lyrics or film posters. Apply the same to footballers, cricketers, brands and cartoon characters.
- Run the profanity filter on usernames, chat and custom words, in English plus Hindi including romanised Hinglish spellings (coverage of romanised forms in LDNOOBW was not checked). Watch for false positives.
- Default to private rooms by invite code, no public stranger matchmaking, host kick and mute, a "report drawing" button and an option to disable chat (keep guess input only).

### Gaps
- Child data-protection law (India DPDP Act, US COPPA, EU GDPR-K) and Apple App Store rules were not researched.
- Trademark treatment of brand or character names as prompts was not researched.

## 5. Emoji or SVG funny avatar options and licences

### Takeaway
DiceBear's CC0 styles (such as Thumbs, Critters, Bears, Cats and Open Peeps; Fun Emoji is CC BY 4.0, not CC0) need no attribution and are the simplest choice. Noto Emoji is permissive; OpenMoji is usable but carries ShareAlike.

### Cited Findings
- DiceBear code is MIT; each style has its own licence. The licence page lists 69 styles — [DiceBear licences](https://www.dicebear.com/licenses/)
  - CC0 1.0 (50 styles), including Thumbs, Bears, Cats, Dogs, Critters, Blobs, Moods, Pixel Art, Lorelei, Notionists, Open Peeps
  - CC BY 4.0 (14 styles), including Adventurer, Big Ears, Big Smile, Croodles, Fun Emoji, Micah, Miniavs, Personas, Toon Head
  - MIT: Icons (Bootstrap Icons)
  - Artist's own "free for personal and commercial use" terms: Avataaars, Bottts (and their Neutral variants)
- OpenMoji graphics are CC BY-SA 4.0 and require credit and an indication of changes; suggested line: "All emojis designed by OpenMoji – the open-source emoji and icon project. License: CC BY-SA 4.0" (search summary) — [OpenMoji FAQ](https://openmoji.org/faq). Its code is licensed separately under LGPL-3.0 — [npm](https://www.npmjs.com/package/openmoji)
- Noto Emoji: fonts under SIL OFL 1.1; tools and most images under Apache 2.0; region flags public domain or otherwise exempt — [noto-emoji README](https://raw.githubusercontent.com/googlefonts/noto-emoji/main/README.md)

### Inferences
- Recommended: DiceBear CC0 styles (Thumbs, Critters, Bears, Cats, Open Peeps) for generated avatars, with an emoji picker using Noto images as a fallback. Generate SVGs from a stored random seed so no photo uploads are needed, which also helps child safety.
- CC BY styles such as Fun Emoji and Big Smile look suited to a "funny" feel but need a credits entry.
- If OpenMoji is used and recoloured or composited (hats, accessories), the derived art must be shared under CC BY-SA 4.0.
- Relying on the device's native emoji font avoids shipping assets but looks different across platforms.

### Gaps
- Twemoji and Microsoft Fluent Emoji licences were not checked.
- Style visuals were not inspected, so suitability for children is unverified.
