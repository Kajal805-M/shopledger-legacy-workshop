# ShopLedger workshop guide

## Stack

- Node.js CommonJS application with Express 4 and body-parser.
- Browser UI built with plain HTML, CSS, and JavaScript (`XMLHttpRequest`).
- JSON file storage in `data/db.json`; no database server or build step.
- Tests use Node's built-in `node:test` and `node:assert/strict`.

## Module map

- `server.js` serves the UI and mounts the API routers in `routes/`.
- `routes/products.js`, `orders.js`, `customers.js`, and `reports.js` handle their respective HTTP endpoints.
- `lib/store.js` reads and writes the JSON database. `lib/orders.js`, `inventory.js`, and `ledger.js` handle orders, stock, and khata balances.
- `lib/pricing.js`, `coupons.js`, and `tax.js` calculate checkout totals. `lib/invoice.js` produces printable invoice figures and HTML. `lib/reports.js` builds summaries and reconciliation; `lib/dates.js` handles date strings.
- `config.js` holds shop, tax, coupon, and server settings. `public/` holds the browser UI.

## Commands

From the repository root in PowerShell:

- `npm.cmd install` — install the existing dependencies. PowerShell may block `npm.ps1`, so use `npm.cmd`.
- `npm.cmd start` — run the app at `http://localhost:3000` (unless `PORT` is set).
- `node --test` — run the built-in test runner. `npm test` is currently a placeholder.

## Workshop rules

- Write characterization tests for current behavior before fixing anything.
- Limit a fix to the modules affected by the ticket.
- Keep tests away from `data/db.json`: use in-memory fixtures and do not read or write the shop's persisted data.
- Add no dependencies.
