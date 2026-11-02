# OmniDeck Arena

### Multiplayer Card & Minigame Platform

[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue.svg)]()
[![React](https://img.shields.io/badge/React-18.2-cyan.svg)]()
[![Socket.io](https://img.shields.io/badge/Socket.io-4.7-black.svg)]()
[![Docker](https://img.shields.io/badge/Docker-Ready-blue.svg)]()

OmniDeck Arena is a full-stack, server-authoritative web game platform. It ships with two
multiplayer card rooms (UNO and Mèo Nổ / Exploding Kittens) plus a solo casino minigame
(Kéo Búa Bao / Rock Paper Scissors), wrapped in a shared account, wallet, inventory,
work-to-earn and leaderboard layer.

> **Scope note:** the project was intentionally trimmed down to three games. All other
> minigames and case/battle/upgrade systems have been removed from the codebase.

---

## 1. Games

### UNO — 2 to 8 players
- **Classic** — standard 108-card deck.
- **Show 'Em No Mercy** — Wild Draw 6/10, Skip Everyone, Discard All, Wild Color Roulette,
  plus instant elimination at 25+ cards in hand.
- **Flex** — dual-face cards with switchable regular / powered effects.
- **Host rules** — free stacking, jump-in, 7-0 hand swap / rotate, and UNO-call penalty.

### Mèo Nổ (Exploding Kittens) — 2 to 5 players
- Full deck engine: Exploding Kittens, Defuse, Attack, Skip, Favor, Shuffle, See the Future,
  Nope and all Cat combo cards.
- 3-second **Nope** reaction chain (odd Nope cancels, even Nope restores).
- 10-second **Defuse** window with secret re-insert position (top / bottom / random).
- Optional expansions: Imploding Kittens, Streaking Kittens, Barking Kittens, Timebomb mode.

### Kéo Búa Bao (Rock Paper Scissors) — solo vs house
- Win pays **1.95×**, tie refunds the stake, loss forfeits it.
- Bet range **10 – 5.000 🪙**.
- Provably fair: SHA-256 commit/reveal with server seed, client seed and nonce.

---

## 2. Supporting Systems

| System | What it does |
| --- | --- |
| **Auth** | Register / login / logout / session restore. New accounts start with 500 🪙. |
| **Wallet** | Balance sync, P2P transfers, transaction history, giftcode redemption. |
| **Inventory** | Item rarity tiers (white → gold). Drops on multiplayer / RPS wins; sell one or sell all. |
| **Work Center** | Bilingual typing challenge; 1.000 🪙 per correct word, no cooldown. |
| **Leaderboard** | Total wins plus per-game win columns (UNO / Mèo Nổ), richest players. |
| **Rooms** | 6-character room codes, ready-up, host controls, chat log, AI bots. |

---

## 3. Architecture

### Server-authoritative & anti-cheat
- The server owns the authoritative state; clients only render masked views.
- Deck shuffling uses `crypto.randomInt` (cryptographically secure Fisher-Yates).
- Opponent hands are reduced to metadata (`cardCount`, `hasCalledUno`, `connected`, `rank`).
- Private effects (See the Future, Defuse placement) are sent only to the target socket.
- Casino results are committed with `seedHash` before the round and revealed afterwards.

### AI bots (`BotController.ts`)
- Host can add or remove bots to fill a room.
- Human-like delay (1–1.8 s) with per-game heuristics for UNO and Exploding Kittens.

### Realtime layer
- Socket.io handles rooms, actions, chat, wallet updates and casino bets.
- Express serves the REST API and the built SPA from a single container.

---

## 4. Project Structure

```text
server/
  src/
    engines/
      BaseGame.ts                  # Abstract engine + CSPRNG shuffle
      uno/                         # UNO engine, deck, types, tests
      exploding-kittens/           # Mèo Nổ engine, types, tests
      casino/                      # RPS engine + provably fair helpers
      inventory/                   # Weighted cosmetic item drops
      work/                        # Work-to-earn manager
      ai/                          # Bot controller + strategies
    rooms/RoomManager.ts           # Room lifecycle, bets, chat
    sockets/gameHandlers.ts        # Socket.io event handlers
    auth/                          # Users, sessions, giftcodes
    storage/redisRest.ts           # Optional Upstash Redis persistence
    server.ts                      # Express + Socket.io + static host
client/
  src/
    components/
      dashboard/                   # Navigation panel cards
      lobby/                       # Room creation & game settings
      table/                       # Shared table shell (UNO / Mèo Nổ)
      uno/  exploding-kittens/     # Game-specific table & card views
      casino/                      # RPS view + shared bet UI
      inventory/  wallet/  work/   # Supporting feature UIs
      layout/                      # App shell & navigation
    pages/                         # Route entry points
    hooks/                         # Socket / auth providers
    i18n/                          # VI + EN dictionary
    App.tsx  main.tsx
Dockerfile
docker-compose.yml
```

---

## 5. Quickstart

### Prerequisites
- Node.js LTS (v20+)
- npm (v10+)

```bash
# Install workspace dependencies
npm install

# Build client + server
npm run build

# Start production server (API + WebSockets + SPA on port 3000)
npm start
```

Open `http://localhost:3000`.

### Development

```bash
# Terminal 1 — API with live reload
npm run dev:server

# Terminal 2 — Vite dev server with HMR
npm run dev:client
```

Client dev server: `http://localhost:5173` (proxied to the API on port 3000).

### Tests

```bash
npm run test:server
```

Runs the UNO and Exploding Kittens engine test suites.

---

## 6. Docker

```bash
docker-compose up -d --build   # start
docker-compose logs -f         # logs
docker-compose down            # stop
```

The app is served at `http://localhost:3000`.

---

## 7. Deploy on Render.com

### Option A — Blueprint (recommended)

1. Push the repo to GitHub.
2. Render Dashboard → **New → Blueprint** → select the repository.
3. Render reads `render.yaml` and creates the web service automatically.

### Option B — Manual Web Service

| Setting | Value |
| --- | --- |
| Runtime | Node |
| Build Command | `npm install --include=dev --no-audit --no-fund && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Node version | `20.20.2` (env var `NODE_VERSION`, or the repo `.nvmrc`) |

The `--include=dev` flag is required: Render sets `NODE_ENV=production` during the build,
so a plain `npm install` would skip `typescript` and `vite`, and `npm run build` would fail
with exit code 1.

### Persistence on Render

The free plan has an **ephemeral filesystem**: `data/*.json` is wiped on every deploy or
restart, which resets accounts, balances and inventory. Set these environment variables
(Render → service → Environment) to use Upstash Redis instead:

```
UPSTASH_REDIS_REST_URL=...
UPSTASH_REDIS_REST_TOKEN=...
```

Without them the server still runs, but data resets after each deploy. Free web services
also spin down after ~15 minutes of inactivity, so the first request afterwards is slow.

### Optional persistence
Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to persist users, sessions,
giftcodes and transactions in Upstash Redis. Without them the server falls back to local
JSON files.
