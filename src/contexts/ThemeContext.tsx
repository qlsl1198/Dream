import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Theme = 'light' | 'dark';

export interface ThemeColors {
  background: string;
  surface: string;
  primary: string;
  secondary: string;
  accent: string;
  onAccent: string;
  text: string;
  textSecondary: string;
  border: string;
  success: string;
  warning: string;
  error: string;
  inputBackground: string;
  inputBorder: string;
  shadow: string;
}

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  colors: ThemeColors;
}

const lightColors: ThemeColors = {
  background: '#FAF9FC',
  surface: '#FFFFFF',
  primary: '#494270',
  secondary: '#665E86',
  accent: '#59518F',
  onAccent: '#FFFFFF',
  text: '#272940',
  textSecondary: '#62647A',
  border: '#E2DFEB',
  success: '#207459',
  warning: '#D97706',
  error: '#DC2626',
  inputBackground: '#FFFFFF',
  inputBorder: '#E2DFEB',
  shadow: 'rgba(21, 34, 56, 0.08)',
};

const darkColors: ThemeColors = {
  background: '#101527',
  surface: '#191F35',
  primary: '#45658C',
  secondary: '#9BB4D4',
  accent: '#FFDB9E',
  onAccent: '#0B1426',
  text: '#F7F1E5',
  textSecondary: '#A7B5C9',
  border: '#303B54',
  success: '#34D399',
  warning: '#FBBF24',
  error: '#F87171',
  inputBackground: '#1C233B',
  inputBorder: '#303B54',
  shadow: 'rgba(0, 0, 0, 0.35)',
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<Theme>('dark');

  useEffect(() => {
    loadTheme();
  }, []);

  const loadTheme = async () => {
    try {
      const savedTheme = await AsyncStorage.getItem('theme');
      if (savedTheme === 'light' || savedTheme === 'dark') {
        setTheme(savedTheme);
      }
    } catch (error) {
      console.error('테마 로드 오류:', error);
    }
  };

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    try {
      await AsyncStorage.setItem('theme', newTheme);
    } catch (error) {
      console.error('테마 저장 오류:', error);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, colors: theme === 'light' ? lightColors : darkColors }}>
      {children}
    </ThemeContext.Provider>
  );
};
