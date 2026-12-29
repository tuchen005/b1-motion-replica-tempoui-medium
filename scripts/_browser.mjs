import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

export async function launchChromium() {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    const localAppData = process.env.LOCALAPPDATA;
    if (localAppData) {
      const pwDir = path.join(localAppData, 'ms-playwright');
      if (fs.existsSync(pwDir)) {
        for (const d of fs.readdirSync(pwDir)) {
          if (d.startsWith('chromium-')) {
            const candidates = [
              path.join(pwDir, d, 'chrome-win64', 'chrome.exe'),
              path.join(pwDir, d, 'chrome-win', 'chrome.exe'),
            ];
            for (const exe of candidates) {
              if (fs.existsSync(exe)) {
                return await chromium.launch({ headless: true, executablePath: exe });
              }
            }
          }
        }
      }
    }
    for (const channel of ['msedge', 'chrome']) {
      try {
        return await chromium.launch({ headless: true, channel });
      } catch {
        // continue
      }
    }
    throw new Error('No Chromium/Edge executable available. Run `npx playwright install chromium`.');
  }
}
