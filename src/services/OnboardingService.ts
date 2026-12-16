import AsyncStorage from '@react-native-async-storage/async-storage';

const ONBOARDING_KEY = 'has_completed_onboarding';
const PRIVACY_CONSENT_KEY = 'privacy_consent_accepted';
const ATT_ASKED_KEY = 'att_permission_asked';
const TUTORIAL_KEY = 'mongi_tutorial_version';
const SHOWN_KEY = 'onboarding_shown';

export class OnboardingService {
  static async hasSeenGuide(): Promise<boolean> {
    const [shown, completed, version] = await AsyncStorage.multiGet([SHOWN_KEY, ONBOARDING_KEY, TUTORIAL_KEY]);
    return shown[1] === 'true' || completed[1] === 'true' || !!version[1];
  }

  static async markGuideShown(): Promise<void> {
    await AsyncStorage.setItem(SHOWN_KEY, 'true');
  }

  static async hasAcceptedPrivacy(): Promise<boolean> {
    const value = await AsyncStorage.getItem(PRIVACY_CONSENT_KEY);
    return value === 'true';
  }

  static async acceptPrivacy(): Promise<void> {
    await AsyncStorage.setItem(PRIVACY_CONSENT_KEY, 'true');
  }

  static async hasAskedATT(): Promise<boolean> {
    const value = await AsyncStorage.getItem(ATT_ASKED_KEY);
    return value === 'true';
  }

  static async markATTAsked(): Promise<void> {
    await AsyncStorage.setItem(ATT_ASKED_KEY, 'true');
  }

  static async reset(): Promise<void> {
    await AsyncStorage.multiRemove([SHOWN_KEY, ONBOARDING_KEY, PRIVACY_CONSENT_KEY, ATT_ASKED_KEY, TUTORIAL_KEY]);
  }
}
