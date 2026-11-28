param([int]$Details=30,[switch]$Refresh)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
if ($Details -lt 0) { throw 'Details must be zero or greater' }
if (-not (Test-Path -LiteralPath 'backend/.venv/Scripts/python.exe')) { python -m venv backend/.venv }
& 'backend/.venv/Scripts/python.exe' -m pip install -r backend/requirements.txt
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed' }
Push-Location -LiteralPath 'backend'
try {
  $importArgs=@('import_pharma.py','--details',[string]$Details)
  if ($Refresh) { $importArgs+='--refresh' }
  & '.venv/Scripts/python.exe' @importArgs
  if ($LASTEXITCODE -ne 0) { throw 'Catalog import failed' }
} finally { Pop-Location }
