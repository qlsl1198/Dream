import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Image, Modal, Platform, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { APP_CONFIG } from '../constants/AppConfig';

interface Props {
  returning: boolean;
  ready: boolean;
  onFinish: () => void;
}

export default function SplashScreen({ returning, ready, onFinish }: Props) {
  const { height, width } = useWindowDimensions();
  const size = Math.min(176, height * 0.27, width * 0.52);
  const opacity = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    let reduce = true;
    const motion = Animated.timing(lift, { toValue: -6, duration: 800, useNativeDriver: true });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (!active) return;
      reduce = value;
      if (!reduce && !returning) motion.start();
    }).catch(() => {});
    const timer = ready ? setTimeout(() => {
      if (reduce) return onFinish();
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true })
        .start(({ finished }) => { if (active && finished) onFinish(); });
    }, returning ? 480 : 1050) : undefined;
    return () => {
      active = false;
      clearTimeout(timer);
      motion.stop();
      opacity.stopAnimation();
    };
  }, [ready, returning, lift, opacity, onFinish]);

  const screen = (
    <Animated.View style={[styles.screen, { opacity }]} accessible accessibilityLabel={APP_CONFIG.name} accessibilityViewIsModal>
      <StatusBar style="light" />
      <Image source={require('../../assets/dream-world/launch-lake.jpg')} style={styles.lake}
        accessible={false} fadeDuration={0} />
      <LinearGradient colors={['#0B142600', '#08133377', '#0B142600']}
        locations={[0.38, 0.68, 0.88]} style={StyleSheet.absoluteFill} />
      <Animated.Image source={require('../../assets/dream-world/mongi.png')} resizeMode="contain"
        accessible={false} fadeDuration={0} style={{ width: size, height: size, transform: [{ translateY: lift }] }} />
      <Text maxFontSizeMultiplier={1.3} style={[styles.name, { top: height / 2 + size / 2 + 8 }]}>{APP_CONFIG.name}</Text>
    </Animated.View>
  );
  if (returning && Platform.OS === 'android') {
    return <Modal transparent statusBarTranslucent onRequestClose={onFinish}>{screen}</Modal>;
  }
  return Platform.OS === 'ios' && returning
    ? <FullWindowOverlay unstable_accessibilityContainerViewIsModal>{screen}</FullWindowOverlay>
    : screen;
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFillObject, backgroundColor: '#0B1426', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  lake: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  name: { position: 'absolute', color: '#FFF4D8', fontSize: 30, letterSpacing: 3, fontWeight: '700',
    textShadowColor: '#091535', textShadowRadius: 9, textShadowOffset: { width: 0, height: 2 } },
});
