import type { CapacitorConfig } from "@capacitor/cli";
import dotenv from "dotenv";

dotenv.config();

const rawUrl = (process.env.MOBILE_APP_URL || "").trim();
const allowCleartext = process.env.MOBILE_ALLOW_CLEARTEXT === "true";

// Extract hostname for allowNavigation if URL is provided
const allowedHosts: string[] = ["*.supabase.co"];
if (rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    allowedHosts.unshift(parsed.hostname);
  } catch {
    // Ignore invalid URL during initial setup; fallback page will be used
  }
}

const config: CapacitorConfig = {
  appId: "id.sch.tkdwkepung2.jurnal",
  appName: "Jurnal TK DW Kepung 2",
  webDir: "www",
  server: {
    ...(rawUrl ? { url: rawUrl } : {}),
    cleartext: allowCleartext,
    androidScheme: "https",
    errorPath: "offline.html",
    allowNavigation: allowedHosts,
  },
  android: {
    allowMixedContent: allowCleartext,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: "#ffffff",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_INSIDE",
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: false,
      style: "DARK",
      backgroundColor: "#ffffff",
    },
  },
};

export default config;
