const fs = require("fs");
const path = require("path");
const { withDangerousMod } = require("expo/config-plugins");

const DENSITIES = ["mdpi", "hdpi", "xhdpi", "xxhdpi", "xxxhdpi"];
// expo-audio draws the playback notification's small icon from this media3 drawable; an app drawable of the same name replaces it.
const REPLACED = "media3_icon_circular_play";
const ICON = "scooobi_notification";

/** Puts the Scooobi mark on Android's playback notification instead of the stock play arrow. */
module.exports = function withScooobiNotificationIcon(config) {
  return withDangerousMod(config, [
    "android",
    (config) => {
      const res = path.join(config.modRequest.platformProjectRoot, "app", "src", "main", "res");
      for (const density of DENSITIES) {
        const dir = path.join(res, `drawable-${density}`);
        fs.mkdirSync(dir, { recursive: true });
        fs.copyFileSync(path.join(config.modRequest.projectRoot, "assets", "notification", `${density}.png`), path.join(dir, `${ICON}.png`));
      }
      const drawable = path.join(res, "drawable");
      fs.mkdirSync(drawable, { recursive: true });
      fs.writeFileSync(
        path.join(drawable, `${REPLACED}.xml`),
        `<?xml version="1.0" encoding="utf-8"?>\n<bitmap xmlns:android="http://schemas.android.com/apk/res/android" android:src="@drawable/${ICON}" />\n`,
      );
      return config;
    },
  ]);
};
