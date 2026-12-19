"""Run with python -m unittest -v inside the project folder."""

import json
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path

from detector import Event, find_alerts
from report import HERE, prepare, read_events, render


def attempt(second, result="failure", account="demo", ip="192.0.2.1"):
    """Create one fictional sign-in, measured in seconds after 09:00 UTC."""
    start = datetime(2026, 12, 18, 9, 0)
    return Event(start + timedelta(seconds=second), account, ip, result)


class DetectorTests(unittest.TestCase):
    def test_exactly_ten_minutes_counts(self):
        events = [attempt(0), attempt(30), attempt(90), attempt(600)]
        self.assertEqual(len(find_alerts(events, 4)), 1)

    def test_ten_minutes_and_one_second_is_too_late(self):
        events = [attempt(0), attempt(30), attempt(90), attempt(601)]
        self.assertEqual(find_alerts(events, 4), [])

    def test_sliding_window_drops_only_the_oldest_failure(self):
        events = [attempt(s) for s in (0, 300, 420, 601, 630)]
        alert, = find_alerts(events, 4)
        self.assertEqual(alert.failures, events[1:])

    def test_an_early_success_resets_the_count(self):
        events = [attempt(0), attempt(10), attempt(20, "success"), attempt(30)]
        self.assertEqual(find_alerts(events, 3), [])

    def test_same_account_different_ips(self):
        events = [attempt(0), attempt(20), attempt(30, ip="192.0.2.2")]
        self.assertEqual(find_alerts(events, 3), [])

    def test_different_accounts_same_ip(self):
        events = [attempt(0), attempt(20), attempt(30, account="another")]
        self.assertEqual(find_alerts(events, 3), [])

    def test_extra_failures_and_success_belong_to_one_alert(self):
        events = [attempt(s) for s in (0, 10, 20, 30, 40)]
        success = attempt(50, "success")
        alert, = find_alerts(events + [success, attempt(60)], 3)
        self.assertEqual(alert.failures, events)
        self.assertEqual(alert.success, success)

    def test_late_success_is_unrelated(self):
        events = [attempt(0), attempt(1), attempt(2), attempt(603, "success")]
        alert, = find_alerts(events, 3)
        self.assertIsNone(alert.success)

    def test_gap_starts_a_new_alert_even_with_unsorted_input(self):
        events = [attempt(s) for s in (0, 10, 20, 900, 910, 920)]
        newer, older = find_alerts(reversed(events), 3)
        self.assertEqual(older.failures, events[:3])
        self.assertEqual(newer.failures, events[3:])

    def test_reject_invalid_threshold(self):
        with self.assertRaises(ValueError):
            find_alerts([], 0)


class ReportTests(unittest.TestCase):
    def test_sample_alert_counts(self):
        events = read_events(HERE / "sample.csv")
        self.assertEqual(len(events), 156)
        self.assertEqual(sum(e.result == "failure" for e in events), 36)
        cases = prepare(events)["alerts"]
        counts = {n: len(matches) for n, matches in cases.items()}
        self.assertEqual(counts, {3: 7, 4: 6, 5: 4, 6: 3})

    def test_invalid_csv_rows_explain_the_line(self):
        header = "timestamp,account,ip,result\n"
        first = "2026-12-18T09:00:01Z,demo,192.0.2.1,failure\n"
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "example.csv"
            replacements = [
                ("failure", "unknown"),
                ("192.0.2.1", "192.0.2.345"),
                ("2026-12-18", "2026-12-19"),
                ("demo", ""),
            ]
            for field, invalid in replacements:
                with self.subTest(value=invalid):
                    path.write_text(header + first + first.replace(field, invalid), encoding="utf-8")
                    with self.assertRaisesRegex(ValueError, "CSV line 3"):
                        read_events(path)

    def test_account_text_survives_the_html_export(self):
        name = "demo<test>"
        html = render(prepare([attempt(0, account=name)]))
        self.assertNotIn(name, html)
        payload = html.split('id="report">', 1)[1].split("</script>", 1)[0]
        self.assertEqual(json.loads(payload)["events"][0]["account"], name)


if __name__ == "__main__":
    unittest.main()
