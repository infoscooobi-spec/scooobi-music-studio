import { Image } from "expo-image";
import { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

import { splashRemaining } from "@/lib/scooobi/format";

// Same picture, size and background as the phone's own launch screen in app.json, so one hands over to the other unseen.
const LOGO = require("../../assets/splash-logo.png");
const launchedAt = Date.now();

/** The opening screen: the logo on black, kept up until 3 seconds have passed since launch, then faded away. */
export function Splash() {
  const [gone, setGone] = useState(false);
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 320, useNativeDriver: true }).start(() => setGone(true));
    }, splashRemaining(Date.now() - launchedAt));
    return () => clearTimeout(timer);
  }, [opacity]);

  if (gone) return null;
  return (
    <Animated.View accessibilityLabel="Scooobi is opening" testID="splash" style={[StyleSheet.absoluteFill, { opacity, zIndex: 1000, elevation: 1000 }]}>
      <View className="flex-1 items-center justify-center bg-black">
        <Image source={LOGO} style={{ width: 180, height: 180 }} contentFit="contain" />
      </View>
    </Animated.View>
  );
}
