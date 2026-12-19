"""Build a portable, offline Login Lens report with the Python standard library."""
import argparse
import base64
import csv
import ipaddress
import json
from datetime import datetime
from pathlib import Path

from detector import DEFAULT_THRESHOLD, WINDOW_MINUTES, Event
from rules import ACCOUNTS, CITIES, MIN_KM, TRAVEL_MINUTES, analyze

HERE = Path(__file__).resolve().parent
WEB = HERE / "web"
CHOICES = (3, 4, 5, 6)
HEADERS = ["timestamp", "account", "ip", "result"]
LIMIT = 5000


def read_events(path):
    """Validate a single UTC date and return its rows in time order."""
    if path.stat().st_size > 1024 * 1024:
        raise ValueError("Choose a CSV up to 1 MiB.")
    events = []
    with path.open(encoding="utf-8-sig", newline="") as stream:
        rows = csv.reader(stream, strict=True)
        header = next(rows, None)
        if header not in (HEADERS, HEADERS + ["city"]):
            raise ValueError("Expected timestamp,account,ip,result and optionally city.")
        for row in rows:
            if not row:
                continue
            try:
                if len(row) != len(header):
                    raise ValueError("Check the number of columns.")
                stamp, account, ip, result, *extra = (s.strip() for s in row)
                city = extra[0] if extra else ""
                time = datetime.strptime(stamp, "%Y-%m-%dT%H:%M:%SZ")
                if len(stamp) != 20 or time.year < 1000:
                    raise ValueError("Use YYYY-MM-DDTHH:MM:SSZ.")
                if "%" in ip:
                    raise ValueError("Remove the IP zone identifier.")
                ip = str(ipaddress.ip_address(ip))
                if result not in ("success", "failure"):
                    raise ValueError("Expected success or failure.")
                if not account or any(len(v) > 60 or any(ord(c) < 32 for c in v)
                                      for v in (account, city)):
                    raise ValueError("Check account and city names (60 characters max).")
                if events and time.date() != events[0].time.date():
                    raise ValueError("Use a single UTC date per report.")
                if len(events) >= LIMIT:
                    raise ValueError(f"Keep the input under {LIMIT + 1} rows.")
                events.append(Event(time, account, ip, result, city))
            except ValueError as error:
                raise ValueError(f"CSV line {rows.line_num}: {error}") from error
    if not events:
        raise ValueError("Add at least one event to the CSV.")
    return sorted(events, key=lambda event: event.time)


def prepare(events, name="sample.csv", demo=True):
    if DEFAULT_THRESHOLD not in CHOICES:
        raise ValueError("Choose 3, 4, 5 or 6 for DEFAULT_THRESHOLD.")
    return {
        "name": name, "demo": demo, "day": events[0].time.date().isoformat(),
        "threshold": DEFAULT_THRESHOLD, "choices": CHOICES,
        "cfg": {"minutes": WINDOW_MINUTES, "accounts": ACCOUNTS, "limit": LIMIT,
                "km": MIN_KM, "travel": TRAVEL_MINUTES, "cities": CITIES},
        "events": [{"time": e.time.strftime("%H:%M:%S"), "account": e.account,
                    "ip": e.ip, "result": e.result, "city": e.city} for e in events],
        "alerts": {n: analyze(events, n) for n in CHOICES},
    }


def render(data):
    """Inline all dependencies so a downloaded copy works without a server."""
    template = (HERE / "template.html").read_text(encoding="utf-8")
    style = (WEB / "style.css").read_text(encoding="utf-8")
    fonts = WEB / "fonts"
    for file in sorted(fonts.glob("*.woff2")):
        encoded = base64.b64encode(file.read_bytes()).decode("ascii")
        style = style.replace(file.name, "data:font/woff2;base64," + encoded)
    for file in sorted(fonts.glob("*.txt")):
        style += "\n/* " + file.read_text(encoding="utf-8") + " */"
    scripts = "\n".join((WEB / name).read_text(encoding="utf-8")
                        for name in ["analysis.js", "map.js", "app.js"])
    safe = json.dumps(data, separators=(",", ":")).replace("<", r"\u003c")
    return (template.replace("/*STYLE*/", style).replace("/*SCRIPTS*/", scripts)
            .replace("<!--DATA-->", safe))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path, nargs="?", help="an anonymized CSV file")
    parser.add_argument("-o", "--output", type=Path)
    args = parser.parse_args()
    path = args.csv or HERE / "sample.csv"
    output = args.output or HERE / ("private-report.html" if args.csv else "index.html")
    if output.suffix.lower() != ".html" or output.resolve() in (path.resolve(), HERE / "template.html"):
        parser.error("Choose a different HTML output file.")
    if args.csv and output.resolve() == HERE / "index.html":
        parser.error("Keep imported data out of the public demo. Choose another HTML filename.")
    try:
        data = prepare(read_events(path), path.name, not args.csv)
        output.write_text(render(data), encoding="utf-8")
    except (OSError, ValueError, csv.Error) as error:
        raise SystemExit(f"Cannot build report: {error}") from error
    print(f"Read {len(data['events'])} events for {data['day']} UTC.")
    for n, matches in data["alerts"].items():
        mark = " (default)" if n == DEFAULT_THRESHOLD else ""
        print(f"Repeat threshold {n}: {len(matches)} alerts across all rules{mark}")
    print(f"Open {output} in a browser. This file contains every input row.")


if __name__ == "__main__":
    main()
