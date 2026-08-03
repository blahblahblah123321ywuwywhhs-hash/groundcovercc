import type { CapacitorConfig } from "@capacitor/cli";

const serverUrl =
  process.env.CAPACITOR_SERVER_URL ??
  process.env.NEXT_PUBLIC_APP_URL ??
  "http://localhost:3000";

const config: CapacitorConfig = {
  appId: "com.groundcover.app",
  appName: "GroundCover",
  webDir: "public/capacitor-shell",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
    androidScheme: "https",
  },
  ios: {
    contentInset: "automatic",
    scheme: "GroundCover",
    backgroundColor: "#030305",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#030305",
      showSpinner: false,
    },
  },
};

export default config;
