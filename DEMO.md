# Warmline demo in 90 seconds

Use two separate browser profiles so the owner and claimant have different keys. Start with fictional names and handles. Keep tokens and AWS account details off screen.

| Time | Show | Suggested narration |
| --- | --- | --- |
| 0–12 s | Campus board and weather | “A spare blanket might be one building away. In a busy group chat, it’s hard to tell what’s still available.” |
| 12–26 s | Asha posts a blanket at Central Library | “Asha chooses a campus zone, describes the blanket and puts her handle in a separate field. Only the description and display name appear alongside the zone.” |
| 26–42 s | Dev posts a blanket request in the other profile | “Dev can share a link to this request. The matches explain item fit, distance and age. Cold weather can add a few points.” |
| 42–58 s | Find a match, then claim Asha’s offer | “The first claim wins. A second person cannot reserve the same blanket. Now the two participants can see each other’s contact details.” |
| 58–74 s | Send a message, switch profiles, open Yours and reply | “They agree to meet at the library entrance. Each can reopen the conversation in this browser.” |
| 74–90 s | Dev marks the request found, then show the architecture | “The request closes. The AWS design uses CloudFront, S3, API Gateway, Lambda and DynamoDB. A conditional write protects the handover.” |

For a local recording, describe the JSON store as local and the SAM diagram as the AWS deployment design. For a deployed recording, show the verified CloudFront URL. If weather is offline, demonstrate that matching still works.
