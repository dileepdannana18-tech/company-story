# Tarangini Packaging — a company’s story

[Live page](https://dileepdannana18-tech.github.io/company-story/) · [Fictional source data](https://careers.filesure.in/public/data/filings.json)

Select a year in the chart to see its margin and annual change. Switch to profit to see losses below zero. Follow the filing IDs to audit the numbers.

## Run locally

From this directory run `python -m http.server 8022` and open http://localhost:8022/. The page loads JSON via HTTP. No build, credentials, tracking or external runtime dependencies.

## Design

- data/filings.json preserves the published source values and row order.
- model.mjs validates rows, normalizes dates, sorts events, applies revisions and derives the financial series without modifying the source. Annual statements use their stated FY. Other events use April–March based on filing date. The board reflects known appointments and exits.
- app.mjs renders the summary, chart, event history, checks and paginated source disclosures. Buttons work by keyboard. The chart labels use the year ending in March. Small nonzero bars have a three-pixel minimum for visibility. Exact amounts remain in the filings.
- style.css adapts the layout to a single column. GitHub Pages serves the root directly.

## Accounting decisions

S1081 occurs twice after date normalization. One entry counts. Conflicting IDs keep the first row with a warning. Revised accounts outrank originals, then latest filing date wins. S1171 replaces S1166, so FY 2021-22 uses ₹41,290,000 revenue and ₹2,980,000 profit. FY 2020-21 has board changes but no accounts. No interpolation.

Multiply lakh values by 100,000 and crore values by 10,000,000 and round to whole rupees. Margin is profit divided by positive revenue. YoY compares consecutive available years with positive prior revenue. A drop over 90% triggers a review flag and suppresses adjacent growth percentages. This heuristic cannot prove a unit error. S1239 stays at ₹891,000. The loan check matches lender and amount only. It cannot establish loan identity or outstanding debt.

## Tests

Run `node --test` on Node 22.12+ for data checks. For browser checks, install Python Playwright, run `python -m playwright install chromium`, start the local server above and run `python tests/browser.py` in another terminal. Screenshots use the system temporary directory.

## Limits

Single-company input with the supplied form names. Unknown forms are excluded with a warning. Dates spanning over 150 years are rejected. Original filings load in batches of 25. No backend or financial predictions.
