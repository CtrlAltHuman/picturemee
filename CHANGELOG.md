# Change history

Everything below happened on 29 December 2026.

## Publishing
- Netlify now builds and deploys from the GitHub repository. The GitHub token deploy was removed, along with its secret.
- Code published to GitHub with an MIT licence and a test workflow. A first version deployed with a Netlify token from GitHub Actions.
- Live site deployed to picturemee.netlify.app and made public.
- Draft deploy checked: sign-in, saving and live drawing.

## Changes from local play-testing
- Invite link: one tap copies it and opens the phone's share sheet.
- Word lists cleaned to drawable words; themes made more global (Holi removed, Bollywood replaced by Hollywood, Star Wars, Space and others added). 3,164 words.
- Turn time is a slider from 1 to 5 minutes, default 2.
- Host controls during a game: hold, resume, restart, reset and change settings.
- Late joiners can be added after the game starts.
- Game setup now comes before groups.
- One-time **Swap word** for the player on turn.
- 24 avatar faces; a banner shows everyone whose turn it is.
- Calmer Nordic colours, background `#9C92BA`, visible logo, faces with shadow only.
- Design screens updated to match.

## First version
- Requirements, research and wireframes.
- Private hosted games with invite links, groups and randomise.
- System-assigned turns, with the word shown only to the player on turn.
- Drawing on the phone with a view-only canvas for others, or on paper.
- Board race and points race scoring.
- Sign-in with nickname and avatar, "Created by CtrlAltHuman" footer.
- Automated tests for rules and a multi-player game.
