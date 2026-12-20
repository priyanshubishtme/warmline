# Warmline · Campus winter essentials exchange

**Short description**

Warmline helps students find spare winter essentials on campus. A student can request a blanket, compare nearby offers and agree on a pickup without publishing their contact handle on the board.

**Problem and approach**

Group chats mix active requests with old messages and already claimed items. Warmline gives each post a lifetime and a status. Offers expire after 72 hours and requests after 48. A student can mark a request found sooner. Filters cover item, campus zone, radius and search text.

**What makes the demo useful**

Each match explains the item, distance and freshness behind its score. Current apparent temperature can add a category-weighted bonus. A weather outage leaves the other signals available. Once a claim succeeds, both participants can arrange pickup in a token-protected conversation.

**AWS design**

The live deployment uses regional API Gateway, a web Lambda backed by private S3, nine API Lambda handlers and an on-demand DynamoDB table. A conditional write prevents duplicate claims. A secondary index finds available items. Expiry checks take effect before asynchronous database cleanup.

**Project links**

- [Live Warmline board](https://6ujmpshxtj.execute-api.ap-south-1.amazonaws.com)
- [Source repository](https://github.com/priyanshubishtme/warmline)
- [Architecture and examples](docs/ARCHITECTURE.md)
- [Demo walkthrough](DEMO.md)

**Before submitting**

Verify repository access in a signed-out browser. Add the live board and the finished video link to the submission form once both are available. Use two browser profiles to verify a claim and a reply. The demo uses illustrative zones and unverified participants.
