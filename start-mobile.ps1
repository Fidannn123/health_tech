param([string]$ApiUrl = '')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if ($ApiUrl) { $env:EXPO_PUBLIC_API_URL = $ApiUrl }
if (-not (Test-Path -LiteralPath 'mobile/node_modules')) { npm install --prefix mobile }
npm run mobile
