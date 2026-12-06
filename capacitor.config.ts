import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.rainbowlord16.rainbowai",
  appName: "Rainbow AI",
  webDir: "www",
  server: {
    androidScheme: "https"
  },
  ios: {
    contentInset: "automatic"
  }
};

export default config;
