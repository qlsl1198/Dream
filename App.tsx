import React, { useCallback, useEffect, useState } from 'react';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { AppState, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';


import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { OnboardingService } from './src/services/OnboardingService';

import { createResumeDetector } from './src/utils/launch';
import SplashScreen from './src/screens/SplashScreen';
import OnboardingScreen from './src/screens/OnboardingScreen';
import HomeScreen from './src/screens/HomeScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SymbolDictionaryScreen from './src/screens/SymbolDictionaryScreen';
import StatsScreen from './src/screens/StatsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import AppErrorBoundary from './src/components/AppErrorBoundary';

const Tab = createBottomTabNavigator();
const tabIcons = {
  Home: ['create-outline', 'create'],
  History: ['albums-outline', 'albums'],
  Symbols: ['book-outline', 'book'],
  Stats: ['analytics-outline', 'analytics'],
  Settings: ['settings-outline', 'settings'],
} satisfies Record<string, readonly [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]>;

function MainApp() {
  const { theme, colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBottom = Math.max(insets.bottom, 5);
  const { fontScale } = useWindowDimensions();

  const navTheme = {
    ...(theme === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      notification: colors.accent,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ color, focused }) => {
            const icons = tabIcons[route.name as keyof typeof tabIcons];
            return (
              <View style={styles.tabIcon}>
                <Ionicons name={icons[focused ? 1 : 0]} size={23} color={color} />
              </View>
            );
          },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarLabelPosition: 'below-icon',
          tabBarHideOnKeyboard: true,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderTopColor: colors.border,
            paddingBottom: tabBottom,
            paddingTop: 5,
            height: 62 + tabBottom + 15 * Math.max(0, fontScale - 1),
          },
          tabBarLabelStyle: { fontSize: 12, fontWeight: '600', marginTop: 3 },
          tabBarItemStyle: { borderRadius: 16, marginHorizontal: 3 },
          headerShown: false,
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarLabel: '일기', tabBarAccessibilityLabel: '일기' }} />
        <Tab.Screen name="History" component={HistoryScreen} options={{ tabBarLabel: '앨범', tabBarAccessibilityLabel: '앨범' }} />
        <Tab.Screen name="Symbols" component={SymbolDictionaryScreen} options={{ tabBarLabel: '도감', tabBarAccessibilityLabel: '도감' }} />
        <Tab.Screen name="Stats" component={StatsScreen} options={{ tabBarLabel: '여정', tabBarAccessibilityLabel: '여정' }} />
        <Tab.Screen name="Settings" component={SettingsScreen} options={{ tabBarLabel: '설정', tabBarAccessibilityLabel: '설정' }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

function AppContent() {
  const [phase, setPhase] = useState<'loading' | 'onboarding' | 'main'>('loading');
  const [launch, setLaunch] = useState<number | null>(0);
  const [started, setStarted] = useState(false);
  const dismiss = useCallback(() => {
    setStarted(true);
    setLaunch(null);
  }, []);

  useEffect(() => {
    let mounted = true;
    let sequence = 0;
    const resumed = createResumeDetector();
    const subscription = AppState.addEventListener('change', state => {
      if (resumed(state)) setLaunch(++sequence);
    });
    OnboardingService.hasSeenGuide().catch(() => true).then(done => {
      if (mounted) setPhase(done ? 'main' : 'onboarding');
    });
    return () => { mounted = false; subscription.remove(); };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: '#0B1426' }}>
      <View style={{ flex: 1 }} accessibilityElementsHidden={launch !== null}
        importantForAccessibility={launch === null ? 'auto' : 'no-hide-descendants'}>
        {phase === 'main' && <MainApp />}
        {phase === 'onboarding' && started && <OnboardingScreen onDone={() => setPhase('main')} />}
      </View>
      {launch !== null && <SplashScreen key={launch} returning={launch > 0}
        ready={phase !== 'loading'} onFinish={dismiss} />}
    </View>
  );
}

export default function App() {
  return <SafeAreaProvider><AppErrorBoundary><ThemeProvider><AppContent /></ThemeProvider></AppErrorBoundary></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  tabIcon: { minWidth: 44, height: 26, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
