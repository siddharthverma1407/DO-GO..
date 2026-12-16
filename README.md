# DO-GO..
## GoPilot — AI assistant (new)
Every page now includes **GoPilot**, the DO&GO AI guide (gold-spark logo, bottom-right corner).
- Files added: `gopilot.js`, `gopilot-logo.svg` (+ `gopilot-logo.png`). Each page loads it with one `<script src="gopilot.js" defer></script>` line.
- It answers questions about GO Ride, GO Eat, GO Shop, GO Trip, pricing, accounts, payments and how to use the site; calculates ride fares and bills; and does live product / recipe / weather lookups.
- It runs entirely in the browser (no API key). To connect a real LLM later, define `window.GOPILOT_CONFIG = { apiEndpoint: "https://your-server/api" }` before the script tag (POST `{message, history, page}` → `{reply}`).
