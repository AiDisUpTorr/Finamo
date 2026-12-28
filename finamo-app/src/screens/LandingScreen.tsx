import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { API_BASE_URL } from '../api/client';
import type { EbiBucket } from '../api/types';
import {
  CheckIcon,
  ChevronDownIcon,
  ClockCircleIcon,
  CloseIcon,
  CreditCardIcon,
  PlayTriangleIcon,
  TrendingUpIcon,
} from '../components/brand/Icons';
import { BalanceBeam } from '../components/charts/BalanceBeam';
import { GlassSurface } from '../components/ui/GlassSurface';
import { FlashBanner, InputLux, KickerPill } from '../components/ui/LuxControls';
import { useAuth } from '../context/AuthContext';
import type { LandingModalId, LandingScrollControls } from '../layouts/LandingLayout';
import { buildHref, useRouter } from '../navigation/router';
import { colors, fonts } from '../theme/tokens';

type DashTabKey = 'assets' | 'liabilities' | 'expense' | 'budget' | 'invest';

interface DashPreviewConfig {
  label: string;
  title: string;
  badge: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  stroke: string;
  line: string;
  area: string;
  cx: number;
  cy: number;
  segA: string;
  segB: string;
  segC: string;
  donutLabel: string;
  arcStatus: string;
  arcOffset: number;
  arcColor: string;
  arcCaption: string;
  chips: string[];
}

// Exact 1:1 dashData from templates/landing.html lines 783–860
const DASH_DATA: Record<DashTabKey, DashPreviewConfig> = {
  assets: {
    label: 'Assets',
    title: 'Asset Growth Momentum',
    badge: 'Growing',
    badgeBg: colors.emeraldSoft,
    badgeBorder: colors.emeraldBorder,
    badgeText: colors.emerald300,
    stroke: '#10B981',
    line: 'M0,115 C70,108 110,82 175,78 C240,74 285,42 350,30 C385,24 405,18 420,14',
    area: 'M0,115 C70,108 110,82 175,78 C240,74 285,42 350,30 C385,24 405,18 420,14 L420,140 L0,140 Z',
    cx: 420,
    cy: 14,
    segA: '124 226',
    segB: '60 226',
    segC: '28 226',
    donutLabel: 'Emergency reserve, equity core & cash flow.',
    arcStatus: 'Strong',
    arcOffset: 32,
    arcColor: '#10B981',
    arcCaption: 'Assets steadily outweigh short-term obligations.',
    chips: ['Compounding', 'Protected', 'Liquid Reserve'],
  },
  liabilities: {
    label: 'Liabilities',
    title: 'Liability Watch & Control',
    badge: 'Watch Bills',
    badgeBg: colors.roseSoft,
    badgeBorder: colors.roseBorder,
    badgeText: colors.rose300,
    stroke: '#F43F5E',
    line: 'M0,44 C70,50 115,72 180,68 C245,64 295,94 355,98 C385,100 405,108 420,112',
    area: 'M0,44 C70,50 115,72 180,68 C245,64 295,94 355,98 C385,100 405,108 420,112 L420,140 L0,140 Z',
    cx: 420,
    cy: 112,
    segA: '70 226',
    segB: '92 226',
    segC: '44 226',
    donutLabel: 'Prioritize clearing carryover & due alerts.',
    arcStatus: 'Reducing',
    arcOffset: 108,
    arcColor: '#F43F5E',
    arcCaption: 'Early payoff shields you from compounding penalties.',
    chips: ['Watch Bills', 'Clear Carryover', 'Protect Credit'],
  },
  expense: {
    label: 'Expense',
    title: 'Daily Expense Visibility',
    badge: 'Controlled',
    badgeBg: colors.electricSoft,
    badgeBorder: colors.electricBorder,
    badgeText: colors.blue300,
    stroke: '#4F8BFF',
    line: 'M0,76 C65,68 125,88 190,74 C255,60 315,78 370,66 C395,62 410,60 420,58',
    area: 'M0,76 C65,68 125,88 190,74 C255,60 315,78 370,66 C395,62 410,60 420,58 L420,140 L0,140 Z',
    cx: 420,
    cy: 58,
    segA: '96 226',
    segB: '76 226',
    segC: '40 226',
    donutLabel: 'Essentials, recurring bills & mindful lifestyle.',
    arcStatus: 'Steady',
    arcOffset: 68,
    arcColor: '#4F8BFF',
    arcCaption: 'Recurring leaks surfaced before month end.',
    chips: ['Controlled', 'Tracked Daily', 'Leak-Free'],
  },
  budget: {
    label: 'Budget',
    title: 'Proactive Budget Blueprint',
    badge: 'Balanced',
    badgeBg: colors.goldSoft,
    badgeBorder: colors.goldBorder,
    badgeText: colors.amber200,
    stroke: '#D4AF37',
    line: 'M0,90 C75,86 140,76 210,72 C280,68 345,58 420,48',
    area: 'M0,90 C75,86 140,76 210,72 C280,68 345,58 420,48 L420,140 L0,140 Z',
    cx: 420,
    cy: 48,
    segA: '110 226',
    segB: '56 226',
    segC: '48 226',
    donutLabel: 'Upcoming bills reserved cleanly ahead of time.',
    arcStatus: 'Aligned',
    arcOffset: 48,
    arcColor: '#D4AF37',
    arcCaption: 'Every commitment assigned a dedicated lane.',
    chips: ['Balanced', 'Alert Ready', 'Bill-Proof'],
  },
  invest: {
    label: 'Invest',
    title: 'Long-Term Invest Curve',
    badge: 'Compounding',
    badgeBg: colors.emeraldSoft,
    badgeBorder: colors.emeraldBorder,
    badgeText: colors.emerald300,
    stroke: '#10B981',
    line: 'M0,124 C80,120 150,104 220,86 C295,66 360,34 420,10',
    area: 'M0,124 C80,120 150,104 220,86 C295,66 360,34 420,10 L420,140 L0,140 Z',
    cx: 420,
    cy: 10,
    segA: '138 226',
    segB: '48 226',
    segC: '24 226',
    donutLabel: 'Diversified long-horizon compounding focus.',
    arcStatus: 'Thriving',
    arcOffset: 22,
    arcColor: '#10B981',
    arcCaption: 'Consistent habits let money work quietly for you.',
    chips: ['Compounding', 'Patient Capital', 'Future Ready'],
  },
};

const PRO_ITEMS = [
  {
    title: 'Proactive bill alerts',
    desc: 'Know what is due long before a deadline turns into a penalty.',
  },
  {
    title: 'Calm surplus investing',
    desc: 'Consistent budgeting frees capital for appreciating assets.',
  },
  {
    title: 'Zero late-fee surprises',
    desc: 'Clear asset-to-liability visibility removes reactive panic.',
  },
];

const BILL_ITEMS = [
  {
    title: 'Mounting late notices',
    desc: 'Unplanned expenses quietly snowball into overdue penalties.',
  },
  {
    title: 'Surprise liabilities',
    desc: 'Rolling balances and forgotten subscriptions erode cash flow.',
  },
  {
    title: 'Constant financial stress',
    desc: 'Chasing bills leaves zero energy for investing or growth.',
  },
];

const ASSET_CHIPS = [
  'Emergency Reserve',
  'Index Portfolio',
  'Skill Capital',
  'Appreciating Property',
  'Debt-Free Cash Flow',
];

const LIABILITY_CHIPS = [
  'Credit Card Carryover',
  'Overdue Utility Bills',
  'Impulse Subscriptions',
  'Unplanned EMIs',
  'Late-Fee Penalties',
];

const YOUTUBE_EMBED_URL = 'https://www.youtube.com/embed/M7lc1UVf-VE';
const YOUTUBE_WATCH_URL = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';

interface LandingScreenProps {
  scrollControls: LandingScrollControls;
  activeModal: LandingModalId | null;
  onOpenModal: (modal: LandingModalId) => void;
  onCloseModal: () => void;
}

export function LandingScreen({
  scrollControls,
  activeModal,
  onOpenModal,
  onCloseModal,
}: LandingScreenProps) {
  const { signIn, meta } = useAuth();
  const { navigate } = useRouter();
  const { width } = useWindowDimensions();

  const isLg = width >= 1024;
  const isMd = width >= 768;
  const isSm = width >= 600;

  // Interactive Hero Command Preview state
  const [dashTab, setDashTab] = useState<DashTabKey>('assets');
  // EBI Trajectory comparison mode
  const [isProMode, setIsProMode] = useState(true);
  // Interactive Balance Beam playground chips (seeded 1:1 with landing.html)
  const [selectedAssets, setSelectedAssets] = useState<string[]>([ASSET_CHIPS[0]]);
  const [selectedLiabilities, setSelectedLiabilities] = useState<string[]>([LIABILITY_CHIPS[0]]);

  // Sign In Modal state
  const [signinEmail, setSigninEmail] = useState('');
  const [signinPass, setSigninPass] = useState('');
  const [signinError, setSigninError] = useState<string | null>(null);
  const [signinLoading, setSigninLoading] = useState(false);

  // Get Started Modal state
  const [startFocus, setStartFocus] = useState<EbiBucket>('Expense');

  useEffect(() => {
    if (activeModal === 'signin') {
      setSigninError(null);
    }
  }, [activeModal]);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || !activeModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseModal();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [activeModal, onCloseModal]);

  const d = DASH_DATA[dashTab];

  const toggleAssetChip = (item: string) => {
    setSelectedAssets((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const toggleLiabilityChip = (item: string) => {
    setSelectedLiabilities((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const beamDiff = selectedLiabilities.length - selectedAssets.length;
  const beamTilt = Math.max(-14, Math.min(14, beamDiff * 4.5));
  const beamVerdict =
    selectedAssets.length > selectedLiabilities.length
      ? 'Asset-Driven Freedom'
      : selectedLiabilities.length > selectedAssets.length
      ? 'Liability Bill Risk'
      : 'Balanced Start';
  const beamTone: 'emerald' | 'danger' | 'gold' =
    selectedAssets.length > selectedLiabilities.length
      ? 'emerald'
      : selectedLiabilities.length > selectedAssets.length
      ? 'danger'
      : 'gold';

  const trajColor = isProMode ? '#10B981' : '#F43F5E';
  const trajLine = isProMode
    ? 'M0,128 C90,118 150,96 225,78 C300,60 365,30 460,12'
    : 'M0,26 C85,34 155,66 235,84 C315,102 385,126 460,136';
  const trajArea = `${trajLine} L460,150 L0,150 Z`;

  const handleSignInModalSubmit = async () => {
    if (!signinEmail.trim() || !signinPass) {
      setSigninError('Please enter your email and password.');
      return;
    }
    setSigninLoading(true);
    setSigninError(null);
    try {
      await signIn(signinEmail.trim(), signinPass);
      onCloseModal();
      navigate('/dashboard');
    } catch (err: any) {
      setSigninError(err?.message || 'Invalid email or password.');
    } finally {
      setSigninLoading(false);
    }
  };

  const handleOAuthClick = (provider: 'google' | 'github') => {
    if (!meta.oauth_enabled?.[provider]) {
      const label = provider === 'google' ? 'Google' : 'Github';
      const upper = provider.toUpperCase();
      const msg = `${label} OAuth 2.0 is ready — add ${upper}_CLIENT_ID and ${upper}_CLIENT_SECRET in .env to enable it.`;
      onCloseModal();
      navigate(buildHref('/login', { error: msg }));
      return;
    }
    void Linking.openURL(`${API_BASE_URL}/auth/oauth/${provider}`);
  };

  const handleStartModalSubmit = () => {
    onCloseModal();
    navigate(buildHref('/register', { focus: startFocus }));
  };

  const webPulseStyle =
    Platform.OS === 'web'
      ? ({ animation: 'finamoRingPulse 3.2s ease-in-out infinite' } as any)
      : undefined;

  const webHeroGradientText =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #FFFFFF 0%, #F1F5F9 48%, #D4AF37 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        } as any)
      : undefined;

  const webGoldBtn =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #D4AF37 0%, #FCD34D 100%)',
        } as any)
      : undefined;

  return (
    <View style={styles.container}>
      {/* ================= 1. HERO SECTION ================= */}
      <View
        onLayout={(e) => scrollControls.registerSection('top', e.nativeEvent.layout.y)}
        style={styles.heroSection}
      >
        <View style={[styles.heroGrid, isLg && styles.heroGridLg]}>
          {/* Left 5 Cols: Headline, Subtitle & Tutorial Trigger */}
          <View style={[styles.heroLeft, isLg && { flex: 5 }]}>
            <KickerPill label="Expense · Budget · Invest" color={colors.gold} />

            <View>
              <Text style={[styles.heroTitle, isSm && styles.heroTitleSm]}>Let Money</Text>
              <Text
                style={[
                  styles.heroTitle,
                  isSm && styles.heroTitleSm,
                  { color: colors.gold },
                  webHeroGradientText,
                ]}
              >
                Work For You
              </Text>
            </View>

            <Text style={styles.heroSubtitle}>
              Master your Assets and Liabilities using the EBI Rule — Expense, Budget & Invest.
              Become a financial pro, or get buried by unpaid bills.
            </Text>

            <View style={styles.heroCtaWrap}>
              <Pressable
                onPress={() => onOpenModal('tutorial')}
                style={styles.heroTutorialBtn}
              >
                <View style={styles.smallPlayCircle}>
                  <PlayTriangleIcon size={12} color={colors.midnight} />
                </View>
                <Text style={styles.heroTutorialBtnText}>Finamo tutorial</Text>
              </Pressable>
            </View>
          </View>

          {/* Center 1 Col: Glowing Circular Glass Play Trigger (lg:flex) */}
          {isLg && (
            <View style={styles.heroCenterCol}>
              <Pressable
                onPress={() => onOpenModal('tutorial')}
                accessibilityLabel="Play Finamo tutorial"
                style={[styles.centerPlayBtn, webPulseStyle]}
              >
                <View style={{ marginLeft: 3 }}>
                  <PlayTriangleIcon size={24} color={colors.midnight} />
                </View>
              </Pressable>
            </View>
          )}

          {/* Right 6 Cols: Interactive Dark Glassmorphic Wealth Dashboard Centerpiece */}
          <View style={[isLg && { flex: 6 }]}>
            <GlassSurface
              borderRadius={24}
              topRightOrbColor="rgba(79, 139, 255, 0.14)"
              bottomLeftOrbColor="rgba(212, 175, 55, 0.10)"
              style={styles.dashCard}
            >
              {/* Dashboard Header */}
              <View style={styles.dashHeader}>
                <View>
                  <Text style={styles.dashKicker}>FINAMO COMMAND</Text>
                  <Text style={styles.dashTitle}>{d.title}</Text>
                </View>
                <View
                  style={[
                    styles.dashBadge,
                    { backgroundColor: d.badgeBg, borderColor: d.badgeBorder },
                  ]}
                >
                  <View style={[styles.badgeDot, { backgroundColor: d.stroke }]} />
                  <Text style={[styles.dashBadgeText, { color: d.badgeText }]}>{d.badge}</Text>
                </View>
              </View>

              {/* Clickable Pill Tabs */}
              <View style={styles.dashTabsRow}>
                {(Object.keys(DASH_DATA) as DashTabKey[]).map((key) => {
                  const active = dashTab === key;
                  return (
                    <Pressable
                      key={key}
                      onPress={() => setDashTab(key)}
                      style={[styles.dashTabBtn, active && styles.dashTabBtnActive]}
                    >
                      <Text style={[styles.dashTabText, active && styles.dashTabTextActive]}>
                        {DASH_DATA[key].label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Abstract Glowing SVG Area Curve */}
              <View style={styles.curveBox}>
                <Svg width="100%" height={138} viewBox="0 0 420 140">
                  <Defs>
                    <LinearGradient id="landingAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0%" stopColor={d.stroke} stopOpacity="0.42" />
                      <Stop offset="100%" stopColor="#070B14" stopOpacity="0" />
                    </LinearGradient>
                  </Defs>
                  <Line
                    x1="0"
                    y1="35"
                    x2="420"
                    y2="35"
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="4 6"
                  />
                  <Line
                    x1="0"
                    y1="75"
                    x2="420"
                    y2="75"
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="4 6"
                  />
                  <Line
                    x1="0"
                    y1="115"
                    x2="420"
                    y2="115"
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="4 6"
                  />
                  <Path d={d.area} fill="url(#landingAreaGrad)" />
                  <Path
                    d={d.line}
                    fill="none"
                    stroke={d.stroke}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  <Circle cx={d.cx} cy={d.cy} r="6" fill={d.stroke} />
                  <Circle cx={d.cx} cy={d.cy} r="13" fill={d.stroke} fillOpacity="0.25" />
                </Svg>
              </View>

              {/* Lower Interactive Visuals: Donut Ring + Momentum Arc Gauge */}
              <View style={[styles.lowerGaugesGrid, isSm && styles.lowerGaugesGridRow]}>
                {/* Multi-segment Donut Ring (updates segA/segB/segC dynamically per tab!) */}
                <View style={[styles.donutBox, isSm && { flex: 1 }]}>
                  <Svg width={78} height={78} viewBox="0 0 100 100">
                    <G transform="rotate(-90 50 50)">
                      <Circle
                        cx="50"
                        cy="50"
                        r="36"
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="10"
                      />
                      <Circle
                        cx="50"
                        cy="50"
                        r="36"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={d.segA}
                        strokeDashoffset={0}
                      />
                      <Circle
                        cx="50"
                        cy="50"
                        r="36"
                        fill="none"
                        stroke="#4F8BFF"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={d.segB}
                        strokeDashoffset={-130}
                      />
                      <Circle
                        cx="50"
                        cy="50"
                        r="36"
                        fill="none"
                        stroke="#D4AF37"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={d.segC}
                        strokeDashoffset={-198}
                      />
                    </G>
                  </Svg>
                  <View style={styles.donutCopy}>
                    <Text style={styles.miniBoxTitle}>Focus Mix</Text>
                    <Text style={styles.donutLabelText}>{d.donutLabel}</Text>
                  </View>
                </View>

                {/* Health Momentum Arc Gauge */}
                <View style={[styles.arcBox, isSm && { flex: 1 }]}>
                  <View style={styles.arcHeadRow}>
                    <Text style={styles.miniBoxTitle}>Health Arc</Text>
                    <Text style={[styles.arcStatusText, { color: d.arcColor }]}>{d.arcStatus}</Text>
                  </View>
                  <Svg width="100%" height={60} viewBox="0 0 180 96">
                    <Path
                      d="M 18 82 A 72 72 0 0 1 162 82"
                      fill="none"
                      stroke="rgba(255,255,255,0.10)"
                      strokeWidth="12"
                      strokeLinecap="round"
                    />
                    <Path
                      d="M 18 82 A 72 72 0 0 1 162 82"
                      fill="none"
                      stroke={d.arcColor}
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray="226"
                      strokeDashoffset={d.arcOffset}
                    />
                  </Svg>
                  <Text style={styles.arcCaptionText}>{d.arcCaption}</Text>
                </View>
              </View>

              {/* Qualitative Status Chips */}
              <View style={styles.qualChipsRow}>
                {d.chips.map((chip) => (
                  <View key={chip} style={styles.qualChip}>
                    <Text style={styles.qualChipText}>{chip}</Text>
                  </View>
                ))}
              </View>
            </GlassSurface>
          </View>
        </View>

        {/* Subtle Glowing Scroll-Down Chevron Circle */}
        <View style={styles.scrollChevronWrap}>
          <Pressable
            onPress={() => scrollControls.scrollToSection('ebi-rule')}
            accessibilityLabel="Scroll to EBI Rule"
            style={styles.scrollChevronBtn}
          >
            <ChevronDownIcon size={20} color={colors.slate300} />
          </Pressable>
        </View>
      </View>

      {/* ================= 2. THE EBI RULE SECTION ================= */}
      <View
        onLayout={(e) => scrollControls.registerSection('ebi-rule', e.nativeEvent.layout.y)}
        style={styles.sectionBlock}
      >
        <View style={styles.sectionHeader}>
          <KickerPill label="The Core System" color={colors.gold} dot={false} />
          <Text style={styles.sectionHeading}>The EBI Rule</Text>
          <Text style={styles.sectionLead}>
            Three disciplined habits separate calm wealth builders from people caught chasing
            overdue bills and surprise penalties.
          </Text>
        </View>

        {/* Three Glassmorphic Pillar Cards with Exact SVG Vector Icons */}
        <View style={[styles.pillarsGrid, isMd && styles.pillarsGridRow]}>
          <GlassSurface borderRadius={24} style={[styles.pillarCard, isMd && { flex: 1 }]}>
            <View
              style={[
                styles.pillarIconTile,
                { backgroundColor: colors.electricSoft, borderColor: colors.electricBorder },
              ]}
            >
              <CreditCardIcon size={24} color={colors.electric} />
            </View>
            <Text style={styles.pillarTitle}>Expense</Text>
            <Text style={styles.pillarBody}>
              Capture every silent leak before it drains your cash flow. Spot recurring
              subscriptions, impulse spend, and due-date clusters in real time.
            </Text>
            <View
              style={[
                styles.pillarTag,
                {
                  backgroundColor: 'rgba(79, 139, 255, 0.10)',
                  borderColor: 'rgba(79, 139, 255, 0.22)',
                },
              ]}
            >
              <Text style={[styles.pillarTagText, { color: colors.blue300 }]}>
                Clarity Before Spend
              </Text>
            </View>
          </GlassSurface>

          <GlassSurface borderRadius={24} style={[styles.pillarCard, isMd && { flex: 1 }]}>
            <View
              style={[
                styles.pillarIconTile,
                { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
              ]}
            >
              <ClockCircleIcon size={24} color={colors.gold} />
            </View>
            <Text style={styles.pillarTitle}>Budget</Text>
            <Text style={styles.pillarBody}>
              Give every incoming currency a clear assignment before bills arrive. Proactive alerts
              prevent late fees, missed EMIs, and rollover stress.
            </Text>
            <View
              style={[
                styles.pillarTag,
                {
                  backgroundColor: 'rgba(212, 175, 55, 0.10)',
                  borderColor: 'rgba(212, 175, 55, 0.25)',
                },
              ]}
            >
              <Text style={[styles.pillarTagText, { color: colors.amber200 }]}>
                Zero Missed Deadlines
              </Text>
            </View>
          </GlassSurface>

          <GlassSurface borderRadius={24} style={[styles.pillarCard, isMd && { flex: 1 }]}>
            <View
              style={[
                styles.pillarIconTile,
                { backgroundColor: colors.emeraldSoft, borderColor: colors.emeraldBorder },
              ]}
            >
              <TrendingUpIcon size={24} color={colors.emerald} />
            </View>
            <Text style={styles.pillarTitle}>Invest</Text>
            <Text style={styles.pillarBody}>
              Channel disciplined surplus into assets that compound while you sleep. Turn short-term
              restraint into long-term financial independence.
            </Text>
            <View
              style={[
                styles.pillarTag,
                {
                  backgroundColor: 'rgba(16, 185, 129, 0.10)',
                  borderColor: 'rgba(16, 185, 129, 0.25)',
                },
              ]}
            >
              <Text style={[styles.pillarTagText, { color: colors.emerald300 }]}>
                Compounding Assets
              </Text>
            </View>
          </GlassSurface>
        </View>

        {/* Segmented Comparison Toggle: Finamo Pro Mode vs Buried in Bills Mode */}
        <GlassSurface borderRadius={24} style={styles.trajCard}>
          <View style={[styles.trajTopRow, isSm && styles.trajTopRowWide]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.trajTitle}>Choose Your Trajectory</Text>
              <Text style={styles.trajSubtitle}>
                Toggle between proactive EBI mastery and reactive bill stress.
              </Text>
            </View>

            <View style={styles.trajToggleBar}>
              <Pressable
                onPress={() => setIsProMode(true)}
                style={[
                  styles.trajToggleBtn,
                  isProMode && { backgroundColor: colors.emerald },
                ]}
              >
                <Text
                  style={[
                    styles.trajToggleText,
                    isProMode && { color: colors.obsidian, fontWeight: '700' },
                  ]}
                >
                  Finamo Pro Mode
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setIsProMode(false)}
                style={[
                  styles.trajToggleBtn,
                  !isProMode && { backgroundColor: colors.rose },
                ]}
              >
                <Text
                  style={[
                    styles.trajToggleText,
                    !isProMode && { color: colors.pureWhite, fontWeight: '700' },
                  ]}
                >
                  Buried in Bills Mode
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={[styles.trajBodyGrid, isLg && styles.trajBodyGridLg]}>
            <View style={[styles.trajSvgCard, isLg && { flex: 7 }]}>
              <View style={styles.trajSvgHeader}>
                <Text
                  style={[
                    styles.trajLabelText,
                    { color: isProMode ? colors.emerald300 : colors.rose300 },
                  ]}
                >
                  {isProMode ? 'UPWARD WEALTH MOMENTUM' : 'DOWNWARD BILL PRESSURE'}
                </Text>
                <View
                  style={[
                    styles.trajStatusPill,
                    isProMode
                      ? { backgroundColor: colors.emeraldSoft, borderColor: colors.emeraldBorder }
                      : { backgroundColor: colors.roseSoft, borderColor: colors.roseBorder },
                  ]}
                >
                  <Text
                    style={[
                      styles.trajStatusText,
                      { color: isProMode ? colors.emerald300 : colors.rose300 },
                    ]}
                  >
                    {isProMode ? 'In Control' : 'High Stress'}
                  </Text>
                </View>
              </View>

              <Svg width="100%" height={156} viewBox="0 0 460 150">
                <Defs>
                  <LinearGradient id="trajCurveGrad" x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0%" stopColor={trajColor} stopOpacity="0.38" />
                    <Stop offset="100%" stopColor="#070B14" stopOpacity="0" />
                  </LinearGradient>
                </Defs>
                <Path d={trajArea} fill="url(#trajCurveGrad)" />
                <Path
                  d={trajLine}
                  fill="none"
                  stroke={trajColor}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </Svg>
            </View>

            <View style={[styles.trajListCol, isLg && { flex: 5 }]}>
              {(isProMode ? PRO_ITEMS : BILL_ITEMS).map((item) => (
                <View key={item.title} style={styles.trajListItem}>
                  <View
                    style={[
                      styles.trajListIconCircle,
                      isProMode
                        ? {
                            backgroundColor: 'rgba(16, 185, 129, 0.20)',
                            borderColor: 'rgba(16, 185, 129, 0.40)',
                          }
                        : {
                            backgroundColor: 'rgba(244, 63, 94, 0.20)',
                            borderColor: 'rgba(244, 63, 94, 0.40)',
                          },
                    ]}
                  >
                    {isProMode ? (
                      <CheckIcon size={13} color={colors.emerald300} strokeWidth={2.5} />
                    ) : (
                      <CloseIcon size={13} color={colors.rose300} strokeWidth={2.5} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.trajItemTitle}>{item.title}</Text>
                    <Text style={styles.trajItemDesc}>{item.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </GlassSurface>
      </View>

      {/* ================= 3. ASSETS & LIABILITIES BALANCE PLAYGROUND ================= */}
      <View
        onLayout={(e) => scrollControls.registerSection('balance', e.nativeEvent.layout.y)}
        style={styles.sectionBlock}
      >
        <View style={styles.sectionHeader}>
          <KickerPill label="Interactive Balance" color={colors.electric} dot={false} />
          <Text style={styles.sectionHeading}>Assets vs. Liabilities</Text>
          <Text style={styles.sectionLead}>
            Tap items on either side to see how daily choices tilt your balance beam toward freedom
            or bill risk.
          </Text>
        </View>

        <GlassSurface borderRadius={24} style={styles.playgroundCard}>
          <BalanceBeam
            tiltDeg={beamTilt}
            verdict={beamVerdict}
            tone={beamTone}
            uid="landing-playground"
          />

          <View style={[styles.balanceColsGrid, isMd && styles.balanceColsGridRow]}>
            {/* Assets Column */}
            <View style={[styles.balanceSideCard, styles.balanceAssetBorder, isMd && { flex: 1 }]}>
              <Text style={[styles.balanceSideHeading, { color: colors.emerald300 }]}>
                Add Strength (Assets)
              </Text>
              <View style={styles.chipsWrap}>
                {ASSET_CHIPS.map((item) => {
                  const active = selectedAssets.includes(item);
                  return (
                    <Pressable
                      key={item}
                      onPress={() => toggleAssetChip(item)}
                      style={[
                        styles.balChip,
                        active && {
                          backgroundColor: 'rgba(16, 185, 129, 0.20)',
                          borderColor: colors.emerald,
                        },
                      ]}
                    >
                      <Text style={[styles.balChipText, active && { color: colors.pureWhite }]}>
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Liabilities Column */}
            <View
              style={[styles.balanceSideCard, styles.balanceLiabilityBorder, isMd && { flex: 1 }]}
            >
              <Text style={[styles.balanceSideHeading, { color: colors.rose300 }]}>
                Spot Risk (Liabilities)
              </Text>
              <View style={styles.chipsWrap}>
                {LIABILITY_CHIPS.map((item) => {
                  const active = selectedLiabilities.includes(item);
                  return (
                    <Pressable
                      key={item}
                      onPress={() => toggleLiabilityChip(item)}
                      style={[
                        styles.balChip,
                        active && {
                          backgroundColor: 'rgba(244, 63, 94, 0.20)',
                          borderColor: colors.rose400,
                        },
                      ]}
                    >
                      <Text style={[styles.balChipText, active && { color: colors.pureWhite }]}>
                        {item}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </GlassSurface>
      </View>

      {/* ================= 4. WARREN BUFFETT WISDOM ================= */}
      <View
        onLayout={(e) => scrollControls.registerSection('wisdom', e.nativeEvent.layout.y)}
        style={styles.wisdomSection}
      >
        <GlassSurface
          borderRadius={32}
          topRightOrbColor="rgba(212, 175, 55, 0.10)"
          style={styles.wisdomCard}
        >
          <KickerPill
            label="Financial Intelligence"
            color={colors.gold}
            dot={false}
            style={{ alignSelf: 'center' }}
          />

          <Text style={[styles.buffettQuote, isSm && styles.buffettQuoteSm]}>
            “Risk comes from not knowing what you’re doing.”
          </Text>

          <Text style={styles.buffettAuthor}>
            — Warren Buffett · Berkshire Hathaway Annual Meeting, 2007
          </Text>

          <View style={[styles.moreWisdomBox, isSm && styles.moreWisdomBoxRow]}>
            <Text style={styles.moreWisdomLabel}>MORE WISDOM</Text>
            <Text style={styles.moreWisdomQuote}>
              “The most important investment you can make is in yourself.”
            </Text>
            <Text style={styles.moreWisdomYear}>(2008)</Text>
          </View>

          <Text style={styles.wisdomClosingCopy}>
            Finamo replaces guesswork with everyday financial clarity—helping you understand your
            Assets, tame Liabilities, and run the EBI Rule with calm confidence.
          </Text>
        </GlassSurface>
      </View>

      {/* ================= 5. FINAMO TUTORIAL SHOWCASE ================= */}
      <View
        onLayout={(e) => scrollControls.registerSection('tutorial', e.nativeEvent.layout.y)}
        style={styles.tutorialSection}
      >
        <GlassSurface borderRadius={32} style={styles.tutorialCard}>
          <View style={[styles.tutorialGrid, isLg && styles.tutorialGridLg]}>
            <View style={[styles.tutorialCopyCol, isLg && { flex: 6 }]}>
              <KickerPill label="Guided Walkthrough" color={colors.gold} dot={false} />
              <Text style={styles.tutorialHeading}>Watch the [Finamo tutorial]</Text>
              <Text style={styles.tutorialDesc}>
                Explore a clean chapter-by-chapter tour showing how Finamo helps you log daily
                expenses, shield upcoming bills, and build lasting assets.
              </Text>
              <View style={styles.chipsWrap}>
                <Pressable
                  onPress={() => onOpenModal('tutorial')}
                  style={styles.chapterPill}
                >
                  <Text style={styles.chapterPillText}>Track Expenses</Text>
                </Pressable>
                <Pressable
                  onPress={() => onOpenModal('tutorial')}
                  style={styles.chapterPill}
                >
                  <Text style={styles.chapterPillText}>Plan Budgets</Text>
                </Pressable>
                <Pressable
                  onPress={() => onOpenModal('tutorial')}
                  style={styles.chapterPill}
                >
                  <Text style={styles.chapterPillText}>Grow Assets</Text>
                </Pressable>
              </View>
            </View>

            <View style={[isLg && { flex: 6 }]}>
              <Pressable
                onPress={() => onOpenModal('tutorial')}
                style={styles.videoPreviewCard}
              >
                <View style={[styles.bigPlayCircle, webPulseStyle]}>
                  <View style={{ marginLeft: 4 }}>
                    <PlayTriangleIcon size={30} color={colors.midnight} />
                  </View>
                </View>
                <Text style={styles.videoBracketLabel}>[Finamo tutorial]</Text>
                <Text style={styles.videoSubCaption}>Interactive walkthrough preview</Text>
              </Pressable>
            </View>
          </View>
        </GlassSurface>
      </View>

      {/* ================= 6. CLOSING CTA ================= */}
      <View style={styles.closingSection}>
        <GlassSurface
          borderRadius={32}
          bottomRightOrbColor="rgba(16, 185, 129, 0.12)"
          style={styles.closingCard}
        >
          <Text style={[styles.closingHeading, isSm && styles.closingHeadingSm]}>
            Let Money Work For You —{'\n'}Start Mastering EBI Today
          </Text>
          <Text style={styles.closingLead}>
            Build calm visibility over your Assets, stop Liabilities before they snowball, and move
            forward with clarity.
          </Text>
          <Pressable
            onPress={() => onOpenModal('start')}
            style={styles.closingCtaBtn}
          >
            <Text style={styles.closingCtaText}>Get started</Text>
          </Pressable>
        </GlassSurface>
      </View>

      {/* ================= MODAL 1: SIGN IN MODAL (signinModal) ================= */}
      <Modal
        visible={activeModal === 'signin'}
        transparent
        animationType="fade"
        onRequestClose={onCloseModal}
      >
        <Pressable style={styles.modalBackdrop} onPress={onCloseModal}>
          <Pressable style={styles.modalCardSm} onPress={(e) => e.stopPropagation()}>
            <Pressable
              onPress={onCloseModal}
              style={styles.modalCloseBtn}
              accessibilityLabel="Close modal"
            >
              <CloseIcon size={18} color={colors.slate400} />
            </Pressable>

            <Text style={styles.modalHeading}>Welcome back</Text>
            <Text style={styles.modalSubtext}>
              Sign in to review your Assets, Liabilities, and EBI progress.
            </Text>

            {signinError ? (
              <View style={{ marginBottom: 14 }}>
                <FlashBanner tone="rose" message={signinError} />
              </View>
            ) : null}

            <View style={styles.modalFormStack}>
              <View style={{ gap: 6 }}>
                <Text style={styles.modalFieldLabel}>Email</Text>
                <InputLux
                  value={signinEmail}
                  onChangeText={setSigninEmail}
                  placeholder="you@domain.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={{ gap: 6 }}>
                <Text style={styles.modalFieldLabel}>Password</Text>
                <InputLux
                  value={signinPass}
                  onChangeText={setSigninPass}
                  placeholder="Enter password"
                  secureTextEntry
                  onSubmitEditing={handleSignInModalSubmit}
                />
              </View>

              <Pressable
                onPress={handleSignInModalSubmit}
                disabled={signinLoading}
                style={[styles.modalWhiteSubmit, signinLoading && { opacity: 0.65 }]}
              >
                {signinLoading ? (
                  <ActivityIndicator color={colors.midnight} size="small" />
                ) : (
                  <Text style={styles.modalWhiteSubmitText}>Sign in</Text>
                )}
              </Pressable>
            </View>

            <View style={styles.modalOauthRow}>
              <Pressable
                onPress={() => handleOAuthClick('google')}
                style={styles.modalOauthBtn}
              >
                <Text style={styles.modalOauthText}>Google OAuth</Text>
              </Pressable>
              <Pressable
                onPress={() => handleOAuthClick('github')}
                style={styles.modalOauthBtn}
              >
                <Text style={styles.modalOauthText}>GitHub OAuth</Text>
              </Pressable>
            </View>

            <View style={styles.modalFootRow}>
              <Text style={styles.modalFootCopy}>New to Finamo? </Text>
              <Pressable
                onPress={() => {
                  onCloseModal();
                  navigate('/register');
                }}
              >
                <Text style={styles.modalFootLink}>Create an account</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ================= MODAL 2: GET STARTED FOCUS MODAL (startModal) ================= */}
      <Modal
        visible={activeModal === 'start'}
        transparent
        animationType="fade"
        onRequestClose={onCloseModal}
      >
        <Pressable style={styles.modalBackdrop} onPress={onCloseModal}>
          <Pressable style={styles.modalCardSm} onPress={(e) => e.stopPropagation()}>
            <Pressable
              onPress={onCloseModal}
              style={styles.modalCloseBtn}
              accessibilityLabel="Close modal"
            >
              <CloseIcon size={18} color={colors.slate400} />
            </Pressable>

            <Text style={styles.modalHeading}>Begin with Finamo</Text>
            <Text style={styles.modalSubtext}>
              Pick your first EBI focus and get started in moments.
            </Text>

            <View style={styles.startFocusRow}>
              {(['Expense', 'Budget', 'Invest'] as EbiBucket[]).map((b) => {
                const active = startFocus === b;
                const activeColor =
                  b === 'Expense'
                    ? colors.electric
                    : b === 'Budget'
                    ? colors.gold
                    : colors.emerald;
                return (
                  <Pressable
                    key={b}
                    onPress={() => setStartFocus(b)}
                    style={[
                      styles.startFocusPill,
                      active && { backgroundColor: activeColor, borderColor: activeColor },
                    ]}
                  >
                    <Text
                      style={[
                        styles.startFocusPillText,
                        active && { color: colors.obsidian, fontWeight: '700' },
                      ]}
                    >
                      {b}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={handleStartModalSubmit}
              style={[styles.modalGoldSubmit, webGoldBtn]}
            >
              <Text style={styles.modalGoldSubmitText}>Create free workspace</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* ================= MODAL 3: FINAMO TUTORIAL VIDEO MODAL (tutorialModal) ================= */}
      <Modal
        visible={activeModal === 'tutorial'}
        transparent
        animationType="fade"
        onRequestClose={onCloseModal}
      >
        <Pressable style={styles.modalBackdropDark} onPress={onCloseModal}>
          <Pressable style={styles.modalCardLg} onPress={(e) => e.stopPropagation()}>
            <Pressable
              onPress={onCloseModal}
              style={styles.modalCloseBtn}
              accessibilityLabel="Close tutorial modal"
            >
              <CloseIcon size={18} color={colors.slate400} />
            </Pressable>

            <View style={styles.tutorialModalHeader}>
              <View style={styles.tutorialModalBadge}>
                <Text style={styles.tutorialModalBadgeText}>Finamo Tutorial</Text>
              </View>
              <Text style={styles.tutorialModalTitle}>Getting Started Walkthrough</Text>
            </View>

            <View style={styles.videoFrameWrap}>
              {Platform.OS === 'web' && activeModal === 'tutorial' ? (
                React.createElement('iframe', {
                  src: YOUTUBE_EMBED_URL,
                  title: 'Finamo Tutorial',
                  frameBorder: '0',
                  allow:
                    'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
                  referrerPolicy: 'strict-origin-when-cross-origin',
                  allowFullScreen: true,
                  style: {
                    width: '100%',
                    height: '100%',
                    border: 'none',
                  },
                })
              ) : (
                <Pressable
                  onPress={() => void Linking.openURL(YOUTUBE_WATCH_URL)}
                  style={styles.nativeYoutubeFallback}
                >
                  <View style={styles.bigPlayCircle}>
                    <View style={{ marginLeft: 4 }}>
                      <PlayTriangleIcon size={28} color={colors.midnight} />
                    </View>
                  </View>
                  <Text style={styles.videoBracketLabel}>Play Finamo Tutorial on YouTube</Text>
                </Pressable>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  heroSection: {
    maxWidth: 1280,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingTop: 28,
    paddingBottom: 40,
  },
  heroGrid: {
    gap: 32,
  },
  heroGridLg: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  heroLeft: {
    gap: 22,
  },
  heroTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 40,
    fontWeight: '800',
    lineHeight: 46,
    letterSpacing: -0.8,
  },
  heroTitleSm: {
    fontSize: 54,
    lineHeight: 60,
  },
  heroSubtitle: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 17,
    lineHeight: 27,
    maxWidth: 510,
  },
  heroCtaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 4,
  },
  heroTutorialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 999,
    backgroundColor: colors.glassPill,
    borderWidth: 1,
    borderColor: colors.borderInput,
  },
  smallPlayCircle: {
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: colors.pureWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTutorialBtnText: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 15,
    fontWeight: '600',
  },
  heroCenterCol: {
    width: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerPlayBtn: {
    width: 64,
    height: 64,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderWidth: 1,
    borderColor: colors.pureWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashCard: {
    padding: 22,
    gap: 18,
  },
  dashHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  dashKicker: {
    color: colors.slatecool,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  dashTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '600',
    marginTop: 2,
  },
  dashBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 99,
  },
  dashBadgeText: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  dashTabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dashTabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  dashTabBtnActive: {
    backgroundColor: colors.pureWhite,
    borderColor: colors.pureWhite,
  },
  dashTabText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  dashTabTextActive: {
    color: colors.midnight,
    fontWeight: '700',
  },
  curveBox: {
    backgroundColor: 'rgba(7, 11, 20, 0.55)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    padding: 16,
  },
  lowerGaugesGrid: {
    gap: 14,
  },
  lowerGaugesGridRow: {
    flexDirection: 'row',
  },
  donutBox: {
    backgroundColor: 'rgba(7, 11, 20, 0.48)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  donutCopy: {
    flex: 1,
    gap: 4,
  },
  miniBoxTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  donutLabelText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 17,
  },
  arcBox: {
    backgroundColor: 'rgba(7, 11, 20, 0.48)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    padding: 15,
    justifyContent: 'space-between',
  },
  arcHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arcStatusText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
  },
  arcCaptionText: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
  },
  qualChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  qualChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  qualChipText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  scrollChevronWrap: {
    alignItems: 'center',
    paddingTop: 34,
  },
  scrollChevronBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    backgroundColor: colors.glassPill,
    borderWidth: 1,
    borderColor: colors.borderInput,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Sections
  sectionBlock: {
    maxWidth: 1280,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingVertical: 64,
    gap: 36,
  },
  sectionHeader: {
    alignItems: 'center',
    maxWidth: 672,
    alignSelf: 'center',
    gap: 14,
  },
  sectionHeading: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 38,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.6,
  },
  sectionLead: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 16,
    lineHeight: 25,
    textAlign: 'center',
  },
  pillarsGrid: {
    gap: 20,
  },
  pillarsGridRow: {
    flexDirection: 'row',
  },
  pillarCard: {
    padding: 28,
    gap: 14,
  },
  pillarIconTile: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  pillarTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 24,
    fontWeight: '700',
  },
  pillarBody: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 22,
  },
  pillarTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  pillarTagText: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '500',
  },

  // Trajectory Card
  trajCard: {
    padding: 28,
    gap: 26,
  },
  trajTopRow: {
    gap: 14,
  },
  trajTopRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trajTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 23,
    fontWeight: '700',
  },
  trajSubtitle: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 14,
    marginTop: 4,
  },
  trajToggleBar: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    padding: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(7, 11, 20, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    gap: 4,
  },
  trajToggleBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  trajToggleText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '600',
  },
  trajBodyGrid: {
    gap: 22,
  },
  trajBodyGridLg: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trajSvgCard: {
    backgroundColor: 'rgba(7, 11, 20, 0.55)',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    padding: 20,
    gap: 12,
  },
  trajSvgHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trajLabelText: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.2,
  },
  trajStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  trajStatusText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
  },
  trajListCol: {
    gap: 12,
  },
  trajListItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(7, 11, 20, 0.48)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  trajListIconCircle: {
    width: 24,
    height: 24,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  trajItemTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  trajItemDesc: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },

  // Balance Beam Playground
  playgroundCard: {
    padding: 28,
    gap: 26,
  },
  balanceColsGrid: {
    gap: 20,
  },
  balanceColsGridRow: {
    flexDirection: 'row',
  },
  balanceSideCard: {
    backgroundColor: 'rgba(7, 11, 20, 0.42)',
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  balanceAssetBorder: {
    borderColor: 'rgba(16, 185, 129, 0.22)',
  },
  balanceLiabilityBorder: {
    borderColor: 'rgba(244, 63, 94, 0.22)',
  },
  balanceSideHeading: {
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '600',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  balChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  balChipText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '500',
  },

  // Buffett Wisdom
  wisdomSection: {
    maxWidth: 1024,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingVertical: 56,
  },
  wisdomCard: {
    paddingVertical: 48,
    paddingHorizontal: 32,
    borderColor: 'rgba(212, 175, 55, 0.30)',
    alignItems: 'center',
    gap: 18,
  },
  buffettQuote: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 36,
    textAlign: 'center',
    maxWidth: 760,
  },
  buffettQuoteSm: {
    fontSize: 38,
    lineHeight: 46,
  },
  buffettAuthor: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
  },
  moreWisdomBox: {
    backgroundColor: 'rgba(7, 11, 20, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  moreWisdomBoxRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  moreWisdomLabel: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
  },
  moreWisdomQuote: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  moreWisdomYear: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  wisdomClosingCopy: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
    maxWidth: 672,
    marginTop: 6,
  },

  // Tutorial Showcase
  tutorialSection: {
    maxWidth: 1152,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingVertical: 56,
  },
  tutorialCard: {
    padding: 36,
  },
  tutorialGrid: {
    gap: 28,
  },
  tutorialGridLg: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tutorialCopyCol: {
    gap: 18,
  },
  tutorialHeading: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  tutorialDesc: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 15,
    lineHeight: 24,
  },
  chapterPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: colors.glassPill,
    borderWidth: 1,
    borderColor: colors.borderInput,
  },
  chapterPillText: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '600',
  },
  videoPreviewCard: {
    aspectRatio: 16 / 9,
    width: '100%',
    borderRadius: 24,
    backgroundColor: 'rgba(7, 11, 20, 0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  bigPlayCircle: {
    width: 78,
    height: 78,
    borderRadius: 999,
    backgroundColor: colors.pureWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoBracketLabel: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 17,
    fontWeight: '600',
    marginTop: 6,
  },
  videoSubCaption: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },

  // Closing CTA
  closingSection: {
    maxWidth: 1024,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingVertical: 48,
  },
  closingCard: {
    paddingVertical: 52,
    paddingHorizontal: 32,
    alignItems: 'center',
    gap: 16,
  },
  closingHeading: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 30,
    fontWeight: '700',
    lineHeight: 38,
    textAlign: 'center',
  },
  closingHeadingSm: {
    fontSize: 42,
    lineHeight: 50,
  },
  closingLead: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 16,
    lineHeight: 25,
    textAlign: 'center',
    maxWidth: 576,
  },
  closingCtaBtn: {
    marginTop: 12,
    backgroundColor: colors.pureWhite,
    paddingHorizontal: 32,
    paddingVertical: 15,
    borderRadius: 999,
  },
  closingCtaText: {
    color: colors.midnight,
    fontFamily: fonts.sans,
    fontSize: 16,
    fontWeight: '600',
  },

  // Modals (signinModal, startModal, tutorialModal)
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.76)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalBackdropDark: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCardSm: {
    width: '100%',
    maxWidth: 448,
    backgroundColor: colors.glassSurfaceDeep,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 28,
    position: 'relative',
  },
  modalCardLg: {
    width: '100%',
    maxWidth: 768,
    backgroundColor: colors.glassSurfaceDeep,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 26,
    position: 'relative',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
    borderRadius: 999,
    zIndex: 5,
  },
  modalHeading: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 24,
    fontWeight: '700',
  },
  modalSubtext: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 14,
    marginTop: 4,
    marginBottom: 20,
  },
  modalFormStack: {
    gap: 14,
  },
  modalFieldLabel: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '500',
  },
  modalWhiteSubmit: {
    backgroundColor: colors.pureWhite,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: 4,
  },
  modalWhiteSubmitText: {
    color: colors.midnight,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOauthRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  modalOauthBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
  },
  modalOauthText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  modalFootRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  modalFootCopy: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  modalFootLink: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  startFocusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  startFocusPill: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  startFocusPillText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  modalGoldSubmit: {
    backgroundColor: colors.gold,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
  },
  modalGoldSubmitText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  tutorialModalHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
    paddingRight: 36,
  },
  tutorialModalBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  tutorialModalBadgeText: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  tutorialModalTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 22,
    fontWeight: '700',
  },
  videoFrameWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.obsidian,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  nativeYoutubeFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 20,
  },
});
