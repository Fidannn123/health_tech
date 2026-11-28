$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath 'backend/.venv/Scripts/python.exe')) { python -m venv backend/.venv }
& 'backend/.venv/Scripts/python.exe' -m pip install -r backend/requirements.txt
Push-Location -LiteralPath 'backend'
try {
  if (Test-Path -LiteralPath '.env') {
    & '.venv/Scripts/python.exe' -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload --env-file .env
  } else {
    & '.venv/Scripts/python.exe' -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
  }
} finally { Pop-Location }
