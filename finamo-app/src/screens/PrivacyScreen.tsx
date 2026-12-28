import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  GlobeAltIcon,
  IdBadgeIcon,
  MailSimpleIcon,
  PresentationChartIcon,
  ServerStackIcon,
} from '../components/brand/Icons';
import { useRouter } from '../navigation/router';
import { colors, fonts } from '../theme/tokens';

type SafeguardIconVariant = 'electric' | 'gold' | 'emerald';

interface PrivacySafeguard {
  title: string;
  body: string;
  iconVariant: SafeguardIconVariant;
  renderIcon: () => React.ReactNode;
}

// Exact 1:1 statusLabels from templates/privacy.html lines 720–727
const STATUS_LABELS = [
  'Awaiting Review',
  'Reviewing · Safeguard 1',
  'Reviewing · Safeguard 2',
  'Reviewing · Safeguard 3',
  'Almost Verified',
  'All Safeguards Verified',
] as const;

// Exact 1:1 untruncated safeguards + SVG icons from templates/privacy.html lines 583–684
const PRIVACY_SAFEGUARDS: PrivacySafeguard[] = [
  {
    title: '1. Data We Collect',
    iconVariant: 'electric',
    renderIcon: () => <IdBadgeIcon size={22} color="#93C5FD" />,
    body: 'We collect only what is essential to run your Finamo EBI workspace: your profile name, email address, hashed password credentials, and the personal expense, budget, and asset records you voluntarily log.',
  },
  {
    title: '2. How We Use Your Data',
    iconVariant: 'gold',
    renderIcon: () => <PresentationChartIcon size={22} color="#FCA5A5" />,
    body: 'Your financial records remain strictly confidential between Finamo and you. We use your entries solely to authenticate your session, visualize spending leaks, compute EBI trajectories, and keep your balance insights responsive—never to sell or profile for advertisers.',
  },
  {
    title: '3. Data Storage',
    iconVariant: 'emerald',
    renderIcon: () => <ServerStackIcon size={22} color="#F87171" />,
    body: "Account credentials and transaction histories are stored in Finamo's protected database with salted password hashing and strict access boundaries. You retain full control to edit or permanently delete your entries at any time.",
  },
  {
    title: '4. Third Party Services',
    iconVariant: 'electric',
    renderIcon: () => <GlobeAltIcon size={22} color="#93C5FD" />,
    body: 'Finamo loads display typography via Google Fonts so interfaces render crisply across devices. We never transmit your private expense logs, liability breakdowns, or account balances to third-party data brokers or ad networks.',
  },
  {
    title: '5. Contact Us',
    iconVariant: 'gold',
    renderIcon: () => <MailSimpleIcon size={22} color="#FCA5A5" />,
    body: 'For questions regarding confidential data protection, data export or deletion requests, or security disclosures, reach the Finamo privacy desk directly at privacy@finamo.example.com.',
  },
];

export function PrivacyScreen() {
  const { navigate } = useRouter();
  const [checked, setChecked] = useState<boolean[]>([false, false, false, false, false]);
  const [accepted, setAccepted] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const checkedCount = checked.filter(Boolean).length;
  const allChecked = checkedCount === PRIVACY_SAFEGUARDS.length;
  const pct = Math.round((checkedCount / PRIVACY_SAFEGUARDS.length) * 100);

  const toggleSafeguard = (idx: number) => {
    if (accepted) return;
    setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const toggleAll = () => {
    if (accepted) return;
    const next = !allChecked;
    setChecked(PRIVACY_SAFEGUARDS.map(() => next));
  };

  const handleAccept = () => {
    if (!allChecked || accepted) return;
    setAccepted(true);
    timerRef.current = setTimeout(() => {
      navigate('/');
    }, 900);
  };

  const webAccentTitle =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #F87171 0%, #EF4444 48%, #60A5FA 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        } as any)
      : undefined;

  const webCardBg =
    Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(145deg, rgba(13, 29, 64, 0.78) 0%, rgba(8, 17, 38, 0.82) 100%)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
        } as any)
      : undefined;

  const webProgressFill =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #1E40AF 0%, #3B82F6 42%, #EF4444 100%)',
        } as any)
      : undefined;

  const webAcceptBtn =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 45%, #1E3A8A 100%)',
        } as any)
      : undefined;

  return (
    <View style={styles.page}>
      {/* Editorial Header */}
      <View style={styles.hero}>
        <View style={styles.privacyPill}>
          <View style={styles.pillDot} />
          <Text style={styles.privacyPillText}>PRIVACY AND CONCERNS</Text>
        </View>

        <Text style={styles.title}>
          Privacy{' '}
          <Text style={[styles.titleAccent, webAccentTitle]}>Policy</Text>
        </Text>

        <Text style={styles.lead}>
          Your Assets, Liabilities, and EBI habits belong strictly to you. Review each confidential
          data safeguard below and tick to approve.
        </Text>

        <View style={styles.switcher}>
          <Pressable onPress={() => navigate('/privacy')} style={styles.switcherActive}>
            <Text style={styles.switcherActiveText}>Privacy Policy</Text>
          </Pressable>
        </View>
      </View>

      {/* Live Privacy Safeguard Progress Bar */}
      <View style={[styles.glassCard, styles.progressPanel, webCardBg]}>
        <View pointerEvents="none" style={styles.progressOrb} />
        <View style={styles.progressTop}>
          <Text style={styles.progressCaption}>SAFEGUARD VERIFICATION</Text>
          <View style={[styles.progressBadge, allChecked && styles.progressBadgeComplete]}>
            <Text
              style={[
                styles.progressBadgeText,
                allChecked && styles.progressBadgeTextComplete,
              ]}
            >
              {STATUS_LABELS[checkedCount]}
            </Text>
          </View>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${pct}%` }, webProgressFill]} />
        </View>
      </View>

      {/* Five Interactive Glassmorphic Safeguards */}
      <View style={styles.clausesStack}>
        {PRIVACY_SAFEGUARDS.map((item, idx) => {
          const isChecked = checked[idx];
          const iconTileStyle =
            item.iconVariant === 'electric'
              ? styles.iconElectric
              : item.iconVariant === 'gold'
              ? styles.iconGold
              : styles.iconEmerald;

          return (
            <Pressable
              key={item.title}
              onPress={() => toggleSafeguard(idx)}
              style={[
                styles.glassCard,
                styles.privacyCard,
                isChecked && styles.privacyCardChecked,
                webCardBg,
              ]}
            >
              <View style={styles.clauseLayout}>
                <View style={[styles.clauseIcon, iconTileStyle]}>{item.renderIcon()}</View>
                <View style={styles.clauseContent}>
                  <View style={styles.clauseHead}>
                    <Text style={styles.clauseTitle}>{item.title}</Text>
                    <View style={[styles.roundTick, isChecked && styles.roundTickChecked]}>
                      {isChecked ? <Text style={styles.tickGlyph}>✓</Text> : null}
                    </View>
                  </View>
                  <Text style={styles.clauseBody}>{item.body}</Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Master Approval Dock */}
      <View style={[styles.glassCard, styles.approvalDock, webCardBg]}>
        <View pointerEvents="none" style={styles.dockOrb} />

        <Pressable onPress={toggleAll} style={styles.approvalLabelRow}>
          <View style={[styles.roundTick, allChecked && styles.roundTickChecked]}>
            {allChecked ? <Text style={styles.tickGlyph}>✓</Text> : null}
          </View>
          <Text style={styles.approvalLabelText}>
            I confirm that I have read and approve all Important & Confidential privacy safeguards
            between the company and user.
          </Text>
        </Pressable>

        <Pressable
          onPress={handleAccept}
          disabled={!allChecked || accepted}
          style={[
            styles.btnAccept,
            webAcceptBtn,
            (!allChecked || accepted) && styles.btnAcceptDisabled,
          ]}
        >
          <Text style={styles.btnAcceptText}>
            I accept and Agreed To Proceed with Conditions
          </Text>
        </Pressable>

        {accepted ? (
          <Text style={styles.approvalStatus}>
            ✓ Privacy Policy approved and accepted. Returning to Finamo...
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: 20,
  },
  hero: {
    alignItems: 'center',
    maxWidth: 700,
    alignSelf: 'center',
    marginBottom: 14,
  },
  privacyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.42)',
    backgroundColor: 'rgba(110, 34, 62, 0.36)',
  },
  pillDot: {
    width: 6,
    height: 6,
    borderRadius: 99,
    backgroundColor: colors.privacyRedSoftText,
  },
  privacyPillText: {
    color: colors.privacyRedSoftText,
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
  },
  title: {
    color: colors.pureWhite,
    fontFamily: fonts.mono,
    fontSize: 36,
    fontWeight: '800',
    lineHeight: 44,
    letterSpacing: -0.9,
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 12,
  },
  titleAccent: {
    color: colors.privacyRedAccent,
  },
  lead: {
    color: colors.slate300,
    fontFamily: fonts.mono,
    fontSize: 14,
    lineHeight: 24,
    textAlign: 'center',
  },
  switcher: {
    flexDirection: 'row',
    padding: 5,
    marginTop: 20,
    borderRadius: 12,
    backgroundColor: 'rgba(8, 18, 42, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.28)',
  },
  switcherActive: {
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 9,
    backgroundColor: colors.privacyRed,
  },
  switcherActiveText: {
    color: colors.pureWhite,
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '600',
  },
  glassCard: {
    backgroundColor: colors.legalNavyCard,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.legalNavyBorder,
    position: 'relative',
    overflow: 'hidden',
  },
  progressPanel: {
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderColor: 'rgba(239, 68, 68, 0.30)',
  },
  progressOrb: {
    position: 'absolute',
    top: -56,
    right: -48,
    width: 180,
    height: 180,
    borderRadius: 999,
    backgroundColor: 'rgba(220, 38, 38, 0.16)',
  },
  progressTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  progressCaption: {
    color: '#93C5FD',
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
  },
  progressBadge: {
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: 'rgba(220, 38, 38, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.38)',
  },
  progressBadgeComplete: {
    backgroundColor: 'rgba(37, 99, 235, 0.24)',
    borderColor: 'rgba(96, 165, 250, 0.50)',
  },
  progressBadgeText: {
    color: '#FCA5A5',
    fontFamily: fonts.mono,
    fontSize: 12,
    fontWeight: '600',
  },
  progressBadgeTextComplete: {
    color: '#BFDBFE',
  },
  progressTrack: {
    width: '100%',
    height: 7,
    borderRadius: 8,
    backgroundColor: 'rgba(6, 13, 31, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 8,
    backgroundColor: colors.privacyRedBright,
  },
  clausesStack: {
    gap: 18,
  },
  privacyCard: {
    paddingVertical: 25,
    paddingHorizontal: 26,
    borderLeftWidth: 3,
    borderLeftColor: 'rgba(239, 68, 68, 0.62)',
  },
  privacyCardChecked: {
    borderColor: 'rgba(239, 68, 68, 0.55)',
    borderLeftColor: '#EF4444',
  },
  clauseLayout: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 18,
  },
  clauseIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconElectric: {
    backgroundColor: 'rgba(30, 64, 175, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(96, 165, 250, 0.38)',
  },
  iconGold: {
    backgroundColor: 'rgba(220, 38, 38, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.38)',
  },
  iconEmerald: {
    backgroundColor: 'rgba(120, 50, 110, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.36)',
  },
  clauseContent: {
    flex: 1,
    gap: 8,
  },
  clauseHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  clauseTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.mono,
    fontSize: 17,
    fontWeight: '700',
    flex: 1,
  },
  clauseBody: {
    color: colors.slate300,
    fontFamily: fonts.mono,
    fontSize: 13.5,
    lineHeight: 23,
  },
  roundTick: {
    width: 26,
    height: 26,
    borderRadius: 999,
    borderWidth: 1.8,
    borderColor: 'rgba(248, 113, 113, 0.55)',
    backgroundColor: 'rgba(6, 13, 31, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundTickChecked: {
    backgroundColor: colors.privacyRed,
    borderColor: '#F87171',
  },
  tickGlyph: {
    color: colors.pureWhite,
    fontFamily: fonts.mono,
    fontSize: 13,
    fontWeight: '800',
  },
  approvalDock: {
    marginTop: 6,
    paddingVertical: 28,
    paddingHorizontal: 28,
    borderColor: 'rgba(239, 68, 68, 0.38)',
    borderLeftWidth: 3,
    borderLeftColor: '#EF4444',
    gap: 18,
  },
  dockOrb: {
    position: 'absolute',
    bottom: -64,
    right: -48,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(220, 38, 38, 0.14)',
  },
  approvalLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  approvalLabelText: {
    flex: 1,
    color: colors.white,
    fontFamily: fonts.mono,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '500',
  },
  btnAccept: {
    width: '100%',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(252, 165, 165, 0.32)',
    backgroundColor: colors.privacyRed,
    alignItems: 'center',
  },
  btnAcceptDisabled: {
    opacity: 0.36,
  },
  btnAcceptText: {
    color: colors.pureWhite,
    fontFamily: fonts.mono,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  approvalStatus: {
    color: '#FCA5A5',
    fontFamily: fonts.mono,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
