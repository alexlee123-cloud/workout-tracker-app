import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { Platform, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { WebMaxWidth } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/lib/auth';

// In a browser, keep forms from stretching across a wide monitor. Phones are unchanged.
const webPage = Platform.OS === 'web'
  ? { contentStyle: { width: '100%' as const, maxWidth: WebMaxWidth, alignSelf: 'center' as const } }
  : {};
const webNarrowPage = Platform.OS === 'web'
  ? { contentStyle: { width: '100%' as const, maxWidth: 480, alignSelf: 'center' as const } }
  : {};

SplashScreen.preventAutoHideAsync();

// The root of the app. It decides login screen vs. tabs.
export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <AnimatedSplashOverlay />
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

// A "Stack" shows one screen at a time. Stack.Protected only allows a screen
// when its guard is true, and redirects automatically when the guard changes:
// log in and you land on the tabs; log out and you're back at login.
function RootNavigator() {
  const { isLoggedIn, role, isLoading } = useAuth();
  const isCoach = isLoggedIn && role === 'COACH';
  const isAthlete = isLoggedIn && !isCoach;


  // Still checking for a saved login: show nothing for a moment instead of
  // flashing the login screen.
  if (isLoading) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* "/" for everyone: redirects to login, coach Home, or athlete Today (see index.tsx). */}
      <Stack.Screen name="index" />
      {/* Coaches: the coach tabs plus the "New ..." screens. */}
      <Stack.Protected guard={isCoach}>
        <Stack.Screen name="(tabs)" />
        {/* Opens on top of the tabs, with a back button in the header. */}
        <Stack.Screen
          name="create-exercise"
          options={{ ...webPage, headerShown: true, title: 'New exercise', headerBackTitle: 'Back' }}
        />
        <Stack.Screen
          name="create-routine"
          options={{ ...webPage, headerShown: true, title: 'New routine', headerBackTitle: 'Back' }}
        />
        <Stack.Screen
          name="create-schedule"
          options={{ ...webPage, headerShown: true, title: 'New schedule', headerBackTitle: 'Back' }}
        />
        <Stack.Screen
          name="create-group"
          options={{ ...webPage, headerShown: true, title: 'New group', headerBackTitle: 'Back' }}
        />
        <Stack.Screen
          name="athlete-detail"
          options={{ ...webPage, headerShown: true, title: 'Athlete', headerBackTitle: 'Back' }}
        />
      </Stack.Protected>
      {/* Athletes: their own tabs (today's workout, the week, account). */}
      <Stack.Protected guard={isAthlete}>
        <Stack.Screen name="(athlete)" />
      </Stack.Protected>
      {/* Anyone logged in: change password (linked from coach Home and athlete Account). */}
      <Stack.Protected guard={isLoggedIn}>
        <Stack.Screen
          name="change-password"
          options={{ ...webNarrowPage, headerShown: true, title: 'Change password', headerBackTitle: 'Back' }}
        />
      </Stack.Protected>
      {/* Logged out: login and sign-up. */}
      <Stack.Protected guard={!isLoggedIn}>
        <Stack.Screen name="login" options={webNarrowPage} />
        <Stack.Screen
          name="signup"
          options={{ ...webNarrowPage, headerShown: true, title: 'Sign up', headerBackTitle: 'Back' }}
        />
      </Stack.Protected>
    </Stack>
  );
}
