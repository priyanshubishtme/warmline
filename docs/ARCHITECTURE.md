# How Warmline works

The live Mumbai deployment uses one regional API Gateway HTTPS endpoint. A web Lambda reads static files from private S3. The browser calls the API on the same origin. A separate template supports CloudFront.

API Gateway sends HTTP API v2 events to nine Node.js 24 Lambda functions. Each handler calls shared logic in `api/src/core/service.mjs`. The local Node server uses the same service with a file-backed store.

```mermaid
sequenceDiagram
  participant A as Offer owner
  participant API as Gateway and Lambda
  participant DB as DynamoDB
  participant B as Claimant
  A->>API: Create offer
  API->>DB: Insert open post
  API-->>A: Public post and owner key
  B->>API: Match request
  API->>DB: Query open item partitions
  API-->>B: Up to eight ranked offers
  B->>API: Claim offer
  API->>DB: Update only if open and unexpired
  alt First successful claim
    API-->>B: Poster contact and claimant key
    A->>API: Read own post using owner key
    API-->>A: Claimant contact
    B->>API: Send pickup message using claimant key
    API->>DB: Write thread item
    A->>API: Read thread using owner key
    API-->>A: Ordered messages
  else Another claim won
    API-->>B: 409 Conflict
  end
```

## Profiles and pickup

The browser generates a random 24-byte recovery code. New posts and claims send it as profileKey over HTTPS. A hash of the code identifies a private PROFILE partition. Each saved entry points to one post and its role-specific token. Profile entries follow the post cleanup schedule. A failed profile write leaves the individual key in the browser and shows a warning. Old posts remain accessible with their existing keys. Use distinct browser profiles for separate people. The code is a bearer credential and does not verify identity.

Use the recovery code in the token header only for GET /profile. Other protected routes require their own post keys. Opening a private post as a collector returns the giver’s details. The owner sees the collector’s details. Neither gets the other participant’s key. Either participant can confirm a completed pickup. The thread then remains readable until expiry cleanup.

## HTTP contract

Use `http://localhost:4000/api` locally or the stack’s `ApiUrl` on AWS. Send JSON bodies. Private routes read `x-warmline-token` from the request headers. Never include keys in a shared link.

| Method and path | Input | Result |
| --- | --- | --- |
| GET /profile | Recovery code | Recent saved post and claim keys |
| GET /meta | None | Catalog, zones, validation limits and lifetimes |
| GET /live | None | Current weather, forecast low, freshness and source |
| GET /posts | Optional kind, item, zone, radiusKm, q, sort, limit, customOnly, landmark | Up to 120 public posts with counts for the returned slice |
| POST /posts | kind, item, description, zoneId, displayName, optional customLocation, contact and profileKey | 201 with post, ownerToken and ownerView |
| GET /posts/{id} | Participant key | Private view including the other participant |
| POST /match | requestId or item and zone | Explained matches, candidate count and weather |
| POST /posts/{id}/claim | displayName, profileKey and optional contact | Chat access and claimerToken |
| POST /posts/{id}/resolve | Request owner or pickup participant | Resolve request or confirm pickup |
| GET /posts/{id}/messages | Owner or claimant key | Latest 200 messages in chronological order |
| POST /posts/{id}/messages | Participant key and text up to 600 characters | 201 with saved message |

Validation errors return 400. A missing or invalid participant key returns 403. A missing record returns 404. A competing claim, completed or unopened thread returns 409. An expired offer or closed match request returns 410 while its record remains.

### Custom locations

An optional `customLocation` is a public landmark of 3–60 characters. The required `zoneId` still supplies coordinates for distance and ranking. The API returns the landmark in the public post and includes it in `zoneLabel`. Use `GET /posts?customOnly=1&landmark=reading` for a case-insensitive substring filter. Standard text search also includes landmarks. Existing zone-only posts require no migration.

## Storage and concurrency

| Record | Partition key | Sort key |
| --- | --- | --- |
| Post | `POST` | Post ID |
| Message | `THREAD#<postId>` | ISO timestamp followed by a unique message ID |
| Open item in gsi1 | `STATUS#open#ITEM#<item>` | `EXP#<expiresAt>#<id>` |

DynamoDB uses on-demand billing and point-in-time recovery. Board queries page through index partitions for the selected items. The index can lag a write. Direct reads of posts and threads use consistent reads. A conditional update decides the claim even if two students saw the same offer. Resolution removes the request’s index keys.

The API checks expiry in application logic. DynamoDB TTL is scheduled for six hours after the original expiry for both posts and messages. Physical deletion is asynchronous. A thread remains accessible with a valid key while the parent exists. Local demo data persists until reset. The browser keeps up to 40 recent post and claim keys.

## Worked matching example

The scorer filters to live offers from the same category within 3.5 km. Scores are rounded and capped at 99. They describe relative fit.

| Component | Rule | Points |
| --- | --- | ---: |
| Base | Every eligible offer | 40 |
| Fit | Exact item +45 or related category +18 | 18 |
| Proximity | Maximum of zero and 22 minus 9 per km | 13 |
| Freshness | Maximum of zero and 14 minus 0.35 per hour | 7 |
| Weather | At 4°C apparent temperature, bedding earns round((12 − 4) × 0.5 × 0.9) | 4 |
| **Total** | Hot water bag for a blanket request, 1 km away and 20 hours old | **82** |

Below 12°C, the raw bonus is capped at eight before applying category weights of 1 for heating, 0.9 for bedding and 0.45 for clothing. Eligible offers for a given request share a category, so this bonus usually changes the displayed score without reordering offers. Ties favor shorter distance, then newer posts.

The weather client caches each successful reading for ten minutes per warm process. After a failed fetch it uses the last cached reading and flags it as stale. Without any reading the scorer skips the bonus. The forecast low covers the next twenty hours. Matching uses current apparent temperature.

## Operational limits

An open chat polls every four seconds. The board refreshes on focus, on local changes and every 90 seconds in a visible tab. List and match queries load candidates before sorting. The shared post partition, seven-way index query and lack of account-level quotas suit a small demo. Monitor throttles, Lambda errors and query volume before expanding to multiple campuses.
