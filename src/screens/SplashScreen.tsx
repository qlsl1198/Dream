import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Image, Modal, Platform, StyleSheet, Text } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';
import { StatusBar } from 'expo-status-bar';
import { APP_CONFIG } from '../constants/AppConfig';

interface Props {
  returning: boolean;
  ready: boolean;
  onFinish: () => void;
}

export default function SplashScreen({ returning, ready, onFinish }: Props) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let active = true;
    let reduce = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (!active) return;
      reduce = value;
    }).catch(() => {});
    const timer = ready ? setTimeout(() => {
      if (reduce) return onFinish();
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true })
        .start(({ finished }) => { if (active && finished) onFinish(); });
    }, returning ? 480 : 1050) : undefined;
    return () => {
      active = false;
      clearTimeout(timer);
      opacity.stopAnimation();
    };
  }, [ready, returning, opacity, onFinish]);

  const screen = (
    <Animated.View style={[styles.screen, { opacity }]} accessible accessibilityLabel={APP_CONFIG.name} accessibilityViewIsModal>
      <StatusBar style="light" />
      <Image source={require('../../assets/launch-mark.png')} style={styles.mark} accessible={false} fadeDuration={0} />
      <Text maxFontSizeMultiplier={1.3} style={styles.name}>{APP_CONFIG.name}</Text>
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
  mark: { height: 88, width: 88 },
  name: { position: 'absolute', top: '50%', marginTop: 62, color: '#FFF4DE', fontSize: 25, letterSpacing: 2, fontWeight: '600' },
});
