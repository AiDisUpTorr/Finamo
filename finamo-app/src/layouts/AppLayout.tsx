import React, { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ActiveWorkspacePage } from '../api/types';
import { FinamoLogo } from '../components/brand/FinamoLogo';
import { MenuIcon, PlusIcon } from '../components/brand/Icons';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../navigation/router';
import { colors, fonts } from '../theme/tokens';

interface AppLayoutProps {
  activePage?: ActiveWorkspacePage;
  children: React.ReactNode;
}

const WORKSPACE_TABS: { key: ActiveWorkspacePage; href: string; label: string }[] = [
  { key: 'dashboard', href: '/dashboard', label: 'Command' },
  { key: 'expenses', href: '/expenses', label: 'EBI Ledger' },
  { key: 'budgets', href: '/budgets', label: 'Budgets' },
  { key: 'wealth', href: '/wealth', label: 'Assets & Liabilities' },
  { key: 'profile', href: '/profile', label: 'Profile' },
];

export function AppLayout({ activePage, children }: AppLayoutProps) {
  const { user, signOut } = useAuth();
  const { navigate } = useRouter();
  const { width } = useWindowDimensions();

  const isLg = width >= 1024;
  const isMd = width >= 768;
  const isSm = width >= 640;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (isLg && mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }, [isLg, mobileMenuOpen]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const initial = (user?.name?.trim()?.[0] || 'F').toUpperCase();
  const firstName = user?.name?.trim()?.split(' ')?.[0] || 'User';

  const handleNav = (href: string) => {
    setMobileMenuOpen(false);
    navigate(href);
  };

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate('/login?logged_out=1');
  };

  const webNavbarBlur =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          boxShadow: '0 18px 50px rgba(0, 0, 0, 0.68)',
        } as any)
      : undefined;

  const webGoldGradient =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #D4AF37 0%, #FCD34D 100%)',
          boxShadow: '0 4px 18px rgba(212, 175, 55, 0.28)',
        } as any)
      : undefined;

  const webAvatarGradient =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(135deg, #4F8BFF 0%, #10B981 100%)',
        } as any)
      : undefined;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Fixed Floating Obsidian Pill Navbar (1:1 templates/app_layout.html) */}
      <View pointerEvents="box-none" style={styles.headerFixed}>
        <View style={[styles.navbar, webNavbarBlur]}>
          {/* Left: Isometric 3D Cube SVG Logo + Finamo + EBI Badge */}
          <Pressable
            onPress={() => handleNav('/')}
            style={styles.brandBtn}
            accessibilityRole="button"
          >
            <FinamoLogo size={36} uid="app-nav" />
            <Text style={styles.brandText}>Finamo</Text>
            {user && isSm && (
              <View style={styles.ebiBadge}>
                <Text style={styles.ebiBadgeText}>EBI</Text>
              </View>
            )}
          </Pressable>

          {/* Center: Segmented Workspace Pill Tabs (lg:flex when authenticated) */}
          {user && isLg && (
            <View style={styles.segmentedBar}>
              {WORKSPACE_TABS.map((tab) => {
                const active = activePage === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => handleNav(tab.href)}
                    style={[styles.segTab, active && styles.segTabActive]}
                  >
                    <Text style={[styles.segTabText, active && styles.segTabTextActive]}>
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Right Controls */}
          {user ? (
            <View style={styles.rightRow}>
              {isSm && (
                <Pressable
                  onPress={() => handleNav('/expenses/add')}
                  style={[styles.logEntryBtn, webGoldGradient]}
                >
                  <PlusIcon size={14} color={colors.obsidian} strokeWidth={2.5} />
                  <Text style={styles.logEntryText}>Log Entry</Text>
                </Pressable>
              )}

              {isMd && (
                <Pressable
                  onPress={() => handleNav('/profile')}
                  style={styles.monogramPill}
                  accessibilityLabel={user.name}
                >
                  <View style={[styles.avatarCircle, webAvatarGradient]}>
                    <Text style={styles.avatarInitial}>{initial}</Text>
                  </View>
                  <Text style={styles.firstNameText} numberOfLines={1}>
                    {firstName}
                  </Text>
                </Pressable>
              )}

              <Pressable onPress={handleSignOut} style={styles.signOutBtn}>
                <Text style={styles.signOutText}>Sign out</Text>
              </Pressable>

              {!isLg && (
                <Pressable
                  onPress={() => setMobileMenuOpen((v) => !v)}
                  style={styles.hamburgerBtn}
                  accessibilityLabel="Open menu"
                >
                  <MenuIcon size={20} color={colors.slate200} />
                </Pressable>
              )}
            </View>
          ) : (
            <View style={styles.rightRow}>
              {isSm && (
                <Pressable onPress={() => handleNav('/')} style={styles.unauthLink}>
                  <Text style={styles.unauthLinkText}>Overview</Text>
                </Pressable>
              )}
              <Pressable onPress={() => handleNav('/login')} style={styles.unauthSignIn}>
                <Text style={styles.unauthSignInText}>Sign in</Text>
              </Pressable>
              <Pressable onPress={() => handleNav('/register')} style={styles.unauthGetStarted}>
                <Text style={styles.unauthGetStartedText}>Get started</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {/* Mobile Glass Navigation Drawer (1:1 app_layout.html #mobileMenu) */}
      {user && mobileMenuOpen && !isLg && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable
            style={styles.drawerBackdrop}
            onPress={() => setMobileMenuOpen(false)}
          />
          <View style={[styles.mobileDrawer, webNavbarBlur]}>
            <Pressable onPress={() => handleNav('/dashboard')} style={styles.drawerItem}>
              <Text style={styles.drawerItemText}>Command Dashboard</Text>
            </Pressable>
            <Pressable onPress={() => handleNav('/expenses')} style={styles.drawerItem}>
              <Text style={styles.drawerItemText}>EBI Ledger</Text>
            </Pressable>
            <Pressable onPress={() => handleNav('/expenses/add')} style={styles.drawerItem}>
              <Text style={[styles.drawerItemText, { color: colors.gold }]}>+ Log New Entry</Text>
            </Pressable>
            <Pressable onPress={() => handleNav('/budgets')} style={styles.drawerItem}>
              <Text style={styles.drawerItemText}>Monthly Budgets</Text>
            </Pressable>
            <Pressable onPress={() => handleNav('/wealth')} style={styles.drawerItem}>
              <Text style={styles.drawerItemText}>Assets & Liabilities</Text>
            </Pressable>
            <Pressable onPress={() => handleNav('/profile')} style={styles.drawerItem}>
              <Text style={styles.drawerItemText}>Profile & Security</Text>
            </Pressable>

            <View style={styles.drawerDivider} />

            <Pressable onPress={handleSignOut} style={styles.drawerItem}>
              <Text style={[styles.drawerItemText, { color: colors.rose300 }]}>Sign out</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Main Workspace Stage + Minimal Obsidian Footer */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.mainStage}>{children}</View>

        <View style={styles.footer}>
          <View style={[styles.footerInner, isSm && styles.footerInnerRow]}>
            <View style={styles.footerBrand}>
              <FinamoLogo size={28} uid="app-ft" />
              <View>
                <Text style={styles.footerName}>Finamo</Text>
                <Text style={styles.footerTagline}>
                  Track every rupee. Let money work for you.
                </Text>
              </View>
            </View>

            <View style={styles.footerLinks}>
              <Pressable onPress={() => handleNav('/')}>
                <Text style={styles.footerLinkText}>Home</Text>
              </Pressable>
              <Pressable onPress={() => handleNav('/terms')}>
                <Text style={styles.footerLinkText}>Terms and Conditions</Text>
              </Pressable>
              <Pressable onPress={() => handleNav('/privacy')}>
                <Text style={styles.footerLinkText}>Privacy Policy</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  headerFixed: {
    position: 'absolute',
    top: 16,
    left: 0,
    right: 0,
    zIndex: 40,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  navbar: {
    width: '100%',
    maxWidth: 1152,
    backgroundColor: 'rgba(0, 0, 0, 0.90)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(209, 213, 219, 0.30)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandText: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  ebiBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  ebiBadgeText: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  segmentedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  segTab: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  segTabActive: {
    backgroundColor: colors.pureWhite,
  },
  segTabText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  segTabTextActive: {
    color: colors.obsidian,
    fontWeight: '700',
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  logEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.gold,
  },
  logEntryText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  monogramPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 6,
    paddingRight: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  avatarCircle: {
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: colors.obsidian,
    fontFamily: fonts.display,
    fontSize: 12,
    fontWeight: '700',
  },
  firstNameText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '500',
    maxWidth: 96,
  },
  signOutBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  signOutText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  hamburgerBtn: {
    padding: 8,
    borderRadius: 999,
  },
  unauthLink: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  unauthLinkText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '500',
  },
  unauthSignIn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  unauthSignInText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '600',
  },
  unauthGetStarted: {
    backgroundColor: colors.pureWhite,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
  },
  unauthGetStartedText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '600',
  },
  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 48,
  },
  mobileDrawer: {
    position: 'absolute',
    top: 78,
    left: 16,
    right: 16,
    maxWidth: 448,
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    padding: 16,
    zIndex: 50,
    gap: 4,
  },
  drawerItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
  },
  drawerItemText: {
    color: colors.slate100,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  drawerDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    marginVertical: 8,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: 108,
  },
  mainStage: {
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 48,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  footerInner: {
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 20,
  },
  footerInnerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  footerName: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 14,
    fontWeight: '700',
  },
  footerTagline: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    marginTop: 2,
  },
  footerLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 24,
  },
  footerLinkText: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
});
