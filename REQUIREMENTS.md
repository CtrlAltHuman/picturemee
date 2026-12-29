# PictureMee: requirements (v3, as built on 29 December 2026)

A team draw-and-guess party game for phones, hosted at picturemee.netlify.app. Players may be in one room or remote. All art and words are original. The name PictureMee has not been checked for trademark conflicts.

Look, screens and architecture are in [DESIGN.md](DESIGN.md).

## 1. Sign-in and profile
- A new visitor picks a face and a nickname before anything else.
- Faces: 24 original characters in 8 background colours, plus "Surprise me".
- Nicknames are 2 to 16 letters or numbers and unique (not case-sensitive); taken names get a suggestion.
- The device remembers the player. A recovery code moves the profile to another phone.
- No email or password.
- The sign-in page has the large PictureMee logo and a "Created by CtrlAltHuman" footer. Every other screen shows a small logo and name on top.

## 2. Games and hosts
- Anyone signed in can host a game and name it. Each game is private and separate.
- A player's home screen lists only the games they host or have joined. There is no public list or search.
- The invite link is long and unguessable. Opening it is the only way to join a game.
- **Sharing:** one tap copies the link and, where the browser supports it (https or localhost), opens the phone's share sheet.
- The host can make a new link (the old one stops working) and delete the game.
- The server checks membership on every request, so a game's data is never sent to outsiders.
- Limits: 40 players per game; someone with 30 games on their list cannot host another.

## 3. Setting up a game
1. **Game setup comes first** (themes, scoring, draw mode, time, difficulty). Until the host presses "Next", players who open the link see a waiting message and cannot pick a group.
2. **Players and groups:** 2 to 4 groups, which the host can name. Players pick a group, or the host moves them or uses "Randomise" to split everyone evenly.
3. **Start:** every player must be in a group, with at least 2 players in each. The host can go back and change the setup before starting.

| Setting | Choices | Default |
|---|---|---|
| Themes | any of 17 | all |
| Scoring | Board race, Points race | Board race |
| Points to win (points race) | 50, 100, 150 | 100 |
| Drawing | On phone, On paper | On phone |
| Time per turn | slider, 1 to 5 minutes in 30-second steps | 2 minutes |
| Difficulty | Easy, Mixed, Hard | Mixed |

## 4. Host controls during a game
- **Hold and resume.** The clock stops and keeps the time left; nobody can draw, guess or move on.
- **Skip** the player on turn; they get their turn later in the round.
- **Restart from zero** (same groups, scores cleared) or **reset to the lobby** (to change groups).
- **Change settings** mid-game. They apply from the next turn to start. Scoring mode can only be changed from the lobby.
- **Add late joiners:** share the link, add a player without a phone straight into a group, or move and remove players. Late joiners get a turn in the current round. Someone joining by link can also pick their own group.
- A removed player loses access to that game.
- "Offline" players share the host's phone.

## 5. Turns
- **The system picks the drawer.** In each round every player draws exactly once before anyone draws again; groups alternate where they can.
- A disconnected player is passed over until they return.
- **Everyone sees whose turn it is:** a banner in the group's colour with the player's face, nickname and group.
- The player on turn presses and holds to see the word, then starts the clock.
- **Swap word:** once per turn, before the clock starts. The new word is from the same category. On All Play only the turn group's drawer can swap.
- Categories: Person/Place/Animal, Object, Action, Difficult, and All Play (one drawer per group, same word, all draw at once; it does not use up their turn).
- Drawer rules: no letters, numbers, talking or gestures (not enforced by the app).

## 6. Scoring
- **Board race:** a 35-square colour-coded track. The first turn is All Play. A correct guess earns a die roll and keeps the turn with that group; a miss passes it on. A missed All Play square becomes a Difficult turn next time. To win, a group must reach the finish and then win an All Play.
- **Points race:** a correct guess scores 10 points plus up to 10 for speed. Every fifth turn is All Play. First group to the target wins.

## 7. Drawing and guessing
- **On phone:** the drawer gets a canvas (7 ink colours, two pen sizes, eraser, undo, clear). Everyone else watches live, view only.
- **On paper:** the phone shows the word and runs the timer; the player on turn marks "Got it" or "Missed".
- Only the drawer's group can type guesses (every group on All Play).
- Guesses are checked on the server, ignoring case, spaces and small plurals. Near misses get "So close!".
- **Only the player on turn sees the word.** It is sent to no other device, the host's included, until the turn ends.

## 8. Words
- 3,164 unique single words, each with a category, themes and difficulty.
- Words should be things that can be sketched; abstract and obscure words were removed. This was judged by hand and not every word has been play-tested.
- Themes: Christmas, Halloween, Diwali, Hollywood, Star Wars, Space, Music, Sports, Football, Cricket, Seasons, Countries, Food, Animals, Fun, Party, Everyday.
- Theme pools are small (about 30 to 300 words); Everyday holds most of the library.
- Family-safe. Words do not repeat within a game.
- Star Wars is a Disney trademark. Reconsider that theme before making the game public.

## 9. Technical
- Netlify hosting with one WebSocket server that holds live games, words, timers and scores.
- Profiles, games and groups are saved so they survive a restart. Drawings are kept in memory only.
- Netlify's WebSocket server is in early access. If it fails testing, the fallback is a second free service for the realtime part.
- Automated tests cover rules, turn order, secrecy and a multi-player game over WebSockets.

## Status
| Item | State |
|---|---|
| Runs on localhost | Done |
| Automated tests | 18 passing |
| Play test on real phones, several players | Not confirmed |
| Publishing | Netlify builds from GitHub, see [SETUP.md](SETUP.md) |
| Netlify draft deploy | Done: sign-in, saving and live drawing checked from one computer |
| Netlify live (production) deploy | Done, at picturemee.netlify.app; public; sign-in, invite, live drawing and sign-back-in checked from one computer |

## Not in version 1
Public matchmaking, text or voice chat, custom word packs, app-store apps, an on/off switch to block late joiners.
