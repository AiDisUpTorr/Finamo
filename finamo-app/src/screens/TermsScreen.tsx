import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  CoinCircleIcon,
  PadlockClosedIcon,
  RefreshCycleIcon,
  ScaleBalanceIcon,
  ShieldCheckIcon,
} from '../components/brand/Icons';
import { useRouter } from '../navigation/router';
import { colors, fonts } from '../theme/tokens';

type ClauseIconVariant = 'electric' | 'gold' | 'emerald';

interface TermsClause {
  title: string;
  body: string;
  iconVariant: ClauseIconVariant;
  renderIcon: () => React.ReactNode;
}

// Exact 1:1 statusLabels from templates/terms.html lines 717–724
const STATUS_LABELS = [
  'Awaiting Review',
  'In Progress · Step 1',
  'In Progress · Step 2',
  'In Progress · Step 3',
  'Almost Ready',
  'All Clauses Approved',
] as const;

// Exact 1:1 untruncated clauses + SVG icons from templates/terms.html lines 572–673
const TERMS_CLAUSES: TermsClause[] = [
  {
    title: '1. Acceptance of Terms',
    iconVariant: 'electric',
    renderIcon: () => <ShieldCheckIcon size={22} color="#93C5FD" />,
    body: 'By accessing or creating a workspace on Finamo, you enter a confidential agreement with the company and agree to abide by these Terms and Conditions. If you disagree with any part of these terms, please discontinue use of the service.',
  },
  {
    title: '2. Use of Service',
    iconVariant: 'gold',
    renderIcon: () => <CoinCircleIcon size={22} color="#5EEAD4" />,
    body: 'Finamo empowers you to apply the EBI Rule—tracking Expenses, planning Budgets, and organizing Investments—with everyday clarity. The platform is an educational and personal visibility tool, not licensed brokerage, tax, or legal advice, and you are responsible for safeguarding your account credentials.',
  },
  {
    title: '3. User Data',
    iconVariant: 'emerald',
    renderIcon: () => <PadlockClosedIcon size={22} color="#2DD4BF" />,
    body: 'Every expense log, budget allocation, and asset-versus-liability entry you record remains strictly confidential between Finamo and you. You retain full ownership of your financial records, and we process them solely to power your personal Finamo command workspace.',
  },
  {
    title: '4. Limitations of Liability',
    iconVariant: 'electric',
    renderIcon: () => <ScaleBalanceIcon size={22} color="#93C5FD" />,
    body: 'Finamo is delivered on an "as is" and "as available" basis without warranties of any kind. To the maximum extent permitted by law, Finamo and its team are not liable for personal financial outcomes, market fluctuations, calculation discrepancies, or service interruptions.',
  },
  {
    title: '5. Changes to Terms',
    iconVariant: 'gold',
    renderIcon: () => <RefreshCycleIcon size={22} color="#5EEAD4" />,
    body: 'As new EBI planning tools and asset analytics roll out, we may update these Terms and Conditions to reflect platform improvements. Revised terms take effect upon publication on this page, and continued use confirms your ongoing agreement.',
  },
];

export function TermsScreen() {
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
  const allChecked = checkedCount === TERMS_CLAUSES.length;
  const pct = Math.round((checkedCount / TERMS_CLAUSES.length) * 100);

  const toggleClause = (idx: number) => {
    if (accepted) return;
    setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const toggleAll = () => {
    if (accepted) return;
    const next = !allChecked;
    setChecked(TERMS_CLAUSES.map(() => next));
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
          backgroundImage: 'linear-gradient(90deg, #2DD4BF 0%, #14B8A6 48%, #60A5FA 100%)',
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
          backgroundImage: 'linear-gradient(90deg, #1E40AF 0%, #2563EB 42%, #14B8A6 100%)',
        } as any)
      : undefined;

  const webAcceptBtn =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(135deg, #0D9488 0%, #0F766E 45%, #1E3A8A 100%)',
        } as any)
      : undefined;

  return (
    <View style={styles.page}>
      {/* Editorial Header */}
      <View style={styles.hero}>
        <Text style={styles.title}>
          Terms and{' '}
          <Text style={[styles.titleAccent, webAccentTitle]}>Conditions</Text>
        </Text>
        <Text style={styles.lead}>
          Clear, transparent governance built for calm wealth builders. Review and tick each clause
          below to confirm your confidential Finamo agreement.
        </Text>
        <View style={styles.switcher}>
          <Pressable onPress={() => navigate('/terms')} style={styles.switcherActive}>
            <Text style={styles.switcherActiveText}>Terms & Conditions</Text>
          </Pressable>
        </View>
      </View>

      {/* Live Review Progress Bar */}
      <View style={[styles.glassCard, styles.progressPanel, webCardBg]}>
        <View pointerEvents="none" style={styles.progressOrb} />
        <View style={styles.progressTop}>
          <Text style={styles.progressCaption}>FINAMO CLAUSE REVIEW</Text>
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

      {/* Five Interactive Glassmorphic Clauses */}
      <View style={styles.clausesStack}>
        {TERMS_CLAUSES.map((clause, idx) => {
          const isChecked = checked[idx];
          const iconTileStyle =
            clause.iconVariant === 'electric'
              ? styles.iconElectric
              : clause.iconVariant === 'gold'
              ? styles.iconGold
              : styles.iconEmerald;

          return (
            <Pressable
              key={clause.title}
              onPress={() => toggleClause(idx)}
              style={[
                styles.glassCard,
                styles.clauseCard,
                isChecked && styles.clauseCardChecked,
                webCardBg,
              ]}
            >
              <View style={styles.clauseLayout}>
                <View style={[styles.clauseIcon, iconTileStyle]}>{clause.renderIcon()}</View>
                <View style={styles.clauseContent}>
                  <View style={styles.clauseHead}>
                    <Text style={styles.clauseTitle}>{clause.title}</Text>
                    <View style={[styles.roundTick, isChecked && styles.roundTickChecked]}>
                      {isChecked ? <Text style={styles.tickGlyph}>✓</Text> : null}
                    </View>
                  </View>
                  <Text style={styles.clauseBody}>{clause.body}</Text>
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
            I confirm that I have read and approve all Important & Confidential conditions between
            the company and user.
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
            ✓ Conditions approved and accepted. Returning to Finamo...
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
  title: {
    color: colors.pureWhite,
    fontFamily: fonts.mono,
    fontSize: 36,
    fontWeight: '800',
    lineHeight: 44,
    letterSpacing: -0.9,
    textAlign: 'center',
    marginVertical: 10,
  },
  titleAccent: {
    color: colors.termsTealAccent,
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
    backgroundColor: colors.termsTeal,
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
    borderColor: 'rgba(20, 184, 166, 0.32)',
  },
  progressOrb: {
    position: 'absolute',
    top: -56,
    right: -48,
    width: 180,
    height: 180,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 184, 166, 0.16)',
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
    backgroundColor: 'rgba(13, 148, 136, 0.20)',
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.40)',
  },
  progressBadgeComplete: {
    backgroundColor: 'rgba(37, 99, 235, 0.24)',
    borderColor: 'rgba(96, 165, 250, 0.50)',
  },
  progressBadgeText: {
    color: '#5EEAD4',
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
    backgroundColor: colors.termsTealBright,
  },
  clausesStack: {
    gap: 18,
  },
  clauseCard: {
    paddingVertical: 25,
    paddingHorizontal: 26,
    borderLeftWidth: 3,
    borderLeftColor: 'rgba(20, 184, 166, 0.62)',
  },
  clauseCardChecked: {
    borderColor: 'rgba(20, 184, 166, 0.55)',
    borderLeftColor: '#2DD4BF',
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
    backgroundColor: 'rgba(13, 148, 136, 0.20)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.38)',
  },
  iconEmerald: {
    backgroundColor: 'rgba(20, 108, 136, 0.24)',
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.38)',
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
    borderColor: 'rgba(45, 212, 191, 0.55)',
    backgroundColor: 'rgba(6, 13, 31, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundTickChecked: {
    backgroundColor: colors.termsTeal,
    borderColor: '#2DD4BF',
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
    borderColor: 'rgba(20, 184, 166, 0.38)',
    borderLeftWidth: 3,
    borderLeftColor: '#14B8A6',
    gap: 18,
  },
  dockOrb: {
    position: 'absolute',
    bottom: -64,
    right: -48,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 184, 166, 0.14)',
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
    borderColor: 'rgba(94, 234, 212, 0.34)',
    backgroundColor: colors.termsTeal,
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
    color: '#5EEAD4',
    fontFamily: fonts.mono,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
});
