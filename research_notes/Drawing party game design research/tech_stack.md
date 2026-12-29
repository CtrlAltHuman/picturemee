# Technical architecture: mobile-first multiplayer draw-and-guess app on Netlify (researched 2026-12-29)

## 1. Does Netlify support WebSockets? What are the Netlify-native options?

### Takeaway
Yes, as of late 2026: **Netlify Server** (Early Access since 2026-11-10, GA stated as 2027-01-07) runs a long-lived server with WebSockets and works locally with `netlify dev`. Netlify Functions remain request/response. This changes the usual advice that a Netlify game needs a third-party realtime service.

### Cited Findings
**Netlify Server**
- Early Access announced 2026-11-10 — [Changelog](https://www.netlify.com/changelog/2026-11-10-netlify-server-early-access/). GA is January 7, 2027; APIs and behavior may change before then; available on credit-based plans and on Enterprise with credits — [Server docs](https://docs.netlify.com/build/server/)
- One server per project, single entry file (`netlify/server/index.ts` or `.mjs`); either a fetch-style handler using `upgradeWebSocket(req)` from `@netlify/server`, or a framework that calls `listen(process.env.PORT)` with `ws` or Socket.IO attached. A directly exported Express app returns 501 to upgrade requests — [Real-time docs](https://docs.netlify.com/build/server/real-time/)
- Free and Personal plans run **1 instance**; Pro and Enterprise up to 3. "A couple of hundred" open WebSockets per instance — [Limits](https://docs.netlify.com/build/server/limits/)
- Requests, including WebSocket connections, last up to 30 minutes (2 hours on Pro/Business/Enterprise), then close; clients must reconnect — [Limits](https://docs.netlify.com/build/server/limits/)
- Instances stop after 5 minutes with nothing pending (open WebSockets keep them alive) and are **replaced after 8 hours even if busy**; status and headers must be sent within 20 s including cold start — [Limits](https://docs.netlify.com/build/server/limits/)
- State is per instance and in memory; docs advise Netlify Database or Blobs for anything that must survive instance replacement. No documented rooms or cross-instance broadcast; `getWebSockets()` returns the connections the code can reach — [Real-time docs](https://docs.netlify.com/build/server/real-time/)
- On a production deploy, new instances start and old ones shut down gracefully — [Server docs](https://docs.netlify.com/build/server/). Open connections can remain up to 90 s during shutdown; docs recommend closing with code 1012 in `onShutdown` so clients reconnect at once — [Real-time docs](https://docs.netlify.com/build/server/real-time/)
- Price: 3 credits per GB-hour of reserved memory; `small` (1 GB, default, the only size on Free) = 3 credits/hour, counted from ready until stop. Accounts created before 2026-12-16 are not charged until 2027-01-07; newer accounts are charged now — [Server docs](https://docs.netlify.com/build/server/). (The 2026-11-10 changelog said "free during Early Access"; the docs page reflects the later change — [Changelog](https://www.netlify.com/changelog/2026-11-10-netlify-server-early-access/))
- Early Access usage is for evaluation and low-volume production; sustained heavy use may be limited — [Server docs](https://docs.netlify.com/build/server/)
- Local: Netlify CLI 27.17.0+, Node.js 24+, `netlify dev`; WebSocket upgrades work locally. The Netlify Vite plugin does not run the server yet. Edits outside `netlify/server/` need a restart — [Local development](https://docs.netlify.com/build/server/local-development/)

**Functions, Edge Functions, storage, Identity**
- Functions: 60 s synchronous, 30 s scheduled, 15 min background; 6 MB buffered and 20 MB streamed payloads; 1024 MB default memory — [Functions configuration](https://docs.netlify.com/build/functions/configuration/)
- Platform primitives listed: Functions, Deno-based Edge Functions, Blobs (key-value/object, zero setup), Netlify Database (managed Postgres, provisioned on deploy, a data branch per deploy preview), Identity — [Netlify platform map](https://www.netlify.com/knowledge-base/netlify-fullstack-primitives-map/)
- Identity: Netlify reversed its planned deprecation (post updated February 2026); it remains supported. For social login or SSO, Netlify points to Auth0 or Clerk — [Netlify blog](https://www.netlify.com/blog/auth0-extension-identity-changes/), [platform map](https://www.netlify.com/knowledge-base/netlify-fullstack-primitives-map/)

**Free-plan credits (applies to everything Netlify)**
- Free = 300 credits/month, resets each billing cycle, no rollover, no top-ups. When used up, **all the team's sites are paused** and show "Site not available" — [How credits work](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)
- Rates: production deploy 15; compute (Functions, Database) 10/GB-hour; Server 3/GB-hour; bandwidth 20/GB; web requests 2 per 10,000; deploy previews and branch deploys 0 — [How credits work](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)

### Inferences
- A single instance on Free is an advantage for a small game: every room lives in one process, so no cross-instance pub/sub is needed. The server can own the secret word, timer and scoring. (On Pro with 3 instances, players in one room could land on different instances; there is no documented sticky routing.)
- 300 credits ≈ 100 hours/month of `small` server uptime if nothing else is spent. Ten production deploys (150 credits) would halve that to about 50 hours. Develop locally and use deploy previews (0 credits for the deploy itself).
- Rooms must tolerate restarts (deploys, 8-hour replacement, 30-minute connection cap): client auto-reconnect plus periodic room snapshots to Blobs or Database, or accept that a restart ends the game. A deploy during play may briefly split a room between old and new instances.
- Early Access, and only about six weeks old: expect thin community knowledge and possible changes around GA.

### Gaps
- Whether WebSocket messages or bytes count toward web-request and bandwidth credits.
- Whether `netlify dev` needs a Netlify account, login or linked site (the local-development page does not say).
- Whether manual/drag-and-drop deploys can ship a Netlify Server.
- Netlify Database and Blobs free storage quotas and local-emulation details were not checked.
- No documented maximum WebSocket message size.

## 2. Realtime/data options compared, and recommended stack

### Takeaway
For a free, simple game, Netlify Server or Cloudflare Durable Objects (an authoritative server with cheap or no per-message billing) fit stroke streaming far better than hosted pub/sub. Supabase's free 100 messages/second project-wide cap is tight for even one 8-player room.

### Cited Findings
**Supabase (Free)**
- 500 MB database, 50,000 MAU, 2 active projects, 5 GB egress, 500,000 Edge Function invocations; **projects pause after 1 week of inactivity** — [Pricing](https://supabase.com/pricing)
- Realtime: 200 concurrent connections, 2 million messages/month, 256 KB broadcast payload — [Pricing](https://supabase.com/pricing)
- **100 messages/second**, 100 channel joins/s, 20 presence messages/s, 5 presence calls per client per 30 s; exceeding throughput can disconnect clients (`tenant_events`) — [Realtime limits](https://supabase.com/docs/guides/realtime/limits)
- A broadcast counts as 1 sent plus 1 per subscribed client that receives it (4 listeners = 5 messages) — [Realtime message usage](https://supabase.com/docs/guides/platform/manage-your-usage/realtime-messages)
- Private channels are authorized with RLS on `realtime.messages` (select = receive, insert = send), keyed on `realtime.topic()`; policy results are cached for the connection until a new JWT is sent — [Realtime authorization](https://supabase.com/docs/guides/realtime/authorization)
- Local stack runs in Docker through the CLI — [Getting started](https://supabase.com/docs/guides/local-development/cli/getting-started.md); anonymous sign-ins are off by default (`auth.enable_anonymous_sign_ins`) — [CLI config](https://supabase.com/docs/guides/local-development/cli/config)

**Firebase (Spark)**
- Realtime Database: 100 simultaneous connections, 1 GB stored, 10 GB/month downloaded (360 MB/day) — [Pricing](https://firebase.google.com/pricing)
- Firestore: 20K writes, 50K reads, 20K deletes per day; 1 GiB stored — [Pricing](https://firebase.google.com/pricing)
- Cloud Functions are **not available on Spark** (Blaze required) — [Pricing](https://firebase.google.com/pricing)
- RTDB rules cascade downward (a child cannot revoke a parent's grant), and rules are not filters — [Rules syntax](https://firebase.google.com/docs/database/security/core-syntax)
- `demo-` project IDs let emulators run without ever creating a Firebase project, including offline — [Emulator docs](https://firebase.google.com/docs/emulator-suite/connect_rtdb)

**Ably (Free)**
- 6 million messages/month, 500 peak connections, 500 channels; exceeding restricts the account (e.g. 1,600 messages/hour for the rest of the month) rather than cutting it off — [Free package](https://ably.com/docs/platform/pricing/free)
- Per-client token capabilities can restrict publish/subscribe per channel; tokens must be issued by a server, and wildcards/metachannels must be avoided to protect a secret channel — [Capabilities](https://ably.com/docs/auth/capabilities)

**Pusher Channels (Sandbox)**
- 200,000 messages/day, 100 concurrent connections — [Pricing](https://pusher.com/channels/pricing/)

**Cloudflare Durable Objects (Workers Free; PartyServer/PartyKit style)**
- 100,000 requests/day; 13,000 GB-s/day duration; incoming WebSocket messages billed 20:1; outgoing messages free; SQLite storage 5 GB, 5M rows read/day, 100K rows written/day; daily limits reset 00:00 UTC; hibernating objects accrue no duration — [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- `wrangler dev` runs Workers and bound resources locally by default — [Local development](https://developers.cloudflare.com/workers/local-development/); PartyServer is configured as a Durable Object binding — [PartyServer README](https://cdn.jsdelivr.net/npm/partyserver@0.5.6/README.md)

### Inferences
**Stroke-cost estimate (my arithmetic; assumptions, not measurements):** 8 players, 80 s turns, pen moving half the time (40 s), 24 turns per game, ~200 bytes per batch, guesses/chat ignored.

| Batch rate | Batches/turn | Supabase messages/turn (×8) | per game | games per 2M/month | delivered msg/s while drawing |
|---|---|---|---|---|---|
| 20/s | 800 | 6,400 | 153,600 | ~13 | 160 (over 100/s cap) |
| 10/s | 400 | 3,200 | 76,800 | ~26 | 80 (one room nearly fills the cap) |

- Ably and Pusher: if they also count each delivery (not verified here), Ably at 10/s gives ~78 games/month; Pusher ~2 games/day.
- Firebase RTDB at 20/s: 800 × 200 B × 7 receivers ≈ 1.1 MB/turn, ~27 MB/game, so ~370 games/month (~13/day) before protocol overhead. 100 connections ≈ 12 full rooms.
- Durable Objects at 20/s: 800 incoming messages = 40 billed requests/turn, ~1,000/game, so roughly 100 games/day on the request limit. Most generous for traffic. Duration limit not modelled.
- Netlify Server: no per-message charge documented; cost is uptime (~3 credits/hour whether 1 room or many, up to the connection cap).

**Secret word hidden from non-drawers**
| Option | How | Fit |
|---|---|---|
| Netlify Server / Durable Objects | Server holds the word, sends it only to the drawer's socket, checks guesses, filters correct guesses from chat | Simplest and authoritative |
| Supabase | Word in an RLS-protected table (or drawer-only private topic); guess checking in a Postgres function or Edge Function | Workable, more policy work |
| Firebase Spark | Rules can expose a `secret` path only to the drawer, but with no Cloud Functions, a client picks the word and judges guesses | Weak against cheating; a trusted judge needs Blaze or an external function |
| Ably/Pusher | Netlify Function picks the word, issues scoped tokens, checks guesses; needs a state store and timer | More moving parts |

**Recommendation**
1. **Primary: Netlify only.** Static front end (e.g. Vite) + one Netlify Server with `ws` or `upgradeWebSocket` as the authoritative game server, rooms in memory; Netlify Database (Postgres) only for persistent profiles/nicknames. One deploy, one `netlify dev`, netlify.app domain, stroke traffic not metered per message. Risks: Early Access until 2027-01-07, one instance on Free, 300-credit hard pause, restarts drop memory.
2. **Fallback for stability/scale: Netlify static + Cloudflare Durable Objects (PartyServer)**, one object per room. Mature free tier and local `wrangler dev`, but a second vendor, account and deploy.
3. **If managed auth + Postgres matter most: Supabase**, but batch at ~10/s or slower and expect roughly one or two actively drawing rooms on Free, plus weekly-inactivity pausing.
- Keep the game protocol (join, stroke, guess, reveal) behind a small transport interface so the server can move between 1 and 2.

### Gaps
- Ably and Pusher message-counting rules and local/offline development: no official emulator was looked for or confirmed. Treat both as needing an account.
- Firebase Spark inactivity pausing and Firebase emulator prerequisites (Java/Node versions) not verified.
- PartyKit's hosted service status and pricing not checked; no source explicitly says PartyServer runs locally with no Cloudflare account (inferred from `wrangler dev` being local).
- Ably message size limit and Pusher message size limit not retrieved.
- Supabase docs say "events" for the per-second limit are WebSocket messages sent to or from a client; how strictly bursts above 100/s are enforced was not verified.

## 3. Sign-in: unique nickname + avatar with minimal friction, and cross-device recovery

### Takeaway
Ask only for a nickname (avatar preselected), enforce uniqueness in the database, and keep an anonymous identity token on the device; offer optional account linking or a recovery code for other devices.

### Cited Findings
- Supabase `signInAnonymously()` creates a user with no PII, using the `authenticated` role with an `is_anonymous` claim. The account is lost on sign-out, cleared browser data, or a new device; it can be made permanent by linking email, phone or OAuth — [Anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)
- Default anonymous sign-in limit is 30 per hour per IP (adjustable); CAPTCHA/Turnstile recommended; old anonymous users are not auto-deleted — [Anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous)
- Netlify Identity remains supported for simple registration and login — [Netlify platform map](https://www.netlify.com/knowledge-base/netlify-fullstack-primitives-map/)
- Firebase Spark includes 50K MAU under Identity Platform; no separate anonymous-auth limit is listed — [Pricing](https://firebase.google.com/pricing)

### Inferences
- Netlify-only design: server creates a random user ID and a signed token (or random secret stored hashed), saved in `localStorage`. A `players` table in Netlify Database with a unique index on `lower(nickname)` makes claiming atomic; on conflict, suggest "name2". Netlify Identity is unnecessary for guests.
- Even simpler variant: nicknames unique only within a room, held in server memory; no database at all. Ask the report writer/user whether global uniqueness is a real requirement.
- Recovery: show a one-time recovery code or "continue on another device" link/QR (put the secret in the URL fragment, not the query string, and rotate it after use). Optional email/OAuth later.
- A 30/hour/IP anonymous limit could bite a party where many people share one Wi-Fi; raise it if using Supabase.
- Avatars: pick from a bundled set (emoji or SVG + colour) and store an ID, which avoids uploads and moderation.
- Normalize nicknames (trim, case-fold, Unicode NFKC, length limit, profanity filter) and release stale guest names after a period.

### Gaps
- Whether Netlify Identity supports anonymous/guest sign-in: no source found.
- Firebase anonymous-to-permanent linking docs were not fetched.

## 4. Canvas: mobile touch drawing and sync

### Takeaway
Use Pointer Events with `touch-action: none`, capture coalesced points, send normalized vector stroke batches, and keep the server's per-turn operation log as the source of truth for late joiners and undo.

### Cited Findings
- `touch-action: none` on the canvas stops the browser's default panning/zooming; handle `pointercancel` — [MDN: Using Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events/Using_Pointer_Events)
- `getCoalescedEvents()` exposes the intermediate positions merged into one pointer event, giving smoother curves; feature-detect it — [MDN](https://developer.mozilla.org/docs/Web/API/PointerEvent/getCoalescedEvents), [W3C Pointer Events](https://www.w3.org/TR/pointerevents/)

### Inferences (general engineering practice; not sourced in this research)
- Fixed logical aspect ratio (e.g. 4:3 or square for portrait phones), letterboxed; send integer coordinates on a 0–1000 or 0–4095 grid computed from `getBoundingClientRect()`; size the backing store by `devicePixelRatio`; brush width in logical units.
- `setPointerCapture`; track one active `pointerId` and ignore other fingers/palm; also disable text selection, long-press callout and overscroll around the canvas.
- Draw locally at once; flush point batches every 50–100 ms (`{strokeId, seq, color, size, points[]}`), and on pointerup.
- Server accepts draw ops only from the current drawer, rate-limits and size-caps them, appends to an op log, and clears it each turn. Late joiner/reconnect gets the whole log (compressed or simplified if large), then live ops with sequence numbers.
- Undo = drop the last strokeId (or fill op) and replay; cache periodic bitmap checkpoints if replay is slow. Clear is its own op.
- Fill = an op `{fill, x, y, color}`; run flood fill on a fixed-size offscreen canvas identical on all clients with a colour tolerance, because anti-aliasing differs between browsers and can cause leaks or divergent results. Test on iOS Safari and Android Chrome.
- Send vector ops, not canvas images.

### Gaps
- No authoritative source was retrieved for coordinate normalization, batching intervals, replay, undo or fill; verify by prototyping on real phones.
- iOS Safari support level for `getCoalescedEvents()` was not checked (keep the fallback).

## 5. Netlify deploy options and environment variables

### Takeaway
Use the CLI (or Git) for anything with server code; drag-and-drop is mainly for publishing a built front end. Manage secrets as Netlify environment variables, and budget 15 credits per production deploy.

### Cited Findings
- Drag and drop at app.netlify.com/drop: logged in, Netlify can detect the framework and build; logged out, files are published as-is. Update by dropping the new build on the site's Deploys page — [Create deploys](https://docs.netlify.com/deploy/create-deploys/)
- `netlify deploy --prod` is a manual production deploy; manual deploys do not run the build command. `netlify deploy --allow-anonymous` creates a temporary project that must be claimed within one hour — [Create deploys](https://docs.netlify.com/deploy/create-deploys/)
- Git-connected continuous deployment gives production, deploy previews and branch deploys — [Create deploys](https://docs.netlify.com/deploy/create-deploys/)
- Environment variables can be set in UI, CLI (`env:set`, `env:import` from `.env`) or API; changes need a new build and deploy. Variables declared in `netlify.toml` are not available to the deploy environment (functions/runtime) — [Environment variables](https://docs.netlify.com/build/environment-variables/get-started/)
- Production deploys cost 15 credits; previews and branch deploys 0 — [How credits work](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)

### Inferences
- Workflow: `netlify dev` locally → `netlify deploy` (draft URL) → `netlify deploy --prod` only when ready. 20 production deploys would use the entire free month.
- Build before a manual deploy (`npm run build`), or configure the CLI to build.
- Never put secrets in client-prefixed variables (e.g. `VITE_*`); they are compiled into the public bundle.

### Gaps
- Whether drag-and-drop or anonymous deploys include Functions or Netlify Server: the deploy docs do not say. Verify before relying on either.
