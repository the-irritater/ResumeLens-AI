# ResumeLens AI • Beta 0.1

A local skill checker for students comparing an English CV with one job description. Open **dist/index.html** in a current Chromium browser. Choose **Load example**, then **Compare skills**. Expand a skill to see its context. Use **Print / Save PDF** to keep a report. Expanded evidence can include personal text. Close it before sharing.

## Quick start

Download the repository ZIP and extract it. Open `dist/index.html` in your browser. The example uses synthetic data. Files are processed on your device.

| Directory | Purpose |
| --- | --- |
| web | Browser interface and matching rules |
| dist | Self-contained HTML build |
| tests | Unit tests and diagnostic examples |
| pilot | Separate Python experiments |
| docs | Test results and pilot feedback guide |

## Build and verify

The self-contained build is included. Node 22 or 24 is needed only for development.

```sh
npm ci --ignore-scripts --omit=optional
npm test
node tests/diagnostic.mjs
npm run build
```

The web matcher in web/matcher.mjs checks a curated vocabulary with aliases, boundaries and simple context rules. Coverage is the percentage of distinct recognised JD skills also detected in the CV. We count alternatives and preferred skills individually. Requirements outside the vocabulary are ignored. The result is unsuitable for applicant screening, eligibility decisions or predicting selection. Inspect the context before editing a CV.

The page processes text locally, with no backend, analytics or application storage. File support covers text PDFs up to 15 pages, ordinary DOCX and TXT up to 5 MB. No OCR. Review extracted text, particularly multi-column PDFs. Use trusted files. Browser extensions, browser restore features and printed files are outside the app's control. PDF.js and fflate notices are embedded in the build.

## Separate Python experiments

Use Python 3.12 in a virtual environment. From pilot/ run the following.

```sh
python -m pip install -r requirements.txt
python regression.py
python challenge.py
python evaluate.py challenge.csv
python bench.py
```

The Python baseline and candidate derive from the-irritater/ai-resume-builder. They are separate from the browser engine. The optional sentence-transformer path requires separate model installation and was not validated. Tests use semantic matching off or a mock. The synthetic benchmark recreates its own data. Keep real CVs out of Git.

## Release

Read docs/Testing.md and docs/Beta.md. For a static preview, serve only dist/ as the web root. For local testing use python -m http.server 8000 --bind 127.0.0.1 --directory dist. Check the workflow result before sharing. No public deployment, paid feature, account system or email integration is configured.
