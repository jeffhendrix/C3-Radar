# GC9A01 display port

Scope: run C3-Radar features on the existing ESP32-C3 Super Mini and 1.28-inch
240x240 GC9A01 with the MatixYo wiring. Keep the existing larger-screen builds.

Approach: add `supermini_gc9a01` rather than replace the upstream display or
shrink a 360px framebuffer. Select the actual controller at build time and
compose eight native-resolution strips. Scale radar geometry and icons; retain
14px aircraft text, remap setup fonts to 14/16/20px, fit lines to the glass.
Keep the browser canvas at 360px and convert its distances to native pixels.
No new runtime dependencies. Hardware flashing is outside this change.

Implementation plan:
- Add compile-time regression checks for native resolution, inversion, strip
  coverage/memory, compass layout and existing C3 pins; observe the small build fail.
- Add the display build variant and adapt panel, layout, setup text and web panning.
- Include the new target in CI, document flashing and compile all three targets.
- Review the diff and produce a merged small-display image for later hardware testing.

Hardware validation still needed: first boot, correct colours, setup text, live
radar/map, crowded labels and browser drag on the physical 240px screen.

Validation completed:
- All three environments built and merged successfully: `supermini_gc9a01`,
  `supermini`, `s3supermini`.
- Layout assertions passed for C3/GC9A01, C3/GC9B72 and S3/GC9B72, using
  both the ESP32 cross compiler and Linux g++.
- Browser map-drag tests passed for 240px and 360px; the 240px test failed
  against the original page, confirming regression coverage.
- Desktop rendering produced readable setup screens and a synthetic 9-aircraft
  radar/map at 240x240. Streamed BMP bytes matched panel pixels exactly.
- Independent code review identified cramped range/compass spacing; the compact
  scale label now sits farther inward. No remaining material findings.

The PlatformIO framework archive endpoint returned HTTP 403 locally. Validation
used a temporary, ignored `.pio/local-validation.ini` pointing at the official
Espressif Arduino 2.0.14 release and official LovyanGFX 1.3.0, WiFiManager 2.0.17,
and ArduinoJson 7.4.2 sources. Tracked dependency declarations are unchanged.
The initial clean framework builds emitted an existing `uartSetPins` warning
inside Arduino 2.0.14; the final incremental builds emitted no warnings.

The board has not been reprogrammed as part of this branch change. Physical
GC9A01 testing remains necessary before calling the port hardware-validated.

## Compact update r2

The map downloader now respects the enabled layer switches, uses finite browser
request and response-body deadlines, falls back between servers once per query,
and rejects partial responses marked with an Overpass error. Regression tests
cover each layer, no enabled layers, hung requests/bodies, invalid queries and
partial successful HTTP responses. All Node tests and the three layout checks
passed; the compact application and merged image built successfully.

For display compatibility, the compact target uses LovyanGFX 1.2.7, as specified
by the original MatixYo project's compatible version range, with its unchanged
inversion=true / rgb_order=true panel defaults. Runtime inversion is applied
relative to those defaults instead of replacing the panel config after init.
Physical colour confirmation is still required. Existing larger-screen targets
retain their display library and initialization path.

Wi-Fi reason logging added during diagnosis is retained. It reported reason201
(no matching access point); selecting the detected network instead of typing it
subsequently allowed the device to connect.

## Compact update r3

Hardware feedback after r2: the setup screen remained blue/cyan rather than
yellow. Change only the GC9A01 channel-order flag to false, leaving GC9B72 true
and retaining the original inversion default. Compact build/merge, all Node
regression tests and all three layout profiles passed. Physical colour
confirmation is pending after installing the application update.

## Compact update r4

Fix reset-to-portal credential persistence: set `WiFi.persistent(true)` before
WiFiManager starts the radio, after the existing complete shutdown. The source
trace through Arduino-ESP32 2.0.14 confirms that enabling persistence later does
not change SDK RAM storage selected at initialization. Build/merge, all Node
regressions, all layout profiles, and independent review passed. Hardware
retention verification requires saving credentials once with r4 and rebooting.
