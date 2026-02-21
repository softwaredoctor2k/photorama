# Photorama (Chrome Extension)

V1 extension to scan selected Google Drive folders (with subfolders), detect exact + visual duplicate photos, review results, move selected duplicates to a per-run folder, generate `dedupe-report.csv`, and undo the last run.

## Setup

1. Create a Chrome extension OAuth client in Google Cloud Console.
2. Replace `oauth2.client_id` in `/Users/raam/Documents/New project/manifest.json`.
3. Enable Google Drive API in the same project.
4. Load the extension in Chrome: `chrome://extensions` -> Developer mode -> Load unpacked.

## Notes

- Scope is `My Drive` only in V1.
- Visual similarity mode is configurable: strict, balanced, aggressive.
- Default selection in review is empty for safety.
