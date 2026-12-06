import json
import os
import tempfile
import unittest
import urllib.error
from datetime import datetime, timezone
from unittest import mock

import fetch_fires
from fetch_fires import build_payload, merge_duplicates, parse_firms_csv

HEADER = "latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,version,bright_ti5,frp,daynight\n"
CSV = HEADER + (
    "17.19273,105.24742,330.08,0.38,0.36,2026-12-04,0529,N20,nominal,2.0NRT,295.1,3.56,D\n"
    "18.80000,98.95000,340.00,0.40,0.40,2026-12-05,54,N21,high,2.0NRT,296.0,9.10,N\n"
    "18.70000,99.00000,300.00,0.40,0.40,2026-12-05,0130,N21,low,2.0NRT,290.0,0.50,N\n"
    "-10.28648,150.22809,330.08,0.38,0.36,2026-12-04,0338,N20,nominal,2.0NRT,295.1,1.87,D\n"
    ",98.9,330.0,0.4,0.4,2026-12-05,0200,N20,nominal,2.0NRT,295.0,1.0,N\n"
)


class MergeTest(unittest.TestCase):
    def test_same_fire_seen_by_two_satellites_is_kept_once(self):
        newer = {"lat": 18.8, "lon": 98.95, "t": "2026-12-05T06:40:00Z", "c": "high"}
        older = {"lat": 18.803, "lon": 98.952, "t": "2026-12-05T05:50:00Z", "c": "nominal"}
        self.assertEqual(merge_duplicates([older, newer]), [newer])

    def test_far_apart_or_hours_apart_stay_separate(self):
        a = {"lat": 18.8, "lon": 98.95, "t": "2026-12-05T06:40:00Z", "c": "high"}
        far = {"lat": 18.82, "lon": 98.95, "t": "2026-12-05T06:40:00Z", "c": "high"}  # ~2.2 km
        later = {"lat": 18.8, "lon": 98.95, "t": "2026-12-05T18:30:00Z", "c": "high"}
        self.assertEqual(len(merge_duplicates([a, far, later])), 3)


class ParseTest(unittest.TestCase):
    def test_keeps_nominal_and_high_inside_the_box(self):
        self.assertEqual(parse_firms_csv(CSV), [
            {"lat": 17.1927, "lon": 105.2474, "t": "2026-12-04T05:29:00Z", "c": "nominal"},
            {"lat": 18.8, "lon": 98.95, "t": "2026-12-05T00:54:00Z", "c": "high"},
        ])

    def test_short_confidence_labels_are_normalised(self):
        rows = HEADER + (
            "18.8,98.95,340.0,0.4,0.4,2026-12-05,0054,N21,n,2.0NRT,296.0,9.1,N\n"
            "18.9,99.05,340.0,0.4,0.4,2026-12-05,0100,N21,h,2.0NRT,296.0,9.1,N\n"
            "19.0,99.15,340.0,0.4,0.4,2026-12-05,0110,N21,l,2.0NRT,296.0,9.1,N\n"
        )
        self.assertEqual([f["c"] for f in parse_firms_csv(rows)], ["nominal", "high"])

    def test_only_unknown_confidence_labels_raise(self):
        rows = HEADER + (
            "18.8,98.95,340.0,0.4,0.4,2026-12-05,0054,N21,weird,2.0NRT,296.0,9.1,N\n"
            "18.9,99.05,340.0,0.4,0.4,2026-12-05,0100,N21,,2.0NRT,296.0,9.1,N\n"
        )
        with self.assertRaises(ValueError):
            parse_firms_csv(rows)

    def test_header_only_file_counts_as_an_outage(self):
        with self.assertRaises(ValueError):
            parse_firms_csv(HEADER)

    def test_rejects_html_error_pages(self):
        with self.assertRaises(ValueError):
            parse_firms_csv("<html><body>Service unavailable</body></html>")


    def test_raises_when_no_row_can_be_parsed(self):
        bad_time = HEADER + (
            "18.8,98.95,340.0,0.4,0.4,2026-12-05,xx,N21,nominal,2.0NRT,296.0,9.1,N\n"
            "18.9,99.05,340.0,0.4,0.4,2026-12-05,xx,N21,nominal,2.0NRT,296.0,9.1,N\n"
        )
        with self.assertRaises(ValueError):
            parse_firms_csv(bad_time)

        one_bad_date = HEADER + (
            "18.8,98.95,340.0,0.4,0.4,2026-12-05,0054,N21,nominal,2.0NRT,296.0,9.1,N\n"
            "18.9,99.05,340.0,0.4,0.4,not-a-date,0100,N21,nominal,2.0NRT,296.0,9.1,N\n"
        )
        self.assertEqual(len(parse_firms_csv(one_bad_date)), 1)

        outside_only = HEADER + (
            "-10.28648,150.22809,330.08,0.38,0.36,2026-12-04,0338,N20,nominal,2.0NRT,295.1,1.87,D\n"
        )
        self.assertEqual(parse_firms_csv(outside_only), [])


class PayloadTest(unittest.TestCase):
    def test_counts_sources_and_marks_failures(self):
        fire = {"lat": 18.8, "lon": 98.95, "t": "2026-12-05T00:54:00Z", "c": "high"}
        payload = build_payload([("NOAA-20 VIIRS", [fire]), ("NOAA-21 VIIRS", None)],
                                datetime(2026, 12, 5, 11, 50, tzinfo=timezone.utc))
        self.assertEqual(payload, {
            "fetchedAt": "2026-12-05T11:50:00Z",
            "sources": [{"name": "NOAA-20 VIIRS", "ok": True, "count": 1},
                        {"name": "NOAA-21 VIIRS", "ok": False, "count": 0}],
            "fires": [fire],
        })


class MainTest(unittest.TestCase):
    def test_writes_json_when_a_source_works(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "data", "fires.json")
            with mock.patch.object(fetch_fires, "fetch_text", return_value=CSV):
                self.assertEqual(fetch_fires.main(["fetch_fires.py", out]), 0)
            with open(out, encoding="utf-8") as f:
                self.assertEqual(len(json.load(f)["fires"]), 2)  # each source sent the same 2 fires; duplicates merge

    def test_keeps_the_old_file_when_every_source_fails(self):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "fires.json")
            with open(out, "w", encoding="utf-8") as f:
                f.write('{"old": true}')
            with mock.patch.object(fetch_fires, "fetch_text", side_effect=urllib.error.URLError("down")):
                self.assertEqual(fetch_fires.main(["fetch_fires.py", out]), 1)
            with open(out, encoding="utf-8") as f:
                self.assertEqual(f.read(), '{"old": true}')


if __name__ == "__main__":
    unittest.main()
