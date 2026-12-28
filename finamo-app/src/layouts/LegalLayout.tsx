import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FinamoLogo } from '../components/brand/FinamoLogo';
import { useRouter } from '../navigation/router';
import { colors, fonts } from '../theme/tokens';

interface LegalLayoutProps {
  doc: 'terms' | 'privacy';
  children: React.ReactNode;
}

export function LegalLayout({ doc, children }: LegalLayoutProps) {
  const { navigate } = useRouter();
  const isTerms = doc === 'terms';

  const navBorderColor = isTerms
    ? 'rgba(20, 184, 166, 0.36)'
    : 'rgba(239, 68, 68, 0.34)';
  const brandDiamondColor = isTerms ? colors.termsTealBright : colors.privacyRedBright;

  const webNavbarStyle =
    Platform.OS === 'web'
      ? ({
          backgroundImage: isTerms
            ? 'linear-gradient(135deg, rgba(11, 24, 54, 0.92) 0%, rgba(18, 37, 78, 0.90) 62%, rgba(13, 108, 102, 0.78) 100%)'
            : 'linear-gradient(135deg, rgba(11, 24, 54, 0.92) 0%, rgba(18, 37, 78, 0.90) 62%, rgba(92, 19, 31, 0.78) 100%)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: isTerms
            ? '0 14px 36px rgba(3, 7, 18, 0.55), 0 0 22px rgba(13, 148, 136, 0.24), inset 0 1px 0 rgba(255, 255, 255, 0.1)'
            : '0 14px 36px rgba(3, 7, 18, 0.55), 0 0 22px rgba(30, 58, 138, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
        } as any)
      : undefined;

  const webFooterStyle =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(135deg, rgba(11, 24, 54, 0.82), rgba(8, 17, 38, 0.86))',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
        } as any)
      : undefined;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Sticky Curved Legal Navbar — Logo Only, Nav Links Hidden (1:1 terms.html & privacy.html) */}
      <View style={styles.headerWrap}>
        <View
          style={[
            styles.navbar,
            {
              borderColor: navBorderColor,
              backgroundColor: isTerms ? 'rgba(13, 35, 68, 0.94)' : 'rgba(24, 24, 58, 0.94)',
            },
            webNavbarStyle,
          ]}
        >
          <Pressable
            onPress={() => navigate('/')}
            style={styles.brandRow}
            accessibilityRole="button"
          >
            <FinamoLogo size={36} uid={`legal-${doc}`} />
            <Text style={styles.brandName}>Finamo</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.legalShell}>{children}</View>

        {/* Curved Legal Footer Container (1:1 base.html + terms.html / privacy.html) */}
        <View style={[styles.footerBox, webFooterStyle]}>
          <View style={styles.footerInner}>
            <View style={styles.footerBrand}>
              <Text style={[styles.brandDiamond, { color: brandDiamondColor }]}>◈</Text>
              <View>
                <Text style={styles.footerName}>Finamo</Text>
                <Text style={styles.footerCopy}>Track every rupee. Own your finances.</Text>
              </View>
            </View>

            <View style={styles.footerLinks}>
              <Pressable onPress={() => navigate('/terms')}>
                <Text style={styles.footerLink}>Terms and Conditions</Text>
              </Pressable>
              <Pressable onPress={() => navigate('/privacy')}>
                <Text style={styles.footerLink}>Privacy Policy</Text>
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
  headerWrap: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    alignItems: 'center',
    zIndex: 40,
  },
  navbar: {
    width: '100%',
    maxWidth: 960,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandName: {
    color: colors.white,
    fontFamily: fonts.mono,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingTop: 18,
    paddingBottom: 32,
  },
  legalShell: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingBottom: 36,
  },
  footerBox: {
    width: '100%',
    maxWidth: 920,
    alignSelf: 'center',
    marginHorizontal: 16,
    paddingVertical: 26,
    paddingHorizontal: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.legalNavyBorder,
    backgroundColor: colors.legalNavyCard,
  },
  footerInner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  footerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandDiamond: {
    fontFamily: fonts.mono,
    fontSize: 20,
    fontWeight: '700',
  },
  footerName: {
    color: colors.pureWhite,
    fontFamily: fonts.mono,
    fontSize: 15,
    fontWeight: '700',
  },
  footerCopy: {
    color: colors.slate400,
    fontFamily: fonts.mono,
    fontSize: 12,
    marginTop: 2,
  },
  footerLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
  },
  footerLink: {
    color: colors.blue300,
    fontFamily: fonts.mono,
    fontSize: 13,
  },
});
