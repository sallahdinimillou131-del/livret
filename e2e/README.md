# Livret Browser & Device QA (`e2e/`)

Playwright cannot run inside the default build container because neither Playwright nor Chromium is installed (`PW_PKG: MISSING`, `BROWSER: MISSING`). Use this folder on any developer machine or CI runner with Node.js 22+.

## 1. One-Time Setup

```bash
npm install --no-save @playwright/test
npx playwright install chromium
```

## 2. Run Public Shell, Privacy, Legal Drafts & PWA Checks

Start the built app locally (or set `LIVRET_BASE_URL` to your staging URL):

```bash
bun run build
PORT=4173 NODE_ENV=production node dist-server/server.mjs &
LIVRET_BASE_URL=http://127.0.0.1:4173 npx playwright test --config=e2e/playwright.config.mjs
```

Screenshots are saved to `docs/screenshots/latest/`.

## 3. Run Authenticated Workspace & Owner Console Checks (Optional)

Never store credentials in code or commit `storageState` JSON files. Generate temporary session files locally using Playwright codegen against your staging URL with a **dedicated synthetic test customer** and owner account:

```bash
npx playwright codegen --save-storage=.tmp-customer.json https://your-staging-url
npx playwright codegen --save-storage=.tmp-owner.json https://your-staging-url

LIVRET_BASE_URL=https://your-staging-url \
LIVRET_CUSTOMER_STORAGE_STATE=.tmp-customer.json \
LIVRET_OWNER_STORAGE_STATE=.tmp-owner.json \
npx playwright test --config=e2e/playwright.config.mjs

rm -f .tmp-customer.json .tmp-owner.json
```

## 4. Physical Device Checks (Not Automated)

- iOS Safari: *Share → Add to Home Screen* PWA install + Email-Link sign-in + A4 print via AirPrint/Save PDF.
- Android Chrome: Install prompt + offline entry queueing + reconnect sync + A4 PDF save.
- `AccessGateScreen`: Capture screenshot using an unapproved test email (`not_authorized`) and after suspension (`suspended`).
