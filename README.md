# bullet.in

A self-hosted personal kanban board. It's being built in phases: today it's a private board for your own tasks plus the GitHub issues assigned to you. Next comes Brain dump, which turns everything on your mind into proposed cards, then AI-suggested action items from your email, Slack and GitHub mentions.

**Status:** Phase 2. Sign-in, a four-column board (To do, In progress, Blocked, Done) with drag-and-drop, full create, edit and delete for your own cards, and GitHub issues imported onto the board.

## GitHub issues

Click **Connect GitHub** and paste a personal access token. bullet.in imports the open issues assigned to you, from every repository the token can see, and syncs them every 10 minutes (or when you click **Sync GitHub**):

- New issues land at the bottom of To do. You move and annotate them like any card; GitHub keeps the title, description and labels.
- A closed issue moves to Done, and back to To do if it's reopened.
- An issue that's no longer assigned to you leaves the board. So does one you remove yourself, for good.
- Pull requests aren't imported.

Use a [classic token](https://github.com/settings/tokens/new?scopes=repo&description=bullet.in) with the `repo` scope to include private repositories, or no scopes for public ones only. A fine-grained token works too, but only covers one account or organization. The token is stored encrypted with a key derived from `SESSION_SECRET`, so changing that secret means pasting the token again.

## AI settings

Optional, and nothing uses it yet: Brain dump, the first feature that will, is still being built. Click **AI settings** and paste an Anthropic API key, created in the [Claude Console](https://platform.claude.com/keys/api-keys) for a single workspace. The key is checked before it's saved, and **Test key** checks it again later.

- **Model:** Claude Haiku 5.5 (the default), Sonnet 5.6 (about 20 times the cost) or Opus 5.6 (about 40 times).
- **Cost:** Claude's work is billed to the key's account, never to a Claude plan. It stops for the day at $1, or at the `AI_DAILY_LIMIT_USD` you set in `.env`. The limit starts again at midnight UTC.
- **Privacy:** the same screen lists what Brain dump will send to Anthropic, and asks you to agree first. Brain dump is off where anyone can sign up (`ALLOW_REGISTRATION=true`).
- **Storage:** the key is encrypted like the GitHub token, so changing `SESSION_SECRET` means pasting it again.

## Quick start

Requires Node.js 22 or newer.

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

- `SESSION_SECRET`: generate one with `openssl rand -hex 32`, and keep it. It also encrypts saved GitHub tokens and Anthropic API keys, so changing it means pasting those again.
- `MONGODB_URI`: your MongoDB (Atlas or local). No MongoDB? Run `npm run db:dev` in a second terminal and use `mongodb://127.0.0.1:27017`. It keeps data in `.data/mongo` and downloads MongoDB (about 100 MB) the first time.

Then:

```bash
npm run dev
```

Open http://localhost:5180. The first visit asks you to create the owner account. After that, registration is closed unless you set `ALLOW_REGISTRATION=true`.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | API (port 3000) and web app (port 5180) with live reload |
| `npm run db:dev` | Local MongoDB for development |
| `npm test` | API tests against an in-memory MongoDB |
| `npm run typecheck` | Type-check the server and the web app |
| `npm run build` | Build both for production |
| `npm start` | Run the production build: one server on `PORT` serves the app and the API |

To run in production: `npm run build`, then `NODE_ENV=production npm start`. Plain HTTP works on your own network. For HTTPS, which the planned installable app will need, put a TLS reverse proxy (such as Caddy) or Tailscale Serve in front of it, and set `TRUST_PROXY=true`.

## Layout

```
src/           Express API (TypeScript)
  routes/      auth, cards, settings, AI key, github
  models/      User, Card, AiUsage
  auth/        password hashing (scrypt), sessions (stored in MongoDB), secret encryption
  github/      GitHub API client, issue sync, scheduled syncs
  ai/          Claude API client, saved keys, prices, daily spending limit
web/           React app (Vite)
  src/components/  Board, columns, cards, card dialog, GitHub panel, sign-in
  src/brain-dump/  AI settings and the consent text
test/          API tests
scripts/       Development helpers
```

## Roadmap

1. ~~Foundation: sign-in, data model, kanban board~~
2. ~~GitHub: issues assigned to you appear on the board automatically~~
3. Brain dump: write or dictate everything on your mind, in any order and any state. Claude (Haiku by default; configurable) proposes new cards, changes to existing ones and things to keep off the board; you tick what you want, and one Undo reverses it. This builds the AI sidebar's foundations: your Anthropic key, the review panel, accept and undo, and a daily spend cap. Design and research: [docs/brain-dump](docs/brain-dump/README.md)
4. AI sidebar sources: action items from Outlook (personal accounts first) and GitHub mentions, reviewed in the same panel
5. Slack DMs and mentions as an AI source; work Microsoft 365 mailboxes
6. Self-host packaging (Docker Compose) and a setup guide

## License

ISC. See [LICENSE](LICENSE).
