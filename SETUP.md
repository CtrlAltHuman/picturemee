# Claude, GitHub and Netlify setup

How PictureMee is built, shared and published, as set up on 29 December 2026.

    Claude Code (on the Mac)  ──push──▶  GitHub  ──build──▶  Netlify
     edits, tests, commits               CtrlAltHuman/picturemee    picturemee.netlify.app

| Part | Job | Where |
|---|---|---|
| Claude Code | Writes and tests the code, commits and pushes when asked | The project folder on the Mac |
| GitHub | Holds the public code (MIT licence) and runs the tests | https://github.com/CtrlAltHuman/picturemee |
| Netlify | Runs the tests, then publishes the site and game server | Project `picturemee`, team CtrlAltHuman |

## Making a change

1. Ask Claude for the change.
2. Try it locally: `npm start`, then open http://localhost:8888.
3. Run `npm test`.
4. Ask Claude to commit and push to `main`.
5. Netlify builds and publishes. Check the **Deploys** page of the project, then open the live site.

Every push to `main` is a live deploy. It uses Netlify credits and restarts the game server, so
group small changes and do not push during a game. For a change that only touches documents, add
`[skip netlify]` to the commit message and Netlify will not deploy it.

## How the pieces are connected

**Claude to GitHub.** Claude uses the GitHub command line (`gh`) already signed in on the Mac as
CtrlAltHuman. Commits in this repository use the GitHub no-reply address.

**GitHub to Netlify.** The Netlify project is linked to the repository through Netlify's GitHub app.
Branch `main`, build command `npm test`, publish folder `public`, Node 24 (all from `netlify.toml`).
Netlify finds the game server in `netlify/server/` by itself. No Netlify token is stored in GitHub.

**Claude to Netlify.** The Netlify command line is signed in on the Mac and the folder is linked to the
project. It is used to check deploys and logs:

    npx netlify-cli@latest status
    npx netlify-cli@latest logs --url https://picturemee.netlify.app --source server

**GitHub Actions.** `.github/workflows/test.yml` runs the tests on pushes, pull requests and on demand.
It does not deploy, and Netlify does not wait for it.

## Setting it up again from scratch

1. Create a GitHub repository and push the project.
2. In Netlify, create a project and allow visitors (the new project asked for a team login at first).
3. In the project, open **Project configuration → Build & deploy → Continuous deployment → Link repository**.
4. Choose GitHub and the repository, branch `main`, then deploy.
5. Open the site and create a game, to confirm the game server is running.

## Problems seen

| Symptom | Cause and fix |
|---|---|
| Site stays on "Reconnecting..." | The first command-line draft was uploaded without the game server. A deploy from a clean copy included it; the reason was not found. |
| Visitors get "401 Unauthorized" | The project was private. Press **Make public** in the Netlify bar on the site. |
| GitHub deploy failed with "Unauthorized" | The first saved Netlify token was rejected. Token deploys have since been removed. |
| Deploy check failed though the site was live | The check did not read all of the command's output. Removed with the token deploy. |

## Still open

- Play a full round on real phones with several people.
- Netlify's game server is in early access, so behaviour may change.
- GitHub warns that the test actions target Node 20. It does not affect results.
- Test nicknames (starting "Test") and one "Draft test" game remain in the live storage.
- "Star Wars" is a Disney trademark; reconsider that theme now that the game and code are public.
