import React, { useCallback, useEffect, useRef, useState } from 'react';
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
import { FinamoLogo } from '../components/brand/FinamoLogo';
import { MenuIcon } from '../components/brand/Icons';
import { useAuth } from '../context/AuthContext';
import { useRouter } from '../navigation/router';
import { colors, fonts } from '../theme/tokens';

export type LandingSectionId = 'top' | 'ebi-rule' | 'balance' | 'wisdom' | 'tutorial';
export type LandingModalId = 'signin' | 'start' | 'tutorial';

export interface LandingScrollControls {
  registerSection: (id: LandingSectionId, y: number) => void;
  scrollToSection: (id: LandingSectionId) => void;
}

interface LandingLayoutProps {
  onOpenModal: (modal: LandingModalId) => void;
  children: (controls: LandingScrollControls) => React.ReactNode;
}

export function LandingLayout({ onOpenModal, children }: LandingLayoutProps) {
  const { user, signOut } = useAuth();
  const { navigate } = useRouter();
  const { width } = useWindowDimensions();
  const isMd = width >= 768;
  const isSm = width >= 640;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const scrollRef = useRef<ScrollView | null>(null);
  const sectionOffsets = useRef<Record<LandingSectionId, number>>({
    top: 0,
    'ebi-rule': 0,
    balance: 0,
    wisdom: 0,
    tutorial: 0,
  });

  const registerSection = useCallback((id: LandingSectionId, y: number) => {
    sectionOffsets.current[id] = y;
  }, []);

  const scrollToSection = useCallback((id: LandingSectionId) => {
    setMobileMenuOpen(false);
    const targetY = id === 'top' ? 0 : Math.max(0, (sectionOffsets.current[id] || 0) - 24);
    scrollRef.current?.scrollTo({ y: targetY, animated: true });
  }, []);

  useEffect(() => {
    if (isMd && mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }, [isMd, mobileMenuOpen]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate('/login?logged_out=1');
  };

  const webNavbarBlur =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: '0 18px 50px rgba(0, 0, 0, 0.65)',
        } as any)
      : undefined;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Fixed Floating Black Rounded Pill Navbar (1:1 templates/landing.html) */}
      <View pointerEvents="box-none" style={styles.headerFixed}>
        <View style={[styles.navbar, webNavbarBlur]}>
          {/* Left: Isometric 3D Cube SVG Logo + Finamo Wordmark */}
          <Pressable
            onPress={() => scrollToSection('top')}
            style={styles.brandBtn}
            accessibilityRole="button"
          >
            <FinamoLogo size={36} uid="landing-nav" />
            <Text style={styles.brandText}>Finamo</Text>
          </Pressable>

          {/* Center: Desktop Jump Links (Task / Module / Word / Insight) */}
          {isMd && (
            <View style={styles.centerJumpRow}>
              <Pressable onPress={() => scrollToSection('ebi-rule')} style={styles.jumpLink}>
                <Text style={styles.jumpLinkText}>Task</Text>
              </Pressable>
              <Pressable onPress={() => scrollToSection('balance')} style={styles.jumpLink}>
                <Text style={styles.jumpLinkText}>Module</Text>
              </Pressable>
              <Pressable onPress={() => scrollToSection('wisdom')} style={styles.jumpLink}>
                <Text style={styles.jumpLinkText}>Word</Text>
              </Pressable>
              <Pressable onPress={() => scrollToSection('tutorial')} style={styles.jumpLink}>
                <Text style={styles.jumpLinkText}>Insight</Text>
              </Pressable>
            </View>
          )}

          {/* Right: Auth / Workspace Controls + Mobile Hamburger */}
          <View style={styles.rightControls}>
            {user ? (
              <>
                <Pressable onPress={() => navigate('/dashboard')} style={styles.whitePillBtn}>
                  <Text style={styles.whitePillText}>Dashboard</Text>
                </Pressable>
                {isSm && (
                  <Pressable onPress={handleSignOut} style={styles.ghostPillBtn}>
                    <Text style={styles.ghostPillText}>Sign out</Text>
                  </Pressable>
                )}
              </>
            ) : (
              <>
                {isSm && (
                  <Pressable
                    onPress={() => onOpenModal('signin')}
                    style={styles.ghostPillBtn}
                  >
                    <Text style={styles.ghostPillText}>Sign in</Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => onOpenModal('start')}
                  style={styles.whitePillBtn}
                >
                  <Text style={styles.whitePillText}>Get started</Text>
                </Pressable>
              </>
            )}

            {!isMd && (
              <Pressable
                onPress={() => setMobileMenuOpen((v) => !v)}
                style={styles.hamburgerBtn}
                accessibilityLabel="Open menu"
              >
                <MenuIcon size={20} color={colors.slate200} />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* Mobile Dropdown Glass Drawer (1:1 landing.html #mobileMenu) */}
      {mobileMenuOpen && !isMd && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          <Pressable
            style={styles.drawerBackdrop}
            onPress={() => setMobileMenuOpen(false)}
          />
          <View style={[styles.mobileDrawer, webNavbarBlur]}>
            <Pressable
              onPress={() => scrollToSection('ebi-rule')}
              style={styles.drawerItem}
            >
              <Text style={styles.drawerItemText}>EBI Rule</Text>
            </Pressable>
            <Pressable
              onPress={() => scrollToSection('balance')}
              style={styles.drawerItem}
            >
              <Text style={styles.drawerItemText}>Assets & Liabilities</Text>
            </Pressable>
            <Pressable
              onPress={() => scrollToSection('wisdom')}
              style={styles.drawerItem}
            >
              <Text style={styles.drawerItemText}>Buffett Wisdom</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMobileMenuOpen(false);
                onOpenModal('tutorial');
              }}
              style={styles.drawerItem}
            >
              <Text style={styles.drawerItemText}>Finamo tutorial</Text>
            </Pressable>

            <View style={styles.drawerDivider} />

            {user ? (
              <>
                <Pressable
                  onPress={() => {
                    setMobileMenuOpen(false);
                    navigate('/dashboard');
                  }}
                  style={styles.drawerItem}
                >
                  <Text style={styles.drawerItemText}>Dashboard</Text>
                </Pressable>
                <Pressable onPress={handleSignOut} style={styles.drawerItem}>
                  <Text style={[styles.drawerItemText, { color: colors.rose300 }]}>Sign out</Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                onPress={() => {
                  setMobileMenuOpen(false);
                  onOpenModal('signin');
                }}
                style={styles.drawerItem}
              >
                <Text style={styles.drawerItemText}>Sign in</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Main Scrollable Stage + Minimal Landing Footer */}
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.mainWrap}>
          {children({ registerSection, scrollToSection })}
        </View>

        <View style={styles.footer}>
          <View style={[styles.footerInner, isSm && styles.footerInnerRow]}>
            <View style={styles.footerBrand}>
              <FinamoLogo size={32} uid="landing-ft" />
              <View>
                <Text style={styles.footerName}>Finamo</Text>
                <Text style={styles.footerTagline}>Let Money Work For You</Text>
              </View>
            </View>

            <View style={styles.footerLinks}>
              <Pressable onPress={() => scrollToSection('ebi-rule')}>
                <Text style={styles.footerLinkText}>EBI Rule</Text>
              </Pressable>
              <Pressable onPress={() => scrollToSection('balance')}>
                <Text style={styles.footerLinkText}>Assets & Liabilities</Text>
              </Pressable>
              <Pressable onPress={() => scrollToSection('wisdom')}>
                <Text style={styles.footerLinkText}>Buffett Wisdom</Text>
              </Pressable>
              <Pressable onPress={() => onOpenModal('tutorial')}>
                <Text style={styles.footerLinkText}>Finamo tutorial</Text>
              </Pressable>
              <Pressable onPress={() => navigate('/terms')}>
                <Text style={styles.footerLinkText}>Terms and Conditions</Text>
              </Pressable>
              <Pressable onPress={() => navigate('/privacy')}>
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
    maxWidth: 1024,
    backgroundColor: 'rgba(0, 0, 0, 0.90)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(209, 213, 219, 0.40)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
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
  centerJumpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 24,
  },
  jumpLink: {
    paddingVertical: 4,
  },
  jumpLinkText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '500',
  },
  rightControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ghostPillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  ghostPillText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  whitePillBtn: {
    backgroundColor: colors.pureWhite,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
  },
  whitePillText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  hamburgerBtn: {
    padding: 8,
    borderRadius: 999,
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
    borderColor: 'rgba(209, 213, 219, 0.35)',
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
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginVertical: 8,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: 96,
  },
  mainWrap: {
    width: '100%',
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
    paddingVertical: 40,
    paddingHorizontal: 24,
    marginTop: 32,
  },
  footerInner: {
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    alignItems: 'center',
    gap: 24,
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
    fontSize: 16,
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
    gap: 22,
  },
  footerLinkText: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 13,
  },
});
