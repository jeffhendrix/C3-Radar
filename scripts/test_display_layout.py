#!/usr/bin/env python3
"""Compile layout invariants for both panels; no board is required.

Usage: python scripts/test_display_layout.py [path/to/c++-compiler]
Defaults to c++ on PATH. The ESP32 cross compiler also works.
"""
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
compiler = sys.argv[1] if len(sys.argv) > 1 else "c++"
with tempfile.TemporaryDirectory() as tmp:
    stub = Path(tmp) / "driver"
    stub.mkdir()
    (stub / "gpio.h").write_text(
        "#pragma once\ntypedef int gpio_num_t;\nenum {" +
        ",".join(f"GPIO_NUM_{i}={i}" for i in range(49)) + "};\n")
    for name, defines in (
        ("C3 GC9B72", []),
        ("C3 GC9A01", ["-DC3_RADAR_GC9A01"]),
        ("S3 GC9B72", ["-DCONFIG_IDF_TARGET_ESP32S3=1"]),
    ):
        subprocess.run([compiler, "-std=c++17", "-fsyntax-only", *defines,
                        "-I" + tmp, "-I" + str(ROOT / "include"),
                        str(ROOT / "tests/display_layout_test.cpp")], check=True)
        print(name + ": passed", flush=True)
