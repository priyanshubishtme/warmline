# Warmline

**A campus exchange for winter essentials.** Students offer spare blankets, jackets and heaters or ask for what they need. Warmline ranks nearby offers, explains each match and opens a handover chat when someone claims an item.

[Run locally](#run-locally) · [Architecture and API](docs/ARCHITECTURE.md) · [Deploy on AWS](docs/DEPLOY-AWS.md) · [Demo](DEMO.md) · [Credits](CREDITS.md)

![Illustrated Warmline campus board](docs/board-light.jpg)

## Why Warmline exists

A message asking for a blanket can disappear in a busy hostel chat. By the time someone replies, the item may already be gone. Warmline tracks availability, limits each offer to one claim and lets students search by campus zone without posting a room number.

### A pickup at the library

1. **Asha offers a blanket.** She chooses **New post → I can give → Blanket**, selects Central Library and writes “Washed blue blanket for pickup after six.” She enters a handle in the private contact field.
2. **Dev asks for a blanket.** He posts a request from the same zone. **Find a match** shows Asha’s offer with reasons for its score. A related item such as a hot water bag can also appear.
3. **Dev claims the offer.** It leaves the board. Asha and Dev can exchange pickup details and reopen **Yours → Handover chat** in their original browsers.
4. **Dev marks the request as found.** Requests expire after 48 hours and offers after 72 hours if left open.

![Ranked blanket offers](docs/matches.jpg)

## Run locally

Use Node.js 24 and npm. The local API starts with fictional campus posts. Local use requires no AWS credentials or weather API key.

Run these commands from the project root.

```sh
npm ci --prefix api
npm ci --prefix web
npm run dev --prefix api
```

Start the UI in a second terminal.

```sh
npm run dev --prefix web
```

Open [localhost:5173](http://localhost:5173). Vite proxies `/api` to port 4000. The API stores local state in `api/data/db.json`. To reset a disposable demo, stop the API, run `npm run seed --prefix api` and restart it. This overwrites local posts and messages. Use a fresh browser profile to avoid old ownership entries.

## System architecture

```mermaid
flowchart LR
  Browser[Student browser] -->|HTTPS| CF[CloudFront]
  CF -->|Signed reads| S3[Private S3 bucket]
  Browser -->|JSON| Gateway[API Gateway HTTP API]
  Gateway --> Lambda[9 Lambda handlers]
  Lambda --> DB[(DynamoDB and gsi1)]
  Lambda -->|Campus forecast| Weather[Open-Meteo]
```

React uses hash links to open shared requests from a static host. The API handles ten routes. The local server and Lambda functions share validation and ranking code. [Explore the data model, scoring example, API contract and failure cases](docs/ARCHITECTURE.md).

## Try the API

With the local server running, try these examples in Bash or Git Bash. The first lists offers near the library. The second previews matches without creating a request.

```sh
curl 'http://localhost:4000/api/posts?kind=offer&zone=library&radiusKm=2&sort=closest'
curl 'http://localhost:4000/api/match' -H 'Content-Type: application/json' -d '{"item":"blanket","zone":"library"}'
```

Create an offer and keep the returned `ownerToken` private.

```sh
curl 'http://localhost:4000/api/posts' -H 'Content-Type: application/json' -d '{"kind":"offer","item":"blanket","zoneId":"library","description":"Washed single blanket for pickup after six.","displayName":"Asha","contact":"@asha.demo"}'
```

## Verify changes

| Command | What it checks |
| --- | --- |
| `npm test --prefix api` | Domain rules, weather fallback, chat permissions and Lambda events against Dynalite |
| `npm run build --prefix web` | Production assets and documentation |
| `npm run smoke --prefix web` | Five screen widths and a complete pickup between two browser sessions |
| `./scripts/deploy.ps1 -CheckOnly` | Clean installs, API tests, SAM lint, Lambda packaging and web build |

The browser test uses installed Microsoft Edge by default. Set `BROWSER_CHANNEL=chrome` to use Chrome. It uses temporary data and ports 4401 and 5411. Set `SCREENSHOTS=1` to refresh screenshots in `docs/`. GitHub Actions runs the checks on pushes and pull requests.

## Deploy on AWS

The [AWS guide](docs/DEPLOY-AWS.md) covers credentials, deployment, verification and cleanup. The SAM template provisions the site and API together. The PowerShell script reads stack outputs, builds the frontend with the deployed API URL and uploads it to the private bucket.

## Scope and privacy

- The public board shows the display name, description and approximate zone. Leave phone numbers, addresses and private handles out of descriptions.
- The first successful claimant receives the poster’s contact. Anyone who can reach this public demo can attempt a claim. Campus membership is unverified.
- Access keys stay in browser storage. Clearing site data or removing an entry can permanently lose access.
- Eight illustrative zones approximate distances from a central library. Weather defaults to Aligarh, India. Matching still works during weather outages.
- Before a campus rollout, add verified membership, reporting, moderation, abuse controls and a reviewed retention policy.

[Dark theme](docs/dark.jpg) · [Mobile layout](docs/mobile.jpg) · [Handover chat](docs/chat.jpg)
