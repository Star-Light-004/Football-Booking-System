import { useEffect, useState } from "react";
import { getSystemSettings } from "../api/systemApi";

const CACHE_KEY = "system_settings_cache";

export const DEFAULT_PUBLIC_SETTINGS = {
  general: {
    site_name: "Sân Bóng Hải Châu",
    hotline: "1900 88 99 22",
    email: "contact@sanbonghaichau.vn",
    address: "Hải Châu, Đà Nẵng",
    open_time: "05:00",
    close_time: "23:00",
    announcement: "",
  },
  booking: {
    qr_hold_minutes: 10,
    deposit_percent: 50,
    cancel_before_hours: 2,
    allow_customer_cancel: true,
    auto_cleaning_after_match: true,
  },
  payment: {
    bank_code: "MB",
    bank_account_no: "",
    bank_account_name: "",
    transfer_prefix: "SBHC",
    enable_qr_payment: true,
    enable_cash_payment: true,
  },
  security: {
    maintenance_mode: false,
    maintenance_message: "Hệ thống đang bảo trì định kỳ. Vui lòng quay lại sau ít phút.",
    otp_expire_minutes: 10,
    otp_cooldown_seconds: 45,
    log_retention_days: 90,
  },
};

export function readCachedSystemSettings() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        general: { ...DEFAULT_PUBLIC_SETTINGS.general, ...(parsed.general || {}) },
        booking: { ...DEFAULT_PUBLIC_SETTINGS.booking, ...(parsed.booking || {}) },
        payment: { ...DEFAULT_PUBLIC_SETTINGS.payment, ...(parsed.payment || {}) },
        security: { ...DEFAULT_PUBLIC_SETTINGS.security, ...(parsed.security || {}) },
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_PUBLIC_SETTINGS;
}

export function saveCachedSystemSettings(settings) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event("systemSettingsUpdated"));
  } catch {
    // ignore
  }
}

export function useSystemSettings() {
  const [settings, setSettings] = useState(readCachedSystemSettings);

  useEffect(() => {
    let mounted = true;
    const syncFromServer = async () => {
      try {
        const res = await getSystemSettings();
        if (mounted && res.data?.settings) {
          saveCachedSystemSettings(res.data.settings);
          setSettings(res.data.settings);
        }
      } catch {
        // fallback silently to cached/default
      }
    };

    syncFromServer();

    const handleLocalUpdate = () => {
      if (mounted) setSettings(readCachedSystemSettings());
    };
    window.addEventListener("systemSettingsUpdated", handleLocalUpdate);
    window.addEventListener("storage", handleLocalUpdate);

    return () => {
      mounted = false;
      window.removeEventListener("systemSettingsUpdated", handleLocalUpdate);
      window.removeEventListener("storage", handleLocalUpdate);
    };
  }, []);

  return settings;
}
