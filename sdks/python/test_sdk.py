"""Offline unit tests for the Thabit Labs zero-dependency Python SDK."""

from __future__ import annotations

import io
import json
import sys
import unittest
import urllib.error
import urllib.parse
from pathlib import Path
from unittest.mock import patch

SDK_DIR = Path(__file__).resolve().parent
if str(SDK_DIR) not in sys.path:
    sys.path.insert(0, str(SDK_DIR))

from thabitlabs import ThabitAPIError, ThabitClient  # noqa: E402


class _FakeHTTPResponse:
    def __init__(self, payload: dict) -> None:
        self._bytes = json.dumps(payload).encode("utf-8")

    def read(self) -> bytes:
        return self._bytes

    def __enter__(self) -> "_FakeHTTPResponse":
        return self

    def __exit__(self, exc_type, exc, tb) -> None:
        return None


class ThabitClientTests(unittest.TestCase):
    def _mock_urlopen(self, payload: dict):
        captured: dict = {}

        def fake_urlopen(req, timeout=None):
            captured["url"] = req.full_url
            captured["method"] = req.get_method()
            captured["headers"] = {k.lower(): v for k, v in req.header_items()}
            captured["timeout"] = timeout
            return _FakeHTTPResponse(payload)

        return fake_urlopen, captured

    def test_health_request_and_response(self) -> None:
        fake, captured = self._mock_urlopen({"status": "ok", "api_version": "1.1.0"})
        client = ThabitClient(base_url="https://thabitlabs.com/", timeout=12)
        with patch("urllib.request.urlopen", side_effect=fake):
            res = client.health()

        self.assertEqual(res["status"], "ok")
        self.assertEqual(captured["url"], "https://thabitlabs.com/api/v1/health")
        self.assertEqual(captured["method"], "GET")
        self.assertEqual(captured["headers"].get("accept"), "application/json")
        self.assertNotIn("x-api-key", captured["headers"])
        self.assertEqual(captured["timeout"], 12)

    def test_cbam_query_encoding_and_api_key_header(self) -> None:
        fake, captured = self._mock_urlopen({"meta": {"total_matches": 61}, "data": []})
        client = ThabitClient(api_key="tl_pro_live_123")
        with patch("urllib.request.urlopen", side_effect=fake):
            res = client.cbam(
                q="7214 20",
                sector="iron & steel",
                egypt_only=True,
                year=2030,
                tonnes=10000,
                ets_eur=85,
                limit=50,
            )

        self.assertEqual(res["meta"]["total_matches"], 61)
        parsed = urllib.parse.urlparse(captured["url"])
        qs = urllib.parse.parse_qs(parsed.query)
        self.assertEqual(parsed.path, "/api/v1/cbam")
        self.assertEqual(qs["q"], ["7214 20"])
        self.assertEqual(qs["sector"], ["iron & steel"])
        self.assertEqual(qs["egypt_only"], ["true"])
        self.assertEqual(qs["year"], ["2030"])
        self.assertEqual(qs["tonnes"], ["10000"])
        self.assertEqual(qs["ets_eur"], ["85"])
        self.assertEqual(qs["limit"], ["50"])
        self.assertEqual(captured["headers"].get("x-api-key"), "tl_pro_live_123")

    def test_cbam_calc_schedule_request(self) -> None:
        fake, captured = self._mock_urlopen(
            {
                "status": "ok",
                "meta": {"cumulative_2026_2034_default_eur": 1599426.35},
                "schedule": [{"year": 2026}],
            }
        )
        client = ThabitClient()
        with patch("urllib.request.urlopen", side_effect=fake):
            res = client.cbam_calc(cn="72142000", tonnes=10000, ets_eur=75)

        parsed = urllib.parse.urlparse(captured["url"])
        qs = urllib.parse.parse_qs(parsed.query)
        self.assertEqual(parsed.path, "/api/v1/cbam-calc")
        self.assertEqual(qs, {"cn": ["72142000"], "tonnes": ["10000"], "ets_eur": ["75"]})
        self.assertEqual(res["meta"]["cumulative_2026_2034_default_eur"], 1599426.35)

    def test_grid_factor_omits_empty_filters(self) -> None:
        fake, captured = self._mock_urlopen(
            {"meta": {"total_matches": 1}, "data": [{"g_per_kwh": 380.86}]}
        )
        client = ThabitClient()
        with patch("urllib.request.urlopen", side_effect=fake):
            res = client.grid_factor(
                series_id="eehc_printed_2024_25",
                source="eehc",
                period="2024/25",
                boundary="",
            )

        parsed = urllib.parse.urlparse(captured["url"])
        qs = urllib.parse.parse_qs(parsed.query)
        self.assertEqual(parsed.path, "/api/v1/grid-factor")
        self.assertEqual(qs["series_id"], ["eehc_printed_2024_25"])
        self.assertEqual(qs["source"], ["eehc"])
        self.assertEqual(qs["period"], ["2024/25"])
        self.assertNotIn("boundary", qs)
        self.assertEqual(res["data"][0]["g_per_kwh"], 380.86)

    def test_regulations_utf8_query_encoding(self) -> None:
        fake, captured = self._mock_urlopen({"meta": {"returned": 3}, "data": [{"id": "reg-1"}]})
        client = ThabitClient()
        with patch("urllib.request.urlopen", side_effect=fake):
            res = client.regulations(q="اتفاقية", year=2025, limit=10)

        parsed = urllib.parse.urlparse(captured["url"])
        qs = urllib.parse.parse_qs(parsed.query)
        self.assertEqual(parsed.path, "/api/v1/regulations")
        self.assertEqual(qs["q"], ["اتفاقية"])
        self.assertEqual(qs["year"], ["2025"])
        self.assertEqual(qs["limit"], ["10"])
        self.assertEqual(res["meta"]["returned"], 3)

    def test_http_error_raises_thabit_api_error(self) -> None:
        err_body = json.dumps({"error": "Invalid X-API-Key."}).encode("utf-8")
        http_err = urllib.error.HTTPError(
            url="https://thabitlabs.com/api/v1/cbam",
            code=401,
            msg="Unauthorized",
            hdrs={},
            fp=io.BytesIO(err_body),
        )
        client = ThabitClient(api_key="bad_key")
        with patch("urllib.request.urlopen", side_effect=http_err):
            with self.assertRaises(ThabitAPIError) as ctx:
                client.cbam()

        self.assertEqual(ctx.exception.status_code, 401)
        self.assertIn("Invalid X-API-Key", str(ctx.exception))
        self.assertEqual(ctx.exception.payload, {"error": "Invalid X-API-Key."})


if __name__ == "__main__":
    unittest.main()
