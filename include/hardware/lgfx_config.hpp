#pragma once

#define LGFX_USE_V1
#include <LovyanGFX.hpp>

#include "config.h"

/** Round SPI panel selected by the build environment; pins come from config.h. */
class LGFX : public lgfx::LGFX_Device {
  lgfx::Bus_SPI _bus;
#ifdef C3_RADAR_GC9A01
  lgfx::Panel_GC9A01 _panel;
#else
  lgfx::Panel_GC9B72 _panel;
#endif
  lgfx::Light_PWM _light;

public:
  LGFX() {
    {
      auto cfg = _bus.config();
      cfg.spi_host = SPI2_HOST;
      cfg.freq_write = config::kDisplaySpiWriteHz;
      cfg.freq_read = 16000000;
      cfg.pin_sclk = static_cast<int>(config::kDisplayPinSclk);
      cfg.pin_mosi = static_cast<int>(config::kDisplayPinMosi);
      cfg.pin_miso = -1;
      cfg.pin_dc = static_cast<int>(config::kDisplayPinDc);
      cfg.spi_3wire = true;
      cfg.use_lock = true;
      cfg.dma_channel = SPI_DMA_CH_AUTO;
      _bus.config(cfg);
      _panel.setBus(&_bus);
    }
#ifndef C3_RADAR_GC9A01
    {
      auto cfg = _light.config();
      cfg.pin_bl = static_cast<int>(config::kDisplayPinBl);
      cfg.freq = config::kDisplayPwmFreq;
      cfg.pwm_channel = config::kDisplayPwmChannel;
      cfg.invert = false;
      _light.config(cfg);
      _panel.setLight(&_light);
    }
#endif
    {
      auto cfg = _panel.config();
      cfg.pin_cs = static_cast<int>(config::kDisplayPinCs);
      cfg.pin_rst = static_cast<int>(config::kDisplayPinRst);
      cfg.panel_width = config::kDisplayWidth;
      cfg.panel_height = config::kDisplayHeight;
      cfg.memory_width = config::kDisplayWidth;
      cfg.memory_height = config::kDisplayHeight;
      cfg.invert = config::kDisplayInvert;
      cfg.rgb_order = config::kDisplayRgbOrder;
      _panel.config(cfg);
    }
    setPanel(&_panel);
  }

  /** Re-apply colour order / inversion at run time (web page toggles). */
  void applyColorMode(bool invert, bool swap_red_blue) {
#ifdef C3_RADAR_GC9A01
    // Preserve the original panel configuration after init. The user setting
    // is relative to the original GC9A01 inversion, not a new panel config.
    (void)swap_red_blue;
    invertDisplay(invert != config::kDisplayInvert);
    setRotation(getRotation());
#else
    auto cfg = _panel.config();
    cfg.invert = invert;
    cfg.rgb_order = swap_red_blue;
    _panel.config(cfg);
    invertDisplay(false);        // re-sends INVON/INVOFF from the new config
    setRotation(getRotation());  // re-sends MADCTL with the new colour order
#endif
  }
};
