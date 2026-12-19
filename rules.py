"""Three rules for investigating a batch of sign-in events."""

import json
from collections import Counter, defaultdict, deque
from datetime import timedelta
from math import asin, cos, radians, sin, sqrt
from pathlib import Path

from detector import WINDOW_MINUTES, find_alerts

CITIES = json.loads(Path(__file__).with_name("cities.json").read_text(encoding="utf-8"))
ACCOUNTS = 4
TRAVEL_MINUTES = 30
MIN_KM = 500


def distance_km(start, end):
    """Great-circle distance between two approximate city centers."""
    lat1, lon1 = map(radians, CITIES[start])
    lat2, lon2 = map(radians, CITIES[end])
    a = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin((lon2 - lon1) / 2) ** 2
    return int(12742 * asin(sqrt(min(1, a))) + 0.5)


def location_changes(events):
    """Compare adjacent successes. A missing city breaks the comparison."""
    previous = {}
    for i, event in enumerate(events):
        if event.result != 'success':
            continue
        last = previous.get(event.account)
        previous[event.account] = i
        if last is None:
            continue
        earlier = events[last]
        if event.time - earlier.time > timedelta(minutes=TRAVEL_MINUTES):
            continue
        if earlier.city in CITIES and event.city in CITIES:
            km = distance_km(earlier.city, event.city)
            if km >= MIN_KM:
                yield dict(kind="travel", risk="High", ids=[last, i], trigger=i, km=km)


def shared_sources(events):
    """Count distinct failed accounts per IP in a sliding time window."""
    groups = defaultdict(list)
    for i, event in enumerate(events):
        if event.result == 'failure':
            groups[event.ip].append(i)

    window = timedelta(minutes=WINDOW_MINUTES)
    for indexes in groups.values():
        recent = deque()
        counts = Counter()
        case = None
        for i in indexes:
            now = events[i].time
            if case:
                if now - events[case["ids"][-1]].time <= window:
                    case["ids"].append(i)
                    continue
                yield case
                case = None
            while recent and now - events[recent[0]].time > window:
                expired = events[recent.popleft()].account
                counts[expired] -= 1
                if not counts[expired]:
                    del counts[expired]
            recent.append(i)
            counts[events[i].account] += 1
            if len(counts) >= ACCOUNTS:
                case = dict(kind="shared", risk="Medium", ids=list(recent), trigger=i)
                counts.clear()
                recent.clear()
        if case:
            yield case


def analyze(events, threshold):
    """Return the evidence row numbers for a chronological list of events."""
    index = {id(e): i for i, e in enumerate(events)}
    cases = list(location_changes(events)) + list(shared_sources(events))
    for alert in find_alerts(events, threshold):
        ids = [index[id(event)] for event in alert.failures]
        trigger = ids[threshold - 1]
        risk = "Medium" if len(ids) >= 5 else "Low"
        kind = "repeat"
        if alert.success:
            ids.append(index[id(alert.success)])
            risk, kind = "High", "recovery"
        cases.append(dict(kind=kind, risk=risk, ids=ids, trigger=trigger))
    return sorted(cases, key=lambda case: (-case["ids"][-1], case["kind"]))
