from dataclasses import replace
import unittest
from test_detector import attempt
from rules import analyze


def login(second, city):
    return replace(attempt(second, "success"), city=city)


class RuleTests(unittest.TestCase):
    def test_exact_location_window(self):
        alerts = analyze([login(0, 'Prishtina'), login(1800, 'New York')], 4)
        self.assertEqual(alerts[0]['km'], 7443)
        self.assertEqual(alerts[0]['risk'], 'High')

    def test_location_outside_window(self):
        self.assertFalse(analyze([login(0, 'Prishtina'), login(1801, 'New York')], 4))

    def test_unknown_city_breaks_comparison(self):
        self.assertFalse(analyze([login(0, 'Paris'), login(1, ''), login(2, 'New York')], 4))

    def test_nearby_cities(self):
        self.assertFalse(analyze([login(0, 'Prishtina'), login(1, 'Skopje')], 4))

    def test_shared_source_requires_distinct_accounts(self):
        events = [attempt(i, account=a) for i, a in enumerate('abbc')]
        self.assertFalse(analyze(events, 4))
        alert, = analyze(events+[attempt(600, account='d'), attempt(601, account='e')], 4)
        self.assertEqual(alert['kind'], 'shared')
        self.assertEqual(alert['trigger'], 4)
        self.assertEqual(alert['ids'], list(range(6)))

    def test_shared_window_expires(self):
        events = [attempt(i, account=a) for i, a in enumerate('abc')]
        self.assertFalse(analyze(events+[attempt(601, account='d')], 4))

    def test_success_after_failures(self):
        events = [attempt(i) for i in range(4)] + [attempt(10,'success')]
        case, = analyze(events, 4)
        self.assertEqual((case['risk'],case['kind']),('High','recovery'))
