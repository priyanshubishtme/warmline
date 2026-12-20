[CmdletBinding()]
param(
    [string]$Stack,
    [switch]$Regional,
    [string]$Region = 'ap-south-1',
    [switch]$CheckOnly
)
$ErrorActionPreference = 'Stop'
if (!$Stack) { $Stack = if ($Regional) { 'warmline-regional' } else { 'warmline' } }
$template = if ($Regional) { 'template-regional.yaml' } else { 'template.yaml' }
function Invoke-Checked {
    param([string]$Command, [Parameter(ValueFromRemainingArguments)] [string[]]$Arguments)
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Command failed with exit code $LASTEXITCODE" }
}
Push-Location (Join-Path $PSScriptRoot '..')
$oldBase = $env:VITE_API_BASE
$oldRegion = $env:AWS_DEFAULT_REGION
$oldPager = $env:AWS_PAGER
try {
    $env:AWS_DEFAULT_REGION = $Region
    $env:AWS_PAGER = ''
    $npm = if ($env:OS -eq 'Windows_NT') { 'npm.cmd' } else { 'npm' }
    if (!$CheckOnly) {
        Invoke-Checked aws sts get-caller-identity
    }
    Invoke-Checked $npm ci --prefix api
    Invoke-Checked $npm test --prefix api
    Invoke-Checked $npm ci --prefix web
    Invoke-Checked sam validate --lint --template-file $template
    Invoke-Checked sam build --template-file $template
    if ($CheckOnly) {
        $env:VITE_API_BASE = if ($Regional) { '/' } else { '/api' }
        Invoke-Checked $npm run build --prefix web
        return
    }

    Invoke-Checked sam deploy --stack-name $Stack --region $Region --resolve-s3 --capabilities CAPABILITY_IAM --confirm-changeset --no-fail-on-empty-changeset
    $stackInfo = Invoke-Checked aws cloudformation describe-stacks --stack-name $Stack --region $Region --output json
    $values = @{}
    foreach ($entry in ($stackInfo | ConvertFrom-Json).Stacks[0].Outputs) {
        $values[$entry.OutputKey] = $entry.OutputValue
    }
    $required = @('ApiUrl','BucketName','SiteUrl')
    if (!$Regional) { $required += 'DistributionId' }
    foreach ($key in $required) {
        if (!$values[$key]) { throw "Missing stack output $key" }
    }

    $env:VITE_API_BASE = $values.ApiUrl
    $meta = Invoke-RestMethod -Uri "$env:VITE_API_BASE/meta"
    if (!$meta.items.Count) { throw 'No items returned by /meta' }
    Invoke-Checked $npm run build --prefix web
    $bucket = 's3://' + $values.BucketName
    Invoke-Checked aws s3 sync web/dist/ $bucket --exclude index.html --region $Region
    Invoke-Checked aws s3 cp web/dist/index.html "$bucket/index.html" --cache-control no-cache --region $Region
    if (!$Regional) {
        Invoke-Checked aws cloudfront create-invalidation --distribution-id $values.DistributionId --paths '/*'
    }
    Write-Host "Site URL $($values.SiteUrl)"
    Write-Host "API URL $($values.ApiUrl)"
}
finally {
    $env:VITE_API_BASE = $oldBase
    $env:AWS_DEFAULT_REGION = $oldRegion
    $env:AWS_PAGER = $oldPager
    Pop-Location
}
