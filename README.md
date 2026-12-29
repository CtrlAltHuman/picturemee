# PictureMee

A private, host-run team draw-and-guess game for phones. Created by CtrlAltHuman.

- [REQUIREMENTS.md](REQUIREMENTS.md): what the game does
- [DESIGN.md](DESIGN.md): look, screens and how it works

## Play

1. Sign in, then **Host a new game**.
2. Choose the game setup, then **Next: players and groups**.
3. **Share invite link**, sort players into groups (or **Randomise**), then **Start game**.
4. During the game, **Host controls** can hold, restart, change settings or add late joiners.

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

## Deploying to Netlify

The site is `picturemee` in the CtrlAltHuman team. Needs Node 24 and Netlify CLI 27.17.0 or later.

    npx netlify-cli@latest deploy

This makes a draft, which only signed-in team members can open. The live site is public. Check that the output says
"Deploying ... files and a server". The first draft (29 December 2026) left the server out and
showed "Reconnecting..."; a second deploy from a clean copy of the project included it.

Netlify Server is in early access and uses credits while it runs. `--prod` publishes to the live address.

## Pipeline

Every push to `main` runs the tests on GitHub and, if they pass, deploys to
https://picturemee.netlify.app (`.github/workflows/deploy.yml`). Pull requests only run the tests.

The deploy step needs a repository secret called `NETLIFY_AUTH_TOKEN`. Create a token in Netlify under
User settings, Applications, Personal access tokens, then add it in GitHub under the repository's
Settings, Secrets and variables, Actions. Each live deploy uses Netlify credits.

## Licence

The code and word lists are under the [MIT licence](LICENSE). The PictureMee name and the CtrlAltHuman logo are not covered and stay reserved.
