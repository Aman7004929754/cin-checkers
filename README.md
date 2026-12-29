# FileSure CIN & LLPIN Checker

A fast, privacy-first web tool for validating and decoding Indian **Corporate Identity Numbers (CIN)** and **LLP Identification Numbers (LLPIN)** in bulk — built for chartered accountants, lawyers, and business owners.

## Features

- **Bulk validation & decoding:** Paste any list of CINs and LLPINs (one per line) or drag & drop a `.txt` / `.csv` file. Processes thousands of rows locally in milliseconds.
- **Full CIN breakdown:** Decodes listing status (`L`/`U`), 5-digit NIC industry code (with NIC-2004 vs. NIC-2008 edition awareness), state/UT & ROC office (including legacy codes such as `OR`, `UA`, `UR`, `TS`, `CT`, `DN`), year of incorporation, company type (`PTC`, `PLC`, `OPC`, `GOI`, `SGC`, `NPL`, `FTC`, `GAP`, `GAT`, `ULL`, `ULT`, `FLC`, `NPN`), and 6-digit ROC serial number.
- **LLPIN validation:** Strictly validates MCA's `AAA-1234` format and explains why LLPINs do not encode state, year, or listing status.
- **Multi-error diagnostics & OCR suggestions:** Reports *every* error in an invalid identifier simultaneously, catches OCR lookalikes (`O`↔`0`, `I`/`L`↔`1`), missing/wrong LLPIN hyphens (en-dash, space, missing), internal spaces, and mistakenly pasted GSTIN, PAN, FCRN, or DIN values — with one-click fixes.
- **Companies Act cross-field checks:**
  - Flags One Person Companies (`OPC`) dated before 2014 (Companies Act, 2013 effective 1 April 2014).
  - Flags Listed `OPC`s (not permitted under the Companies Act, 2013).
  - Warns on unusual Listed Private (`PTC`/`ULT`) and Listed Section 8 (`NPL`/`NPN`) combinations.
- **Responsive & built for large lists:** Desktop sortable table + mobile stacked cards, interactive color-coded character anatomy, duplicate detection, search & status filters, pagination, and formula-injection-safe CSV / Excel TSV / JSON export.
- **100% client-side:** Confidential audit and client lists never leave the browser.

## Tech Stack

- React 18 + TypeScript + Vite
- Tailwind CSS v4
- Vitest for unit & performance testing
- Zero backend required — static build deploys directly to Vercel, Netlify, or GitHub Pages.

## Local Development

```bash
npm install
npm run dev
```

## Tests & Build

```bash
npm test
npm run build
```

## Note on Live Verification

This tool performs **structural format validation** based on official MCA CIN/LLPIN rules. It does not query MCA21 live to confirm whether a company is active or struck off. Verify official master data, directors, and filings at [filesure.in](https://filesure.in) or on the MCA portal.
