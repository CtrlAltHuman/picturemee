# PictureMee: design notes

Companion to [REQUIREMENTS.md](REQUIREMENTS.md). Screen mock-ups: [PictureMee wireframes and visuals](https://claude.ai/artifact/52JPPTcFJeqmPdSQWMjAZq) (private).

The running app is the source of truth for colours and layout: `public/style.css`, `public/app.js` and `public/art.js`.

## Look
Calm Nordic pales on a dusty purple, phone-first, with large touch targets.

| Use | Colour |
|---|---|
| Background | `#9C92BA` |
| Main text | `#27233A` |
| Small text | `#2E2946` |
| Brand name, links, the word | `#322A56` |
| Dark buttons | `#524C70` with white text |
| Primary buttons (butter) | `#F2DFA7` |
| Team Chilli (dusty rose) | `#E8B4B8` |
| Team Mint (sage) | `#B8D8C8` |
| Team Mango (butter) | `#F2DFA7` |
| Team Sky (frost) | `#B5D3E7` |
| Cards | white |

Drawing inks stay strong (black, red, blue, green, orange, brown, yellow) so pictures are easy to read.

- **Type:** Fredoka for headings and buttons, Nunito for text. Both load from Google Fonts, with the system font as fallback.
- **Logo:** a butter speech bubble with a smile, pencil and dark outline, beside "Picture" in ink and "Mee" in plum.
- **Face picker:** no tiles or borders, only a soft shadow. The chosen face and colour lift, grow and cast a deeper shadow.
- **Feedback:** short sounds (can be muted) and confetti for the winner; confetti is off when the device asks for reduced motion.

## Screens

| Flow | Screens |
|---|---|
| Host | Home → Game setup (step 1) → Players and groups (step 2) |
| Player | Invite link and sign-in → Pick a group → My games |
| Turn | Your turn (word, swap, start) → Drawer / Guesser → Result and board → Winner |
| Other | Paper mode; Host controls and late joiners |

Addresses: `#/` (home), `#/join/<code>`, `#/game/<id>`.

## How it works

    phone (public/) ── WebSocket /ws ── netlify/server ── src/hub.mjs ── src/game.mjs (rules)
                                                              └────────── src/store.mjs (saving)

- The server decides everything: turn order, the word, the clock and scores. Phones only show what they are sent.
- `view()` in `src/game.mjs` builds what one player may see; the word is added only for a drawer, or once the turn is over.
- Game phases: `lobby`, `ready`, `drawing`, `judge` (paper mode), `result`, `over`. A hold is a flag on top of the phase.
- Drawing strokes are sent in small batches and replayed to viewers; they are not saved.
- Sign-in uses a random token kept on the phone; the server stores only its hash.
- Saving uses Netlify Blobs when deployed and JSON files in `.data/` locally. Both have been checked: Blobs on a draft deploy, files locally.

## Background research
[reports/Drawing party game design research.md](reports/Drawing%20party%20game%20design%20research.md) records the early research. It predates later choices, such as the themes and colours.
