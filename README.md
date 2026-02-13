# Photorama Web App

Photorama is now a standalone web app (no Chrome extension).

It scans selected Google Drive folders (including subfolders), detects exact and visual duplicate photos, lets you review selections, moves selected duplicates to a per-run folder, writes `dedupe-report.csv`, and supports undo of the last run.

## Files

- `/Users/raam/Documents/New project/index.html`
- `/Users/raam/Documents/New project/src/webapp.js`
- `/Users/raam/Documents/New project/src/webapp.css`
- `/Users/raam/Documents/New project/src/config.example.js`
- `/Users/raam/Documents/New project/src/config.js`

## Setup

1. In Google Cloud Console, enable **Google Drive API**.
2. Create OAuth credentials for a **Web application**.
3. Add your local origin (for example `http://localhost:8080`) to Authorized JavaScript origins.
4. Copy `/Users/raam/Documents/New project/src/config.example.js` values into `/Users/raam/Documents/New project/src/config.js` and set `clientId`.
5. Run a local static server from the repo root:

```bash
python3 -m http.server 8080
```

6. Open `http://localhost:8080`.
7. Click **Initialize Google Auth**, then **Sign In**.

## Notes

- V1 scope is My Drive.
- Visual mode options: strict, balanced, aggressive.
- Review list defaults to no pre-selected items for safety.
