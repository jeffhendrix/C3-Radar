#include "config.h"
#include "ui/radar_theme.h"

using namespace ui::radar;
#ifdef C3_RADAR_GC9A01
static_assert(config::kDisplayWidth == 240 && config::kDisplayHeight == 240,
              "GC9A01 must use its native 240x240 resolution");
static_assert(config::kDisplayInvert, "GC9A01 requires inversion by default");
static_assert(!config::kDisplayRgbOrder, "calibrate GC9A01 channels: yellow must not appear cyan");
static_assert(kGridOuterRadius < 110, "small-panel grid must leave room for compass");
#else
static_assert(config::kDisplayWidth == 360 && config::kDisplayHeight == 360,
              "existing builds must keep their resolution");
static_assert(!config::kDisplayInvert, "preserve GC9B72 colour defaults");
static_assert(config::kDisplayRgbOrder, "preserve GC9B72 channel order");
static_assert(kGridOuterRadius == 154 && kCardinalRadius == 167,
              "preserve large-panel layout");
#endif
static_assert(kSize == config::kDisplayWidth, "renderer and panel must agree");
static_assert(kBandHeight * kBandCount == kSize, "strips must cover every row");
static_assert(kBandHeight * kSize * 2 <= 32400, "strip memory must not grow");
static_assert(kGridOuterRadius + kTickInnerGapPx + kTickLenMajorPx < kCardinalRadius,
              "ticks must fit inside compass letters");
static_assert(kCardinalRadius < kSize / 2, "compass must fit inside glass");
#ifndef CONFIG_IDF_TARGET_ESP32S3
static_assert(config::kDisplayPinCs == 1 && config::kDisplayPinDc == 10 &&
              config::kDisplayPinMosi == 3 && config::kDisplayPinSclk == 4 &&
              config::kDisplayPinRst == 0, "keep existing C3 wiring");
#endif
