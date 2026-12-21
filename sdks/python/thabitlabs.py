"""Official zero-dependency Python 3.9+ client for the Thabit Labs Edge REST API.

Uses only the Python standard library (urllib.request, urllib.parse, urllib.error, json).
Documentation: https://thabitlabs.com/docs
OpenAPI 3.1:   https://thabitlabs.com/api/v1/openapi.json
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Optional, Union

DEFAULT_BASE_URL = "https://thabitlabs.com"
SDK_USER_AGENT = "thabitlabs-python/1.2.0"


class ThabitAPIError(Exception):
    """Raised when the Thabit Labs API returns a non-2xx HTTP status or invalid JSON."""

    def __init__(
        self,
        message: str,
        *,
        status_code: Optional[int] = None,
        url: str = "",
        payload: Any = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.url = url
        self.payload = payload


class ThabitClient:
    """Zero-dependency HTTP client for the Thabit Labs Edge REST API v1.2.

    Parameters
    ----------
    base_url:
        API origin URL. Defaults to ``https://thabitlabs.com``.
    api_key:
        Optional commercial Pro key sent in the ``X-API-Key`` header.
        Omit for the free Open-Core tier (up to 25 rows per request).
    timeout:
        Socket timeout in seconds for each HTTP request. Defaults to 15.
    """

    def __init__(
        self,
        base_url: str = DEFAULT_BASE_URL,
        api_key: Optional[str] = None,
        timeout: float = 15,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key.strip() if isinstance(api_key, str) and api_key.strip() else None
        self.timeout = timeout

    def _request(
        self,
        path: str,
        params: Optional[dict[str, Any]] = None,
    ) -> dict[str, Any]:
        clean_params: list[tuple[str, str]] = []
        if params:
            for key, val in params.items():
                if val is None or val == "":
                    continue
                clean_params.append((key, str(val)))

        query = urllib.parse.urlencode(clean_params)
        url = f"{self.base_url}{path}"
        if query:
            url = f"{url}?{query}"

        headers = {
            "Accept": "application/json",
            "User-Agent": SDK_USER_AGENT,
        }
        if self.api_key:
            headers["X-API-Key"] = self.api_key

        req = urllib.request.Request(url, headers=headers, method="GET")
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                raw = resp.read().decode("utf-8")
        except urllib.error.HTTPError as exc:
            body_text = ""
            payload: Any = None
            try:
                body_text = exc.read().decode("utf-8", errors="replace")
                payload = json.loads(body_text) if body_text else None
            except Exception:
                payload = body_text or None
            detail = (
                payload.get("error")
                if isinstance(payload, dict) and payload.get("error")
                else f"HTTP {exc.code}: {exc.reason}"
            )
            raise ThabitAPIError(
                str(detail),
                status_code=exc.code,
                url=url,
                payload=payload,
            ) from exc

        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ThabitAPIError(
                "Invalid JSON response from Thabit Labs API.",
                status_code=None,
                url=url,
                payload=raw,
            ) from exc
        return parsed

    def health(self) -> dict[str, Any]:
        """Return edge runtime status, API version, tier, and compiled record counts."""
        return self._request("/api/v1/health")

    def cbam(
        self,
        q: str = "",
        sector: str = "",
        egypt_only: bool = False,
        year: int = 2026,
        tonnes: float = 0,
        ets_eur: float = 75,
        limit: int = 25,
    ) -> dict[str, Any]:
        """Query 260 EU CBAM CN codes and calculate EUR liability for a target year."""
        params: dict[str, Any] = {
            "q": q.strip(),
            "sector": sector.strip(),
            "year": year,
            "ets_eur": ets_eur,
            "limit": limit,
        }
        if egypt_only:
            params["egypt_only"] = "true"
        if tonnes and tonnes > 0:
            params["tonnes"] = tonnes
        return self._request("/api/v1/cbam", params=params)

    def cbam_calc(
        self,
        cn: str = "72142000",
        tonnes: float = 10000,
        ets_eur: float = 75,
        actual_intensity: Optional[float] = None,
    ) -> dict[str, Any]:
        """Compute the 9-year (2026 to 2034) EU CBAM EUR schedule, EU ETS scenarios, and intensity comparison at fixed default allocation."""
        params: dict[str, Any] = {
            "cn": str(cn).strip(),
            "tonnes": tonnes,
            "ets_eur": ets_eur,
        }
        if actual_intensity is not None:
            params["actual_intensity"] = actual_intensity
        return self._request("/api/v1/cbam-calc", params=params)

    def grid_factor(
        self,
        series_id: str = "",
        source: str = "",
        period: str = "",
        boundary: str = "",
    ) -> dict[str, Any]:
        """Retrieve reconciled Egypt electricity grid emission factor series."""
        params: dict[str, Any] = {
            "series_id": series_id.strip(),
            "source": source.strip(),
            "period": period.strip(),
            "boundary": boundary.strip(),
        }
        return self._request("/api/v1/grid-factor", params=params)

    def regulations(
        self,
        q: str = "",
        year: Union[str, int] = "",
        limit: int = 25,
    ) -> dict[str, Any]:
        """Search 149 indexed EgyptERA circulars, model contracts, and regulatory PDFs."""
        params: dict[str, Any] = {
            "q": q.strip(),
            "year": str(year).strip() if year != "" else "",
            "limit": limit,
        }
        return self._request("/api/v1/regulations", params=params)


def _build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Thabit Labs Edge REST API CLI demo (zero dependencies)."
    )
    parser.add_argument(
        "command",
        nargs="?",
        default="cbam-calc",
        choices=("health", "cbam", "cbam-calc", "grid-factor", "regulations"),
        help="Endpoint to query (default: cbam-calc).",
    )
    parser.add_argument("--base-url", default=DEFAULT_BASE_URL, help="API origin URL.")
    parser.add_argument("--api-key", default=None, help="Optional Pro X-API-Key.")
    parser.add_argument("--cn", default="72142000", help="CN code for cbam-calc.")
    parser.add_argument("--tonnes", type=float, default=10000, help="Export volume in tonnes.")
    parser.add_argument("--ets-eur", type=float, default=75, help="EU ETS price in EUR/tCO2e.")
    parser.add_argument("--q", default="", help="Search query for cbam or regulations.")
    parser.add_argument("--source", default="eehc", help="Source filter for grid-factor.")
    return parser


def main(argv: Optional[list[str]] = None) -> int:
    args = _build_arg_parser().parse_args(argv)
    client = ThabitClient(base_url=args.base_url, api_key=args.api_key)
    try:
        if args.command == "health":
            result = client.health()
        elif args.command == "cbam":
            result = client.cbam(q=args.q or "7214", year=2030, tonnes=args.tonnes, ets_eur=args.ets_eur)
        elif args.command == "cbam-calc":
            result = client.cbam_calc(cn=args.cn, tonnes=args.tonnes, ets_eur=args.ets_eur)
        elif args.command == "grid-factor":
            result = client.grid_factor(source=args.source)
        else:
            result = client.regulations(q=args.q or "net_metering", limit=5)
    except ThabitAPIError as exc:
        print(f"API error (status={exc.status_code}): {exc}", file=sys.stderr)
        return 1

    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
