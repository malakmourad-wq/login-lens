"""The detection rule for Login Lens. Start here to learn how it works."""

from collections import defaultdict, deque
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import List, Optional

# First exercise: change 4 to 5, save, then run python report.py again.
DEFAULT_THRESHOLD = 4
WINDOW_MINUTES = 10


@dataclass(frozen=True)
class Event:
    time: datetime
    account: str
    ip: str
    result: str
    city: str = ""


@dataclass
class Alert:
    failures: List[Event]
    success: Optional[Event] = None


def find_alerts(events, threshold=DEFAULT_THRESHOLD):
    """Find clusters of failures for one account at one IP address."""
    if threshold < 1:
        raise ValueError("The threshold must be positive.")
    window = timedelta(minutes=WINDOW_MINUTES)
    groups = defaultdict(list)
    alerts = []

    # Separate accounts and IPs so unrelated attempts never add up.
    for event in sorted(events, key=lambda e: e.time):
        groups[(event.account, event.ip)].append(event)

    for history in groups.values():
        recent = deque()
        active = None

        for event in history:
            # A quiet period ends the current alert.
            if active and event.time - active.failures[-1].time > window:
                active = None

            # A success closes the sequence. Record it if an alert was open.
            if event.result == "success":
                if active:
                    active.success = event
                active = None
                recent.clear()
                continue

            if event.result != "failure":
                raise ValueError("Expected success or failure.")

            # More failures in the same sequence belong to one alert.
            if active:
                active.failures.append(event)
                continue

            # Keep only failures from the last ten minutes, including the boundary.
            while recent and event.time - recent[0].time > window:
                recent.popleft()
            recent.append(event)

            if len(recent) >= threshold:
                active = Alert(list(recent))
                alerts.append(active)
                recent.clear()

    return sorted(alerts, key=lambda a: a.failures[threshold - 1].time, reverse=True)
