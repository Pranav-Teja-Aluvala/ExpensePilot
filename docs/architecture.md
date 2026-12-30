# ExpensePilot architecture

[Back to the README](../README.md)

## Gmail import

The [background worker](../scripts/background.js) fetches bank emails through the Gmail client. The parser registry chooses a parser, normalizes the merchant, and tags each transaction with a confidence score. The worker checks imported transactions for duplicates before saving them in Chrome storage. The demo inserts generated transactions into the same storage.

```mermaid
flowchart LR
  G["Gmail with read-only access"] --> W["Background worker"]
  W --> P["Bank parser registry"]
  P --> N["Normalize merchant and score the match"]
  N --> D["Check for duplicates"]
  D --> S["Chrome local storage"]
  M["Demo transactions"] --> S
  S --> U["Dashboard and transaction list"]
```

## Export from Settings

The [Settings page](../pages/settings.js) passes saved transactions to the [CSV exporter](../utils/exportImport.js). Its JSON backup also includes settings. The JSON restore path reads that backup into browser storage.

```mermaid
flowchart LR
  S["Chrome local storage"] --> P["Settings"]
  P --> E["CSV exporter"]
  E --> C["CSV download"]
  P --> J["JSON backup"]
```

## Run locally

```bash
git clone https://github.com/Pranav-Teja-Aluvala/ExpensePilot.git
```

1. Open `chrome://extensions` and enable Developer mode.
2. Choose **Load unpacked** and select the repository root, which contains `manifest.json`.
3. On the welcome page, choose **Explore with demo data**. This loads generated transactions; Gmail access is not required for the demo.

Use the root version. The nested `expensepilot/` directory is an older copy with inline page scripts, which conflict with the extension's content-security policy.

## Implemented

- Dashboard, transaction list, category charts and monthly trends.
- CSV/JSON export and JSON import.
- Bank-email parsers for SBI, HDFC, ICICI, Axis, Kotak and Union Bank.
- Merchant normalization, parse-confidence scores and duplicate checks.
- Gmail synchronization through a background service worker.
- Browser-local transaction storage and settings.

## Gmail setup

The manifest contains a Chrome-extension OAuth client ID. For your own installation, configure an OAuth client for your extension ID and replace `oauth2.client_id` in `manifest.json`. The requested Gmail scope is `gmail.readonly`; the extension also uses browser storage, identity, alarms and notification permissions.

Gmail import needs a compatible OAuth configuration. Parser coverage depends on bank-email formats and has not been validated across real accounts here.

## Current limits

- Dashboard spending and income compare against the previous calendar month. A missing baseline is labeled.
- Ollama integration is not implemented. The insights page uses spending, category totals and monthly savings.
- Synthetic tests exercise all six bank parsers, repeated imports, a refund credit, a balance-before-debit alert, CSV round-tripping and CSV validation.

Transactions are stored locally. Gmail import makes requests to Google's services; this is not an offline-only application. No separate application backend is included.

The main code is in `pages/`, `scripts/background.js` and `utils/`. Charts use the bundled Chart.js library.


## Run the tests

From the repository root, run this command with Node.js 22 or newer:

```sh
node --test tests/*.test.mjs
```

The test checks that an SBI card alert is parsed using the debit amount and merchant when the available balance appears first.
