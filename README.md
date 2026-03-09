
# PogIGSS (Edge/Chrome Extension)

Capture a screenshot of the **current page** and save it with the **Report ID** from the page as the filename.

- **Trigger**: Click the extension toolbar button or press **Alt+S** (macOS: **⌥+S**)
- **Filename**: `<ReportID>.png` (falls back to `screenshot.png` if the Report ID is not found)
- **Where Report ID comes from**: The extension first tries the provided XPath, then falls back to scanning labels containing "Report Number"/"Report Id".

## Files

- `manifest.json` — Extension manifest (Manifest V3).
- `background.js` — Service worker that extracts the Report ID, captures the screenshot, and saves it.

## Configure the Report ID XPath

The default XPath is embedded in `background.js` as `DEFAULT_XPATH`:

```js
const DEFAULT_XPATH = "/html/body/div[1]/div[2]/div[3]/div/div/div/div[2]/div/div[1]/div/div/div[1]/div[1]/div/div/div[1]/div/div/div[4]/label";
```

If your UI changes, update this value and reload the extension.

## Install (Microsoft Edge or Chrome)

1. Download and unzip `edge-report-screenshot-extension.zip`.
2. Open your browser and go to `edge://extensions` (or `chrome://extensions`).
3. Enable **Developer mode** (top-right).
4. Click **Load unpacked** and select the unzipped folder.
5. Pin the extension to your toolbar for one-click access.

## Use

- Navigate to the target page that shows the Report ID.
- Ensure the content is visible on screen (this captures the **visible viewport**, not a full-page stitch).
- Click the extension button or press **Alt+S** / **⌥+S**.
- The PNG will be saved to your default downloads folder.

## Notes

- **Full-page screenshot?** This implementation captures the visible area. If you need a full-page stitch, we can extend it to scroll and combine segments (a bit more code and processing).
- **Privacy**: Everything runs locally. No data leaves your device.
- **Filenames**: Characters outside `[A-Za-z0-9._-]` are stripped from the Report ID. A timestamp is appended for uniqueness.

---

_Generated on 2026-03-05._
