# Follow one alert from a CSV to the screen

Start with a copy of the project. You can follow the files in GitHub or open the extracted folder in VS Code.

## 1. Read two events

Open **sample.csv**, press Ctrl+F and search for **era.p**. The account had two successes, at 10:39:12 UTC in Prishtina and at 10:48:12 UTC in New York. Each line contains the time, account, IP address, result and city. The cities were supplied as fictional examples.

## 2. Turn text into Python objects

Open **report.py** and search for `def read_events`. Python reads the columns, checks their values, converts each timestamp to a datetime and creates an Event object. It sorts the events so the earlier sign-in comes first. Look at the Event definition at the top of **detector.py** to see the fields.

## 3. Compare successes

Find `location_changes` in **rules.py**. A dictionary named `previous` stores the last successful row number for each account. The first time Python sees era.p, it remembers the row. The next time it sees era.p, it retrieves the earlier row. Events for other people do not get in the way.

Subtracting the timestamps gives nine minutes. That fits the 30-minute window. The function `distance_km` uses approximate coordinates in **cities.json** to estimate the distance along the surface of the Earth. About 7,443 km exceeds 500 km, so Python yields an alert with both row numbers. Review both records before drawing conclusions.

## 4. Count failures separately

Find `find_alerts` in **detector.py**. A pair like `('nora.v', '198.51.100.24')` gets its own history. A deque is a list that makes it easy to remove the oldest item from the front.

For each failure Python discards old entries, adds the current one, then checks `len(recent) >= threshold`. Nora's fourth failure is only 3 minutes and 24 seconds after the first. A threshold of four catches this sequence. A threshold of five leaves it out. The original rows remain in the log.

The third rule, `shared_sources` in **rules.py**, groups failures by IP alone and counts distinct accounts. It can catch a pattern where each user only fails once.

## 5. Build the website

Run `py report.py` in the project folder on Windows, or `python3 report.py` in Codespaces. The function `prepare` computes all four threshold settings. Then `render` inserts those results, the styles, fonts and scripts into **template.html** and saves the finished **index.html**.

Chrome reads HTML for structure, CSS for appearance and JavaScript for interaction. Clicking an alert selects its evidence. The Canvas drawing in **web/map.js** connects the two supplied cities. A fresh browser CSV import uses **web/analysis.js** because the offline page has no Python server.

## 6. Make a change you can explain

In **detector.py** change `DEFAULT_THRESHOLD = 4` to `DEFAULT_THRESHOLD = 5`. Save, rebuild, then open or refresh the **index.html** you just generated. Expect four alerts instead of six. Search for **ben.m** and **nora.v** in Event log. Both have four failures. The location alert remains because it uses a separate rule.

Run `py -m unittest -v` to check the detector. Restore the original setting and rebuild when finished. As a portfolio exercise, write your own short case note explaining why the location alert needs follow-up and which fact would change your assessment.
