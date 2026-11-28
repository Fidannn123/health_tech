# MEDSAFE

Medicine search and adverse reaction reporting prototype with a web app, a separate Expo mobile app, and a lightweight FastAPI backend.

| Directory | Application |
| --- | --- |
| `web/` | React, TypeScript, Vite; patient interface and CMS |
| `mobile/` | React Native and Expo SDK 57; compatible Expo Go required |
| `backend/` | FastAPI and SQLite; role checks, reports, audit log, medicine catalog |

## Run locally

Requires Node.js 22.15 or later, npm, Python 3.12, and PowerShell for the launcher scripts.

Install frontend dependencies:

```powershell
npm ci --prefix web
npm ci --prefix mobile
```

Run each launcher in a separate terminal from the project root:

```powershell
.\start-backend.ps1
.\start-web.ps1
.\start-mobile.ps1
```

- Web: http://localhost:5173
- CMS sign-in: http://localhost:5173/login
- API documentation: http://localhost:8000/docs

CMS demo access: select the administrator role and use `medsafe-demo`. Staff demo roles share this local demo password. Patient demo sessions do not require it.

For Expo Go, connect the phone and computer to the same Wi-Fi network. The app derives the API host from the Expo development server. To override it:

```powershell
.\start-mobile.ps1 -ApiUrl http://YOUR_COMPUTER_LAN_IP:8000/api
```

Example configuration files are provided in `web/`, `mobile/`, and `backend/`. Copy the relevant `.env.example` to `.env` when an override is needed. Actual environment files are ignored by Git.

## Medicine catalog

The repository includes a compressed snapshot of **7,224 records** collected from the public [pharma.az medicine search](https://pharma.az/) on 28 November 2026. The snapshot initializes a fresh SQLite database automatically, including in the backend Docker image.

Names and manufacturers are searchable locally. Detailed source fields and original leaflet PDF links are fetched when a medicine is first opened and then cached in SQLite. Missing source fields are left empty. Records retain their pharma.az identifiers, source links, and retrieval dates; different registrations are kept as separate records.

Refresh the public catalog manually:

```powershell
.\import-pharma.ps1 -Refresh
```

The importer resumes from a local response cache, limits request frequency, and preserves previously fetched detailed records. The `-Details` option controls additional profiles to prefetch. PDF files remain hosted by the original source.

## Checks and builds

```powershell
npm run check
npm run build
npm --prefix mobile run export
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements-dev.txt
```

Run API tests from `backend/`:

```powershell
.venv/Scripts/python.exe -m pytest tests -q
```

## Demo scope

Catalog records are sourced from pharma.az; reaction reports and staff access are demo workflows. SMS, two-factor authentication, push delivery, and submission to a regulator are not connected. MEDSAFE does not claim official affiliation with AEM or provide medical advice. Patient records, sessions, local databases, downloaded HTML responses, and environment configuration are excluded from the repository.
