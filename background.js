
// PogIGSS — background service worker (Manifest V3)
// Captures the visible page as a PNG and saves it with the Report ID from the DOM

// Default XPath provided by the user. You can change it if your page moves.
const DEFAULT_XPATH = "/html/body/div[1]/div[2]/div[3]/div/div/div/div[2]/div/div[1]/div/div/div[1]/div[1]/div/div/div[1]/div/div/div[4]/label";

/** Utility: promisified capture of the visible tab */
function captureVisible(tab) {
  return new Promise((resolve, reject) => {
    try {
      chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' }, (dataUrl) => {
        if (chrome.runtime.lastError) return reject(chrome.runtime.lastError);
        if (!dataUrl) return reject(new Error('captureVisibleTab returned empty data URL'));
        resolve(dataUrl);
      });
    } catch (err) {
      reject(err);
    }
  });
}

/** Utility: download a data URL with a specific filename */
function downloadDataUrl(dataUrl, filename) {
  return new Promise((resolve, reject) => {
    chrome.downloads.download({ url: dataUrl, filename, conflictAction: 'overwrite' }, (downloadId) => {
      if (chrome.runtime.lastError) return reject(chrome.runtime.lastError);
      resolve(downloadId);
    });
  });
}

/** Extract the Report ID on the page. Tries XPath first, then label scanning as a fallback. */
async function getReportId(tabId, xpath) {
  const [{ result }] = await chrome.scripting.executeScript({
    target: { tabId },
    func: (xp) => {
      function tryXPath(xp) {
        if (!xp) return null;
        try {
          const node = document.evaluate(xp, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
          if (!node) return null;
          const text = (node.textContent || '').trim();
          // Common patterns: pure digits or alphanumerics after a label
          let m = text.match(/\b([A-Z0-9_-]{6,})\b/i);
          if (m) return m[1];
          m = text.match(/(\d{6,})/);
          if (m) return m[1];
          return text || null;
        } catch (e) {
          return null;
        }
      }

      function tryLabelScan() {
        const candidates = Array.from(document.querySelectorAll('label, span, div, p, h1, h2, h3'));
        for (const el of candidates) {
          const t = (el.textContent || '').trim();
          if (!t) continue;
          // Look for patterns like: "Report Number 69431558" or "Report Id: ABC-123"
          let m = t.match(/Report\s*(?:Number|No\.?|Id|ID)\s*[:#-]?\s*([A-Za-z0-9_-]{6,})/i);
          if (m) return m[1];
          // Or any longish number on a line containing the word Report
          if (/\bReport\b/i.test(t)) {
            m = t.match(/(\d{6,})/);
            if (m) return m[1];
          }
        }
        return null;
      }

      return tryXPath(xp) || tryLabelScan();
    },
    args: [xpath]
  });
  return result || null;
}

/** Main flow: get active tab, extract Report ID, capture, and save */
async function handleCapture(tab) {
  try {
    const reportId = await getReportId(tab.id, DEFAULT_XPATH);
    const dataUrl = await captureVisible(tab);

    // Build filename. Use timestamp if reportId missing.
    const safeId = reportId && String(reportId).replace(/[^A-Za-z0-9._-]/g, '');
    const filename = `${safeId || 'screenshot'}.png`;

    await downloadDataUrl(dataUrl, filename);
    console.log('Saved screenshot as', filename);
  } catch (err) {
    console.error('Failed to save screenshot:', err);
  }
}

// Toolbar button click
chrome.action.onClicked.addListener((tab) => {
  if (!tab || !tab.id) return;
  handleCapture(tab);
});

// Keyboard shortcut (Ctrl/Cmd+Shift+S)
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== 'save-screenshot') return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;
  handleCapture(tab);
});
