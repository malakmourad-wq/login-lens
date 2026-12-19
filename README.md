# Login Lens

**Can the same person sign in from Prishtina and New York nine minutes apart?** Login Lens turns a day of sign-in records into a queue of cases to investigate. Select a case to see its evidence, review the timeline and write down how you would verify what happened.

[Open the demo on GitHub Pages](https://malakmourad-wq.github.io/login-lens/) · [Read the Python walkthrough](WALKTHROUGH.md)

## Try an investigation

Open the downloaded `index.html` in Chrome. Everything runs offline. The included example has 156 fictional sign-ins, 36 failures and six alerts under the default rules.

1. Open **Rapid location change**. Compare the two successful events for `era.p`. They are nine minutes apart, with reported cities about 7,443 km apart. A VPN is one possible explanation.
2. Choose **Review alert**, select **In review** and record what evidence you would request. Use **Export report** to save the notes as text or print to PDF before leaving the page.
3. Under **Rules**, change the repeat threshold from four to five. Which two alerts disappear? Look up the accounts in **Event log** to check your reasoning.

## Why an alert appears

| Rule | Trigger | Priority |
| --- | --- | --- |
| Repeated failures | Four failures for one account and IP in ten minutes by default | Low for up to four, Medium for five or more, High if followed by success |
| Multiple accounts, one IP | Four distinct accounts fail from one IP in ten minutes | Medium |
| Rapid location change | Two consecutive successes for one account at least 500 km apart in at most 30 minutes | High |

The repeat rule keeps only recent failures. A success resets that account and IP pair. Once triggered, a sequence stays together until a success or a gap over ten minutes. The shared-IP rule groups further failures until a gap over ten minutes. Each rule runs independently. Several alerts may cite the same event.

Risk indicates review priority. A shared network, a retry or a VPN can explain an alert. The dotted map shows an approximate connection between supplied city labels. The tool has no IP location service and cannot confirm physical travel or identify the person who signed in.

## Run locally

Use Python 3.10 or newer. The Python code uses only the standard library. In the project folder on Windows, run

```powershell
py report.py
py -m unittest -v
```

On Linux, macOS or Codespaces, replace `py` with `python3`. The first command generates `index.html`. The second runs the test suite. If you have Node.js 18 or newer, run `node tests/parity.js` to compare browser results with Python across all four thresholds.

## Use another dataset

Choose **Import CSV** to open or paste anonymized data locally. Use UTF-8 and a single UTC date, up to 5,000 events or 1 MiB. The last column is optional. Names in [cities.json](cities.json) match exactly. Unknown cities skip the comparison and break the location sequence.

```csv
timestamp,account,ip,result,city
2026-12-18T10:39:12Z,era.p,198.51.100.40,success,Prishtina
2026-12-18T10:48:12Z,era.p,192.0.2.83,success,New York
```

For a Python-generated local report, place the file under `private/` and run `py report.py private/example.csv`. It writes `private-report.html` with every input row embedded. Keep private data and exported reports out of public repositories. Only use fictional data for the published sample.

## Project structure

- [detector.py](detector.py) maintains the ten-minute window for each account and IP.
- [rules.py](rules.py) links evidence, counts distinct accounts and estimates distances.
- [report.py](report.py) parses the CSV, computes the demo alerts and builds the portable HTML file.
- [web/analysis.js](web/analysis.js) runs the same rules for files imported directly in a browser.
- [web/app.js](web/app.js) manages filters, reviews and report exports. Notes stay in memory for the current tab only.
- [web/map.js](web/map.js) draws a schematic atlas with Canvas. [web/style.css](web/style.css) contains the responsive layout.

The page includes Inter, Space Grotesk and DM Mono with their [SIL Open Font licenses](web/fonts/).
