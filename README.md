# PictureMee

**Draw it. Guess it. Shout about it.** A team draw-and-guess party game for phones.

**Play now: https://picturemee.netlify.app** (free, no app to install, no email or password)

Created by **[CtrlAltHuman](https://github.com/CtrlAltHuman)**

<img src="assets/ctrlalthuman-logo.png" alt="CtrlAltHuman logo" width="120">

## About the game

One player gets a secret word and draws it. Their group races to guess it before the time runs out.
Play in one room or from different places, at birthdays, family evenings, Diwali and Christmas parties
or a team social.

- **Private games:** only people with your invite link can join.
- **2 to 4 groups**, chosen by the players, the host or a random split. Each group needs at least 2 players.
- **Fair turns:** the game picks who draws, and everyone draws once before anyone draws again.
- **Secret word:** only the player drawing can see it.
- **Draw on the phone or on paper.**
- **3,164 words** in 17 themes: Christmas, Halloween, Diwali, Hollywood, Star Wars, Space, Music,
  Sports, Football, Cricket, Seasons, Countries, Food, Animals, Fun, Party and Everyday.

## Get started

1. Open [picturemee.netlify.app](https://picturemee.netlify.app).
2. Pick a face and colour (or **Surprise me**), type a nickname and tap **Let's play**.

Your phone remembers you. To move to another phone, use your recovery code with **I have a recovery code**.

## Host a game

1. Tap **Host a new game** and give it a name.
2. Set up the game, then tap **Next: players and groups**.

   | Setting | Choices |
   |---|---|
   | Scoring | Board race or Points race (first to 50, 100 or 150) |
   | Drawing | On phone or On paper |
   | Time per turn | 1 to 5 minutes (2 to start with) |
   | Difficulty | Easy, Mixed or Hard |
   | Themes | Any mix |

3. Tap **Share invite link** and send it to your friends.
4. Let players pick a group, or tap **Randomise**. Add anyone without a phone by name; they share yours.
5. Tap **Start game**.

## Join a game

Open the invite link, choose your face and nickname, and pick a group.

## Play a turn

1. A banner shows everyone whose turn it is.
2. The player on turn **presses and holds** to see the word. Not keen? **Swap word**, once per turn.
3. They tap **Start the timer** and draw. No letters, numbers, talking or gestures.
4. Their group types guesses and taps **Guess**. "So close!" means you are nearly there.
   On paper, the player on turn taps **Got it!** or **Missed**.
5. The word is revealed and the next turn begins.

**All Play:** every group draws the same word at once and all groups guess. First to get it wins the turn.

## How to win

- **Board race:** guess the word, then roll the die and move along a colour-coded track. Your group
  keeps the turn while it keeps guessing right. Reach the finish, then win an All Play.
- **Points race:** a right guess scores 10 points, plus up to 10 for speed. Every fifth turn is All Play.
  First group to the target wins.

## Host controls

During a game the host can put it on hold, skip a turn, change settings, restart from zero, go back to
the lobby to change groups, and add players who arrive late.

## More about the project

- [REQUIREMENTS.md](REQUIREMENTS.md): what the game does
- [DESIGN.md](DESIGN.md): look, screens and how it works
- [SETUP.md](SETUP.md): the Claude, GitHub and Netlify setup
- [CHANGELOG.md](CHANGELOG.md): what has changed

## Run on your computer

    npm install
    npm start

Open http://localhost:8888. Phones on the same Wi-Fi can use `http://<this computer's IP>:8888`.
Data is saved in `.data/`; delete that folder to start fresh.

## Test

    npm test

## Layout

| Path | What it holds |
|---|---|
| `public/` | The phone app (plain HTML, CSS and JavaScript, no build step) |
| `netlify/server/index.mjs` | The one server: WebSockets, plus static files on localhost |
| `src/game.mjs` | Game rules, turn order and who may see the word |
| `src/hub.mjs` | Sign-in, membership checks, live drawing, timers |
| `src/store.mjs` | Saving: Netlify Blobs when deployed, files locally |
| `data/*.txt` | Word lists; run `npm run words` after editing |

## Deploying

Push to `main`. Netlify runs `npm test` and, if the tests pass, publishes https://picturemee.netlify.app.
Each live deploy uses Netlify credits and restarts the game server. See [SETUP.md](SETUP.md).

## Creator

PictureMee is created by **CtrlAltHuman**.

## Licence

The code and word lists are under the [MIT licence](LICENSE). The PictureMee name and the CtrlAltHuman logo are not covered and stay reserved.
