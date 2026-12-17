#!/usr/bin/env python3
"""Generate OTA version.json from app/build.gradle (Groovy or Kotlin DSL)."""
import argparse
import json
import re
import sys
from pathlib import Path


def normalize_gradle(gradle: str) -> str:
    """Convert Groovy-style `versionCode 1` / `versionName "1.0"` to `=` form."""
    normalized = re.sub(
        r"\bversionCode\s+(\d+)",
        r"versionCode = \1",
        gradle,
        flags=re.IGNORECASE,
    )
    normalized = re.sub(
        r'\bversionName\s+"([^"]+)"',
        r'versionName = "\1"',
        normalized,
        flags=re.IGNORECASE,
    )
    return normalized


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--build-gradle",
        default="android/app/build.gradle",
        help="Path to app build.gradle or build.gradle.kts",
    )
    parser.add_argument(
        "--apk-url",
        default="https://uxjreptqrtfxecphzrkf.supabase.co/storage/v1/object/public/ota/com.androidtextaddmanager/app-release.apk",
        help="Public URL to the release APK",
    )
    parser.add_argument("--out", default="version.json", help="Output file path")
    args = parser.parse_args()

    gradle = Path(args.build_gradle).read_text(encoding="utf-8")
    normalized = normalize_gradle(gradle)
    version_code_match = re.search(r"versionCode\s*=\s*(\d+)", normalized, re.IGNORECASE)
    version_name_match = re.search(r'versionName\s*=\s*"([^"]+)"', normalized, re.IGNORECASE)

    if not version_code_match or not version_name_match:
        print("Could not find versionCode or versionName in build.gradle", file=sys.stderr)
        return 1

    version_code = int(version_code_match.group(1))
    version_name = version_name_match.group(1)

    data = {
        "version_code": version_code,
        "version_name": version_name,
        "apk_url": args.apk_url,
    }

    Path(args.out).write_text(json.dumps(data, indent=2), encoding="utf-8")
    print(f"Generated {args.out}: {data}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
