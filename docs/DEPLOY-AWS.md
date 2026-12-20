# Deploy Warmline on AWS

## Current submission site

The [live site](https://6ujmpshxtj.execute-api.ap-south-1.amazonaws.com) uses the **warmline-regional** stack in Mumbai. For updates, authenticate with a deployment role, then run the following from the repo root with AWS CLI, SAM CLI and Node available.

```powershell
./scripts/deploy.ps1 -Regional -CheckOnly
./scripts/deploy.ps1 -Regional
```

The regional template serves the frontend through one extra Lambda and the HTTP API default stage. Its API and website URLs match. The site uses a private bucket and requires no CloudFront verification. The database is warmline-regional-posts. The default command without -Regional is a separate CloudFront deployment. Use -Regional to keep the submission URL. To retire the regional stack after judging, follow the cleanup steps below using the regional stack name and its bucket.

## Alternative CloudFront setup

The repository includes one SAM stack and a PowerShell deployment script. The stack creates a public HTTPS site, a private S3 origin, API Gateway, nine Lambda functions, IAM roles and a DynamoDB table. The default region is Mumbai (`ap-south-1`). CloudFront is global.

## 1. Prepare a deployment session

Install Node.js 24, PowerShell 7, [AWS CLI v2](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) and [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html). Use a dedicated demo account or deployment role. Its permissions must cover CloudFormation, the resources in `template.yaml`, role creation and passing, deployment artifacts, S3 uploads and CloudFront invalidations.

If your organization uses IAM Identity Center, configure a named profile in PowerShell. Use the start URL and region provided by your administrator. A learner lab can instead supply a temporary CLI session.

```powershell
aws configure sso --profile warmline
$env:AWS_PROFILE = 'warmline'
aws sso login --profile warmline
aws sts get-caller-identity
```

Check the account and role before continuing. Never commit credentials or put them in a Vite variable. Review your budget first. Requests, backups, storage, logs and data transfer can incur charges.

## 2. Check the project without deploying

From the repository root, stop local development servers first because clean installs replace dependency folders.

```powershell
./scripts/deploy.ps1 -CheckOnly
npm run smoke --prefix web
```

The first command installs dependencies, runs API tests, validates SAM, packages Lambda functions and builds the web app. The second needs Microsoft Edge or `$env:BROWSER_CHANNEL = 'chrome'` with Chrome installed.

## 3. Deploy

```powershell
./scripts/deploy.ps1 -Stack warmline -Region ap-south-1
```

Review the proposed CloudFormation changes before confirming. The script asks SAM to manage its packaging bucket. After deployment the script reads stack outputs, checks `/meta`, builds with `VITE_API_BASE` set to `ApiUrl`, uploads assets followed by `index.html` and requests a CloudFront invalidation. Use the printed **Site URL** for the demo. Allow time for distribution changes to propagate.

The table starts empty. To insert fictional demo records in this stack only, run the optional commands below. The seeder skips existing IDs.

```powershell
$env:AWS_REGION = 'ap-south-1'
$env:TABLE_NAME = 'warmline-posts'
node api/scripts/seed-dynamo.mjs
```

For another stack name, use the `TableName` output. To recover output values later, run the following command.

```powershell
aws cloudformation describe-stacks --stack-name warmline --region ap-south-1 --query 'Stacks[0].Outputs' --output table
```

## 4. Verify the public site

- Open `SiteUrl` in a normal window and a separate private window. Create an offer in one and a request in the other.
- Copy the request link, reopen it and check the selected match. Claim from the second window. Verify that the first window can reopen the conversation under Yours.
- Check the public `GET /posts` response for the absence of contact and token fields. Send a message in each direction and close the request.
- Verify the bucket still blocks public access. CloudFront uses [origin access control](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html). The API allows the distribution origin and the custom token header.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| SAM rejects nodejs24.x | Update SAM CLI and verify the [Lambda runtime list](https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html). |
| Stack creation fails | Inspect the first failed resource in CloudFormation Events. Check role permissions and lab restrictions on CloudFront or IAM. |
| CloudFront returns 403 | Check that index.html reached the output bucket and the policy names this distribution. Keep public access blocked. |
| Browser calls /api on the site | Rebuild via the script with the deployed ApiUrl. A local build uses the Vite proxy. |
| CORS error | Use the exact SiteUrl. For a custom domain update the allowlist in template.yaml and redeploy. |
| Empty board | New AWS tables have no sample records. Check the radius and whether the posts expired. |
| Weather offline | The API falls back to a cached or neutral reading. Inspect outbound access to Open-Meteo. |

## 5. Cleanup

After judging, identify the exact `BucketName` output and verify its contents. Empty that dedicated site bucket in the S3 console if you intend to delete it. Then run `sam delete --stack-name warmline --region ap-south-1` and review its prompts. Stack removal deletes the board and chat data. Check CloudFormation for retained resources, then review log groups and deployment artifacts. Leave shared SAM resources used by other projects intact.
