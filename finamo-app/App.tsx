import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AmbientBackground, AtmosphereVariant } from './src/components/atmosphere/AmbientBackground';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { AppLayout } from './src/layouts/AppLayout';
import { LandingLayout, LandingModalId } from './src/layouts/LandingLayout';
import { LegalLayout } from './src/layouts/LegalLayout';
import {
  buildHref,
  getActiveWorkspacePage,
  PROTECTED_ROUTE_IDS,
  RouterProvider,
  safeNextUrl,
  useRouter,
} from './src/navigation/router';
import { BudgetsScreen } from './src/screens/BudgetsScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { ExpenseFormScreen } from './src/screens/ExpenseFormScreen';
import { ExpensesScreen } from './src/screens/ExpensesScreen';
import { LandingScreen } from './src/screens/LandingScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { PrivacyScreen } from './src/screens/PrivacyScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { RegisterScreen } from './src/screens/RegisterScreen';
import { TermsScreen } from './src/screens/TermsScreen';
import { WealthScreen } from './src/screens/WealthScreen';
import { colors, ensureWebFontsAndStyles } from './src/theme/tokens';

function FinamoStage() {
  const { user, isBootstrapping } = useAuth();
  const { location, navigate } = useRouter();
  const [landingModal, setLandingModal] = useState<LandingModalId | null>(null);

  useEffect(() => {
    setLandingModal(null);
  }, [location.path]);

  // 1:1 Auth Guard Redirects matching routers/pages.py
  useEffect(() => {
    if (isBootstrapping) return;
    if (!user && PROTECTED_ROUTE_IDS.includes(location.id)) {
      navigate(buildHref('/login', { next: location.path }), { replace: true });
    } else if (user && (location.id === 'login' || location.id === 'register')) {
      navigate(safeNextUrl(location.query.next, '/dashboard'), { replace: true });
    }
  }, [isBootstrapping, user, location, navigate]);

  const atmosphereVariant: AtmosphereVariant =
    location.id === 'terms' ? 'terms' : location.id === 'privacy' ? 'privacy' : 'default';

  if (isBootstrapping) {
    return (
      <View style={styles.root}>
        <AmbientBackground variant={atmosphereVariant} />
        <View style={styles.center}>
          <ActivityIndicator color={colors.gold} size="large" />
        </View>
      </View>
    );
  }

  // 1. Landing Shell + LandingScreen & 3 Modals (templates/landing.html)
  if (location.id === 'landing') {
    return (
      <View style={styles.root}>
        <AmbientBackground variant="default" />
        <LandingLayout onOpenModal={(m) => setLandingModal(m)}>
          {(scrollControls) => (
            <LandingScreen
              scrollControls={scrollControls}
              activeModal={landingModal}
              onOpenModal={(m) => setLandingModal(m)}
              onCloseModal={() => setLandingModal(null)}
            />
          )}
        </LandingLayout>
      </View>
    );
  }

  // 2. Legal Monospace Shell + TermsScreen (Teal/Navy) & PrivacyScreen (Crimson/Navy)
  if (location.id === 'terms' || location.id === 'privacy') {
    return (
      <View style={styles.root}>
        <AmbientBackground variant={location.id} />
        <LegalLayout doc={location.id}>
          {location.id === 'terms' ? <TermsScreen /> : <PrivacyScreen />}
        </LegalLayout>
      </View>
    );
  }

  // 3. Workspace & Auth Shell (templates/app_layout.html)
  const activePage = getActiveWorkspacePage(location.id);
  return (
    <View style={styles.root}>
      <AmbientBackground variant="default" />
      <AppLayout activePage={activePage}>
        {location.id === 'login' && <LoginScreen />}
        {location.id === 'register' && <RegisterScreen />}
        {user && location.id === 'dashboard' && <DashboardScreen />}
        {user && location.id === 'expenses' && <ExpensesScreen />}
        {user && location.id === 'expense_add' && <ExpenseFormScreen mode="add" />}
        {user && location.id === 'expense_edit' && <ExpenseFormScreen mode="edit" />}
        {user && location.id === 'budgets' && <BudgetsScreen />}
        {user && location.id === 'wealth' && <WealthScreen />}
        {user && location.id === 'profile' && <ProfileScreen />}
      </AppLayout>
    </View>
  );
}

export default function App() {
  useEffect(() => {
    ensureWebFontsAndStyles();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RouterProvider>
          <StatusBar style="light" />
          <FinamoStage />
        </RouterProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.obsidian,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
});
