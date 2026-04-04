import 'react-native-url-polyfill/auto';
import React, { useEffect } from 'react';
import { Linking } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RootNavigator from './src/navigation/RootNavigator';
import { supabase } from './src/lib/supabase';
import { useAuthStore } from './src/store/authStore';
import { DatabaseProvider } from './src/database/DatabaseProvider';
import { useFirstSignIn } from './src/hooks/useFirstSignIn';
import { initSentry, Sentry } from './src/lib/sentry';

// Init Sentry as early as possible
initSentry();

// Capture unhandled promise rejections
const _originalUnhandled = (globalThis as Record<string, unknown>).onunhandledrejection as
  | ((e: PromiseRejectionEvent) => void)
  | undefined;
(globalThis as Record<string, unknown>).onunhandledrejection = (e: PromiseRejectionEvent) => {
  Sentry.captureException(e?.reason ?? new Error('Unhandled promise rejection'));
  _originalUnhandled?.(e);
};

function extractParamsFromUrl(url: string): Record<string, string> {
  const fragment = url.split('#')[1];
  if (!fragment) return {};
  return Object.fromEntries(
    fragment.split('&').map((part) => part.split('=').map(decodeURIComponent) as [string, string])
  );
}

async function handleDeepLink(url: string) {
  const params = extractParamsFromUrl(url);
  const { access_token, refresh_token } = params;
  if (access_token && refresh_token) {
    await supabase.auth.setSession({ access_token, refresh_token });
  }
}

export default function App() {
  const setSession = useAuthStore((s) => s.setSession);
  const userId = useAuthStore((s) => s.user?.id ?? null);
  useFirstSignIn(userId);

  useEffect(() => {
    // Load initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    // Handle deep link that opened the app (cold start)
    Linking.getInitialURL().then((url) => {
      if (url) handleDeepLink(url);
    });

    // Handle deep links while app is running (warm start)
    const linkingSub = Linking.addEventListener('url', ({ url }) => {
      handleDeepLink(url);
    });

    return () => {
      subscription.unsubscribe();
      linkingSub.remove();
    };
  }, [setSession]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <DatabaseProvider>
          <StatusBar style="auto" />
          <RootNavigator />
        </DatabaseProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
