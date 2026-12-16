import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Image, Modal, Platform, StyleSheet } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';
import { StatusBar } from 'expo-status-bar';
import { APP_CONFIG } from '../constants/AppConfig';

interface Props {
  returning: boolean;
  ready: boolean;
  onFinish: () => void;
}

export default function SplashScreen({ returning, ready, onFinish }: Props) {
  const dawn = useRef(new Animated.Value(returning ? 1 : 0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let active = true;
    let reduce = true;
    const reveal = Animated.timing(dawn, { toValue: 1, duration: 400, useNativeDriver: true });
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (!active) return;
      reduce = value;
      if (reduce || returning) dawn.setValue(1);
      else reveal.start();
    }).catch(() => { if (active) dawn.setValue(1); });
    const timer = ready ? setTimeout(() => {
      if (reduce) return onFinish();
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true })
        .start(({ finished }) => { if (active && finished) onFinish(); });
    }, returning ? 480 : 1050) : undefined;
    return () => {
      active = false;
      clearTimeout(timer);
      reveal.stop();
      opacity.stopAnimation();
    };
  }, [ready, returning, dawn, opacity, onFinish]);

  const screen = (
    <Animated.View style={[styles.screen, { opacity }]} accessible accessibilityLabel={APP_CONFIG.name} accessibilityViewIsModal>
      <StatusBar style="light" />
      <Animated.Image source={require('../../assets/launch-sky.png')} resizeMode="stretch"
        style={[styles.sky, { opacity: dawn }]} accessible={false} fadeDuration={0} />
      <Image source={require('../../assets/launch-mark.png')} style={styles.mark} accessible={false} fadeDuration={0} />
      <Animated.Text maxFontSizeMultiplier={1.3} style={[styles.name, { opacity: dawn }]}>{APP_CONFIG.name}</Animated.Text>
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
  sky: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  mark: { height: 88, width: 88 },
  name: { position: 'absolute', top: '50%', marginTop: 62, color: '#FFF4DE', fontSize: 26, letterSpacing: 3, fontWeight: '600' },
});
