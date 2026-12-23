param(
  [string]$ResourceGroup = "axiomoa-rg",
  [string]$Location = "centralindia",
  [string]$PlanName = "axiomoa-plan",
  [string]$AppName = "axiomoa-studio",
  [string]$Sku = "B1"
)

$ErrorActionPreference = "Stop"

# Resolve az CLI even if PATH wasn't refreshed after install
$azCmd = Get-Command az -ErrorAction SilentlyContinue
if (-not $azCmd) {
  $candidates = @(
    "C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin\az.cmd",
    "C:\Program Files (x86)\Microsoft SDKs\Azure\CLI2\wbin\az.cmd"
  )
  foreach ($c in $candidates) {
    if (Test-Path $c) { $env:Path += ";" + (Split-Path $c); break }
  }
}

Write-Host "1. Verifying Azure CLI login..." -ForegroundColor Cyan
$account = az account show --output json | ConvertFrom-Json
Write-Host "   Subscription: $($account.name) ($($account.id))" -ForegroundColor Green

Write-Host "2. Building production Next.js bundle..." -ForegroundColor Cyan
npm run build

Write-Host "3. Ensuring Resource Group '$ResourceGroup' in $Location..." -ForegroundColor Cyan
az group create --name $ResourceGroup --location $Location --output none

Write-Host "4. Ensuring Linux App Service Plan '$PlanName' ($Sku)..." -ForegroundColor Cyan
az appservice plan create `
  --name $PlanName `
  --resource-group $ResourceGroup `
  --location $Location `
  --is-linux `
  --sku $Sku `
  --output none

Write-Host "5. Ensuring Web App '$AppName' (Node 22 LTS)..." -ForegroundColor Cyan
$exists = az webapp show --name $AppName --resource-group $ResourceGroup --output none 2>$null
if ($LASTEXITCODE -ne 0) {
  az webapp create `
    --name $AppName `
    --resource-group $ResourceGroup `
    --plan $PlanName `
    --runtime "NODE:22-lts" `
    --output none
}

Write-Host "6. Configuring runtime settings & persistent SQLite path..." -ForegroundColor Cyan
az webapp config appsettings set `
  --name $AppName `
  --resource-group $ResourceGroup `
  --settings `
    NODE_ENV=production `
    PORT=3000 `
    WEBSITES_PORT=3000 `
    SCM_DO_BUILD_DURING_DEPLOYMENT=true `
    AXIOM_DATA_DIR=/home/site/axiomoa-data `
  --output none

az webapp config set `
  --name $AppName `
  --resource-group $ResourceGroup `
  --startup-file "mkdir -p /home/site/axiomoa-data && [ -f /home/site/axiomoa-data/axiom-oa.db ] || cp -n /home/site/wwwroot/data/axiom-oa.db /home/site/axiomoa-data/axiom-oa.db; npm run start" `
  --output none

Write-Host "7. Packaging deployment zip..." -ForegroundColor Cyan
$zipPath = "$env:TEMP\$AppName-azure.zip"
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
$items = Get-ChildItem -Path . -Exclude node_modules, .git
Compress-Archive -Path $items.FullName -DestinationPath $zipPath -Force

Write-Host "8. Deploying to Azure App Service ($AppName)..." -ForegroundColor Cyan
az webapp deploy `
  --resource-group $ResourceGroup `
  --name $AppName `
  --src-path $zipPath `
  --type zip `
  --async false

$url = az webapp show --name $AppName --resource-group $ResourceGroup --query "defaultHostName" --output tsv
Write-Host "`nDeployed to Azure! Live HTTPS URL: https://$url" -ForegroundColor Green
