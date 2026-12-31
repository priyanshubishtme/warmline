# Warmline

**Share winter essentials on campus.** Students offer spare blankets, jackets and heaters or ask for what they need. Warmline ranks nearby offers, explains each match and opens a handover chat when someone claims an item.

**Where to start**

Use a sample request for a winter item and compare nearby offers. Agree on a public campus collection point in the handover chat. Keep personal contact information off the public board.

[Live website](https://6ujmpshxtj.execute-api.ap-south-1.amazonaws.com) · [Run locally](#run-locally) · [Architecture and API](docs/ARCHITECTURE.md) · [Deploy on AWS](docs/DEPLOY-AWS.md) · [Demo](DEMO.md) · [Credits](CREDITS.md)

![Illustrated Warmline campus board](docs/board-light.jpg)

## How Warmline works

1. **Offer or ask.** Choose **New post**, select **I can give** or **I need**, then pick an item and a location.
2. **Find a match.** Browse the board or open **Matches** for a request. Claim an available offer to reserve it.
3. **Meet for pickup.** Both students use **Yours → Pickups → Handover chat** to agree on a public meeting place. Confirm pickup once the item changes hands.

### Reading the board and matches

**Everything** resets filters and shows both types of open post. **Offers** are available to claim. **Requests** show what students need. **All items** clears item, search, custom landmark and radius filters while keeping the offer or request type. The board shows a count and a card for each result.

Open **Matches** to browse without a preselected request. Choosing **Find a match** on the board or following a shared link opens that specific request. **Demo** means a fictional example. **Community** means a user-submitted post. Each offer has its own label. The highlighted request shows whose needs the score describes. An exact item matches the requested product. Alternatives share its category. “Same campus zone” means both posts use the same campus landmark for distance estimates. The pickup spot still needs to be agreed in chat.

A higher score indicates a closer fit to the request. The maximum is 99 points. See [How matching works](#how-matching-works) for the calculation. Claiming always reserves the item for the person who presses Claim.

### Add a place outside the list

Choose **Location → Others** and enter a public landmark such as “North reading hall”. Choose the nearest campus zone, for example Central Library. The board shows “North reading hall · near Central Library”. Distances and match scores use the selected zone. Warmline does not geocode the landmark.

Choose **Others** in the board location filter to show custom places. Type part of the landmark to narrow results, or use the regular search box. Leave private addresses, room numbers and contact details out of public fields.

[See the three steps](docs/guide.jpg) · [Custom location example](docs/location.jpg)

## Why Warmline exists

A message asking for a blanket can disappear in a busy hostel chat. By the time someone replies, the item may already be gone. Warmline tracks availability, limits each offer to one claim and lets students search by campus zone without posting a room number.

### A pickup at the library

1. **Asha offers a blanket.** She chooses **New post → I can give → Blanket**, selects Central Library and writes “Washed blue blanket for pickup after six.” She leaves the optional contact field blank to use the built-in chat.
2. **Dev asks for a blanket.** He posts a request from the same zone. **Find a match** shows Asha’s offer with reasons for its score. A related item such as a hot water bag can also appear.
3. **Dev claims the offer.** It leaves the board. Asha and Dev open **Yours → Pickups → Handover chat**. Each sees the other person’s name, role and any optional contact details. Either person can confirm pickup to make the conversation read-only.
4. **Dev marks the request as found.** Requests expire after 48 hours and offers after 72 hours if left open.

![Ranked blanket offers](docs/matches.jpg)

## How matching works

The score measures how closely an offer fits a request. It never rates the giver. Warmline adds four bonuses to **40 base points**, rounds the total to the nearest whole number and caps it at **99**. Ties favor closer offers, then newer ones.

| Bonus | Points |
| --- | --- |
| Item | 45 for the exact item or 18 for another item in the same category |
| Distance | 22 minus 9 per kilometre, with a minimum of zero. Unknown distances earn zero. |
| Recency | 14 minus 0.35 per hour since posting, with a minimum of zero |
| Cold weather | Below 12°C feels-like temperature, add half a point per degree below 12, capped at 8. Multiply by 1 for heating, 0.9 for bedding or 0.45 for other categories and round the bonus. Otherwise add zero. |

For example, a related item 1 km away, posted 20 hours ago with a 4-point weather bonus, scores **40 + 18 + 13 + 7 + 4 = 82**.

## One profile, two roles

You can give a jacket and request a blanket on the same profile. The owner of each offer is its giver. The person who claims it is its collector. Posting a request alone never reserves an item. A private chat starts only when someone claims an offer. Demo givers are fictional and cannot respond.

Each browser starts with a random private code. Display names can repeat. Two tabs on the same browser profile share access. Use a second browser profile or a private window to test both sides. Save your code from **Profile → Copy recovery code** before signing out. On a new device choose **Profile → Use an existing profile**. Anyone with the code can reopen up to 40 recent saved posts, claims and chats. Posts from before this update remain on their original browser. There is no email recovery or verified campus sign-in.

![Around campus filters](docs/filters.jpg)

[Illustrated post composer](docs/post.jpg) · [Handover conversation](docs/chat.jpg)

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
  Browser[Student browser] -->|HTTPS| Gateway[Regional API Gateway]
  Gateway -->|Site files| Web[Web Lambda]
  Web --> S3[Private S3 bucket]
  Gateway -->|JSON| Lambda[9 API handlers]
  Lambda --> DB[(DynamoDB and gsi1)]
  Lambda -->|Campus forecast| Weather[Open-Meteo]
```

React uses hash links to open shared requests from a static host. The API handles eleven routes. The local server and Lambda functions share validation and ranking code. [Explore the data model, scoring example, API contract and failure cases](docs/ARCHITECTURE.md).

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

The live Mumbai stack uses `template-regional.yaml` and `./scripts/deploy.ps1 -Regional`. The [AWS guide](docs/DEPLOY-AWS.md) covers credentials, deployment, verification and cleanup. The SAM template provisions the site and API together. The PowerShell script reads stack outputs, builds the frontend with the deployed API URL and uploads it to the private bucket.

## Scope and privacy

- The public board shows the display name, description and approximate zone. Leave phone numbers, addresses and private handles out of descriptions.
- The first successful claimant receives any optional contact the giver supplied. Anyone who can reach this public demo can attempt a claim. Campus membership is unverified.
- Keep your recovery code private. Losing it and clearing the browser can permanently lose access.
- Eight illustrative zones approximate distances from a central library. Weather defaults to Aligarh, India. Matching still works during weather outages.
- Before a campus rollout, add verified membership, reporting, moderation, abuse controls and a reviewed retention policy.

[Dark theme](docs/dark.jpg) · [Mobile layout](docs/mobile.jpg) · [Handover chat](docs/chat.jpg)

## License

The [MIT license](LICENSE) covers original source code by Priyanshu Bisht. It excludes artwork, fonts, media, datasets, model files and third-party code. Those materials retain their respective terms. See [credits](CREDITS.md) for attribution.
