import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.rainbowlord16.rainbowai",
  appName: "Rainbow AI",
  webDir: "www",
  server: {
    androidScheme: "https"
  },
  plugins: {
    CapacitorUpdater: {
      autoUpdate: "off",
      statsUrl: "",
      version: "1.0.1",
      autoDeleteFailed: true,
      autoDeletePrevious: true
    }
  },
  ios: {
    contentInset: "automatic"
  }
};

export default config;
