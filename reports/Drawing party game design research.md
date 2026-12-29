# Run an original drawing game on Netlify

Build the game as a static front end plus **one authoritative WebSocket game server on Netlify**, which holds the secret word, timer, score and drawing log, with a small database only for unique nicknames. That became possible with Netlify Server, in Early Access since November 2026 and due for general availability on 7 January 2027, so no second realtime vendor is needed. Follow the team loop of the official 2013 Mattel Pictionary sheet (60-second turns, rotating drawer, all-team "All Play" rounds), but ship your own name, art, rules wording and word list. Write the roughly 3,000 words yourself, with broad everyday themes carrying the total and festival themes as small tagged packs. The biggest risks are the newness of the server product and the free plan's hard limit of 300 credits a month, so prove realtime drawing on real phones before building the rest.

## One Netlify server can run the whole game

Netlify Functions only answer requests, but Netlify Server runs a long-lived process that accepts WebSockets and works locally with `netlify dev` (Netlify CLI 27.17.0+, Node 24+) ([real-time docs](https://docs.netlify.com/build/server/real-time/), [local development](https://docs.netlify.com/build/server/local-development/)). The Free plan runs **one instance holding "a couple of hundred" open sockets** ([limits](https://docs.netlify.com/build/server/limits/)). For a party game that is an advantage: every room lives in one process, so the server sends the word only to the drawer, judges guesses and keeps the clock without any cross-server messaging.

The price is fragility. Connections close after 30 minutes on Free, instances are replaced after 8 hours even when busy ([limits](https://docs.netlify.com/build/server/limits/)), and a production deploy swaps instances ([server docs](https://docs.netlify.com/build/server/)). Room state lives in memory, so clients must reconnect automatically and the server should save room snapshots to Netlify Database or Blobs ([real-time docs](https://docs.netlify.com/build/server/real-time/)). APIs can still change before general availability, and Early Access is meant for evaluation and low-volume production ([server docs](https://docs.netlify.com/build/server/)).

Budget matters as much as code. The default server costs **3 credits per running hour**, and accounts created before 16 December 2026 are not charged for it until 7 January 2027 ([server docs](https://docs.netlify.com/build/server/)). The Free plan gives 300 credits a month, a production deploy costs **15**, previews cost nothing to deploy, and exhausting the credits **pauses all the team's sites** ([how credits work](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)). That is at most about 100 server hours a month, or about 50 after ten production deploys, before database and bandwidth use. Develop locally, check drafts, and deploy to production sparingly, using the command line or a Git connection. The documentation does not say whether drag-and-drop uploads can ship a server ([deploy docs](https://docs.netlify.com/deploy/create-deploys/)).

The alternatives are weaker fits. Supabase's free tier caps realtime at **100 messages a second across the project** ([limits](https://supabase.com/docs/guides/realtime/limits)) and counts every delivery ([usage](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages)). By my estimate, one 8-player room sending 10 stroke batches a second uses about 80 of that. Firebase's free plan has no Cloud Functions ([pricing](https://firebase.google.com/pricing)), so a player's phone would have to judge guesses. The credible fallback is Cloudflare Durable Objects, with a mature free tier and no charge for outgoing messages ([pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)), at the cost of a second account and deploy. Keep the game's messages behind a thin transport layer so that switch stays cheap.

## Borrow the mechanics, not the brand

Copyright does not protect a game's concept, title or methods of play, but it does protect expression such as rules text and artwork ([US Copyright Office](https://www.copyright.gov/register/tx-games.html)). The name is a trademark, and Mattel's sheet also claims the trade dress ([2013 rules](https://service.mattel.com/instruction_sheets/BJM16-ENG.pdf)). Keep "Pictionary" and sound-alikes out of the title, address and marketing, and draw your own logo, colours and any board. This is research, not legal advice.

No single official rulebook exists. The 1993 and 2013 sheets share the core loop: a team draws, a correct guess lets it roll, move and go again with a new drawer, and a miss passes play on without a roll. They differ at the edges.

| Rule | 1993 ([Hasbro PDF](https://www.hasbro.com/common/instruct/pictionary.pdf)) | 2013 ([Mattel PDF](https://service.mattel.com/instruction_sheets/BJM16-ENG.pdf)) |
|---|---|---|
| Fifth category | All Play | Miscellaneous; All Play is a board square |
| First word | All Play | Object |
| Wild squares | Not described | Drawer picks the category |
| Winning | Land on Finish and guess, even on another team's All Play | Reach the last square, then win an All Play while holding the die |

Default to the 2013 loop with a **target score instead of a board** in version one: one point per word, with a setting that requires the winning point to come from an All Play. That keeps the tension without copying a board, and neither sheet specifies a board layout anyway. Person/Place/Animal, Object, Action and Difficult work as word categories, while All Play is a round type. Both sheets ban letters and numbers and allow homophones. The 1993 sheet gives the drawer 5 seconds to study the word before the 60-second timer. The wikiHow page you listed could not be fetched, so it informed nothing here.

## Phones need two distinct play modes

For **in-app drawing**, set `touch-action: none` on the canvas so fingers draw instead of scrolling, handle cancelled touches ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Using_Pointer_Events)), and use coalesced pointer events where supported for smoother lines ([MDN](https://developer.mozilla.org/docs/Web/API/PointerEvent/getCoalescedEvents)). The rest is engineering judgement to verify on iPhone and Android. Send strokes as points on a fixed logical grid, batched every 50 to 100 milliseconds. The server should accept them only from the current drawer and keep the turn's stroke log, which gives watchers a view-only replay, lets late joiners catch up and makes undo simple. Leave the flood-fill tool until later, because anti-aliasing differences can make fills diverge between phones.

Guessing belongs to the drawer's teammates, or everyone on All Play. Ignore case, spaces and accents, accept listed spellings, and show "So close!" only to the guesser when one edit separates the guess from the answer (two for long words). Hide correct and near-correct guesses from others. Online games such as skribbl.io offer adjustable timers and hints ([skribbl.io](https://skribbl.io/)), and Drawize offers join-by-link, room codes and named teams ([FAQ](https://www.drawize.com/frequently-asked-questions)). Copy those conveniences. Gartic.io's app reviews, which are anecdotes and not a measured sample, complain of abuse, bots, lag and limited undo ([App Store](https://apps.apple.com/us/app/gartic-io/id1270393677?see-all=reviews)), which argues for private rooms, host removal and reconnect handling.

For **drawing on paper**, the phone should show a "pass to the drawer" screen, reveal the word only while pressed, hide it on release or app switch, and start the timer with a separate button. An open-source pass-and-play game uses this hide-on-release pattern ([Undercover Pass](https://github.com/peterkuo/undercover-pass)). Then offer large "Got it" and "Time's up" buttons, choose the winning team on All Play, and keep the screen awake.

## Write 3,000 words and let themes share them

Do not copy words from commercial game cards, even though your brief mentions them: a curated list can carry its own protection, a point of general legal background this research did not verify. Original words organised along the same categories achieve the purpose. Give each word one primary theme, a category, a difficulty and any number of tags, so a shared word such as "lamp" can appear in a Diwali game without being stored twice.

Your brief asks for single words, so keep the 3,000 to single words and treat silly phrases as a later bonus pack. The split below is a proposal, since no source validates theme sizes.

| Primary theme | Words |
|---|---|
| Household and everyday objects | 400 |
| Food and drink | 350 |
| Actions and activities | 350 |
| Animals and creatures | 300 |
| Clothing, body, school, technology, music | 300 |
| Places, landmarks, travel, vehicles | 250 |
| Sports, including cricket and football | 200 |
| People and jobs | 180 |
| Nature, weather, seasons | 180 |
| Fun and silly | 180 |
| Party | 80 |
| Films and Bollywood | 80 |
| Countries and world culture | 60 |
| Diwali 35, Holi 25, Christmas 30 | 90 |
| **Total** | **3,000** |

Festival vocabulary runs out quickly: one teaching resource's Diwali word wall has just 27 cards ([Teach Starter](https://www.teachstarter.com/us/teaching-resource/diwali-word-wall-vocabulary-us/)). Offer a "festive mix" that blends festival words with tagged everyday ones. Let the host choose Global, India or Mixed, so players unfamiliar with "diya" or "dosa" are not stuck.

For difficulty, aim for about 40% easy, 35% medium, 20% hard and 5% challenge. Concreteness ratings for tens of thousands of English words ([Brysbaert et al.](https://experts.mcmaster.ca/scholarly-works/57343)) and imageability norms ([Glasgow Norms](https://eprints.gla.ac.uk/165799)) give a first pass, but **no study found shows that they predict drawing difficulty**. Review words by hand, especially Indian terms, then re-tier from real solve rates and skips. Google's CC BY 4.0 [Quick, Draw! list](https://github.com/googlecreativelab/quickdraw-dataset) is a useful check, but its 345 categories cover only a fraction of the target and, going by a summary of the file, no India-specific items.

## Nickname sign-in keeps entry quick and safe

A new visitor needs only a nickname and a preselected avatar. The server issues a random secret kept on the phone, and a database rule enforces case-insensitive uniqueness, suggesting an alternative when a name is taken. A recovery code moves the profile to another phone, and long-unused names should eventually be released. This needs no email or password. Netlify Identity remains supported if real accounts are wanted later ([platform map](https://www.netlify.com/knowledge-base/netlify-fullstack-primitives-map/)).

For funny avatars, use [DiceBear](https://www.dicebear.com/licenses/) styles released as CC0, such as Thumbs, Critters, Bears, Cats and Open Peeps, which need no credit. Its Fun Emoji and Big Smile styles require attribution. No one inspected the visuals in this research, so choose styles by eye during design.

A clean word list does not make the game family-safe, because nicknames, group names, guesses and drawings come from players. Filter text with an English and Hindi list such as [LDNOOBW](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words), check romanised Hindi separately, default to private rooms, and give the host remove and clear-drawing controls. Keep actors, cricketers, cartoon characters and deities out of the prompts. Indian courts have granted personality-rights protection to film stars, mainly against merchandise and AI misuse ([SCC Online](https://www.scconline.com/blog/post/2025/09/12/del-hc-protects-abhishek-bachchans-personality-rights/)), and joke drawings of religious figures can offend. Bollywood rounds can use "hero", "villain" or "popcorn". Children's privacy law was not researched and needs checking before any wide launch.

## Conclusion

The project's hard part is not the game rules but keeping a live room alive on a very new server product and a small credit allowance. That changes the build order. Start with a thin slice (two phones, one room, a shared canvas, a server-held word), deploy it once, and test screen locking, network switching and reconnection before investing in themes and polish. If it fails, move only the realtime layer.

The word library is the other large job, and its difficulty labels will be guesses until people play. Ship a reviewed starter set, record anonymous solve times and skips, and grow toward 3,000 with that evidence. Decide early whether nicknames must be unique across all players: your brief implies yes, which is what justifies having a database at all.
