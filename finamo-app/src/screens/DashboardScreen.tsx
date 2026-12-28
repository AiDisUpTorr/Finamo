import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { api } from '../api/client';
import type { DashboardSummary } from '../api/types';
import {
  CheckIcon,
  ClockCircleIcon,
  CreditCardIcon,
  EditPencilIcon,
  HexagonCubeIcon,
  PlusIcon,
  TrendingUpIcon,
} from '../components/brand/Icons';
import { BalanceBeam } from '../components/charts/BalanceBeam';
import { EbiGauges } from '../components/charts/EbiGauges';
import { GlassSurface } from '../components/ui/GlassSurface';
import {
  FlashBanner,
  InputLux,
  KickerPill,
  MonthPickerPill,
  SelectLux,
} from '../components/ui/LuxControls';
import { useAuth } from '../context/AuthContext';
import { buildHref, useRouter } from '../navigation/router';
import {
  currentMonthKey,
  formatDateShort,
  formatMoney,
  isValidMonthKey,
  todayIso,
} from '../theme/format';
import { colors, fonts } from '../theme/tokens';

export function DashboardScreen() {
  const { token, user, meta } = useAuth();
  const { location, navigate } = useRouter();
  const { width } = useWindowDimensions();

  const isXl = width >= 1200;
  const isLg = width >= 1024;
  const isSm = width >= 640;

  const activeMonth = isValidMonthKey(location.query.month)
    ? location.query.month.trim()
    : currentMonthKey();
  const welcome = location.query.welcome === '1';

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quick Log Entry inline form state (1:1 templates/dashboard.html lines 318–351)
  const [qTitle, setQTitle] = useState('');
  const [qAmount, setQAmount] = useState('');
  const [qCategory, setQCategory] = useState(meta.categories[0] || 'Food & Dining');
  const [qBucket, setQBucket] = useState(meta.ebi_buckets[0] || 'Expense');
  const [qSaving, setQSaving] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getSummary(token, activeMonth);
      setSummary(res);
    } catch (err: any) {
      setError(err?.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token, activeMonth]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleQuickLogSubmit = async () => {
    if (!token) return;
    const cleanTitle = qTitle.trim();
    const parsedAmt = parseFloat(qAmount);
    if (!cleanTitle) {
      setError('Please enter a title for your quick entry.');
      return;
    }
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }

    setQSaving(true);
    setError(null);
    try {
      await api.createExpense(token, {
        title: cleanTitle,
        amount: parsedAmt,
        category: qCategory,
        ebi_bucket: qBucket,
        payment_method: 'UPI',
        expense_date: todayIso(),
        is_recurring: false,
        notes: '',
      });
      setQTitle('');
      setQAmount('');
      // 1:1 with routers/pages.py POST /expenses/add -> /expenses?saved=created
      navigate('/expenses?saved=created');
    } catch (err: any) {
      setError(err?.message || 'Unable to save entry.');
    } finally {
      setQSaving(false);
    }
  };

  const currency = user?.currency || summary?.currency || '₹';
  const monthlyIncome = user?.monthly_income ?? summary?.monthly_income ?? 0;

  const webCommandGradient =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #FFFFFF 0%, #F1F5F9 45%, #D4AF37 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        } as any)
      : undefined;

  return (
    <View style={styles.page}>
      {/* Conditional Registration Welcome Banner (?welcome=1) */}
      {welcome && user ? (
        <GlassSurface borderRadius={24} style={styles.welcomeCard}>
          <View style={[styles.welcomeInner, isSm && styles.welcomeInnerRow]}>
            <View style={styles.welcomeLeft}>
              <View style={styles.welcomeIconTile}>
                <CheckIcon size={20} color={colors.emerald} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.welcomeTitle}>
                  Welcome to Finamo Command, {user.name}!
                </Text>
                <Text style={styles.welcomeSubtitle}>
                  Your workspace is active. Log entries, set category guardrails, or add assets
                  below to watch your live EBI gauges respond.
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => navigate('/profile')}
              style={styles.welcomeActionBtn}
            >
              <Text style={styles.welcomeActionText}>Set Monthly Income →</Text>
            </Pressable>
          </View>
        </GlassSurface>
      ) : null}

      {/* ================= COMMAND HERO HEADER ================= */}
      <View style={[styles.heroHeader, isLg && styles.heroHeaderLg]}>
        <View style={styles.heroHeaderLeft}>
          <KickerPill
            pulse
            color={summary?.is_pro_mode ? colors.emerald300 : colors.gold}
            label={`${summary?.trajectory_mode || 'Finamo Pro Mode'} · Focus: ${
              user?.ebi_focus || 'Expense'
            }`}
          />
          <Text style={styles.h1}>
            Finamo{' '}
            <Text style={[{ color: colors.gold }, webCommandGradient]}>Command</Text>
          </Text>
          <Text style={styles.heroSub}>
            Executive clarity across Expense, Budget & Invest for{' '}
            <Text style={styles.heroSubMonth}>{activeMonth}</Text>.
          </Text>
        </View>

        <View style={styles.heroControls}>
          <MonthPickerPill
            month={activeMonth}
            buttonLabel="Apply"
            buttonVariant="subtle"
            onApply={(nextMonth) =>
              navigate(buildHref('/dashboard', { month: nextMonth }))
            }
          />

          <Pressable
            onPress={() => navigate('/expenses/add')}
            style={styles.logEbiBtn}
          >
            <PlusIcon size={15} color={colors.obsidian} strokeWidth={2.4} />
            <Text style={styles.logEbiBtnText}>Log EBI Entry</Text>
          </Pressable>
        </View>
      </View>

      {error ? <FlashBanner tone="rose" message={error} onDismiss={() => setError(null)} /> : null}

      {loading && !summary ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator color={colors.gold} size="large" />
        </View>
      ) : summary ? (
        <>
          {/* ================= 4 BENTO KPI GLASS CARDS ================= */}
          <View style={styles.kpiGrid}>
            {/* 1. Net Worth */}
            <GlassSurface
              borderRadius={24}
              topRightOrbColor="rgba(16, 185, 129, 0.14)"
              style={[
                styles.kpiCard,
                isSm && styles.kpiCardHalf,
                isXl && styles.kpiCardQuarter,
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel}>NET WORTH</Text>
                <View
                  style={[
                    styles.kpiIconTile,
                    {
                      backgroundColor: colors.emeraldSoft,
                      borderColor: colors.emeraldBorder,
                    },
                  ]}
                >
                  <HexagonCubeIcon size={20} color={colors.emerald} />
                </View>
              </View>
              <Text
                style={[
                  styles.kpiValue,
                  {
                    color:
                      summary.wealth.net_worth >= 0 ? colors.pureWhite : colors.rose400,
                  },
                ]}
              >
                {formatMoney(summary.wealth.net_worth, currency, 2)}
              </Text>
              <View style={styles.kpiFootRow}>
                <Text style={[styles.kpiFootHighlight, { color: colors.emerald300 }]}>
                  {summary.wealth.verdict}
                </Text>
                <Pressable onPress={() => navigate('/wealth')}>
                  <Text style={styles.kpiFootLink}>Balance →</Text>
                </Pressable>
              </View>
            </GlassSurface>

            {/* 2. Monthly Spend (E + B) */}
            <GlassSurface
              borderRadius={24}
              topRightOrbColor="rgba(79, 139, 255, 0.14)"
              style={[
                styles.kpiCard,
                isSm && styles.kpiCardHalf,
                isXl && styles.kpiCardQuarter,
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel}>MONTHLY SPEND</Text>
                <View
                  style={[
                    styles.kpiIconTile,
                    {
                      backgroundColor: colors.electricSoft,
                      borderColor: colors.electricBorder,
                    },
                  ]}
                >
                  <CreditCardIcon size={20} color={colors.electric} />
                </View>
              </View>
              <Text style={styles.kpiValue}>
                {formatMoney(summary.expenses.non_invest_spend, currency, 2)}
              </Text>
              <View style={styles.kpiFootRow}>
                <Text style={styles.kpiFootMuted}>
                  {summary.expenses.count} entries in {activeMonth}
                </Text>
                <Text style={[styles.kpiFootHighlight, { color: colors.blue300 }]}>
                  E + B Lanes
                </Text>
              </View>
            </GlassSurface>

            {/* 3. Invested Capital (I) */}
            <GlassSurface
              borderRadius={24}
              topRightOrbColor="rgba(16, 185, 129, 0.14)"
              style={[
                styles.kpiCard,
                isSm && styles.kpiCardHalf,
                isXl && styles.kpiCardQuarter,
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel}>INVESTED CAPITAL</Text>
                <View
                  style={[
                    styles.kpiIconTile,
                    {
                      backgroundColor: colors.emeraldSoft,
                      borderColor: colors.emeraldBorder,
                    },
                  ]}
                >
                  <TrendingUpIcon size={20} color={colors.emerald} />
                </View>
              </View>
              <Text style={[styles.kpiValue, { color: colors.emerald300 }]}>
                {formatMoney(summary.expenses.invest_bucket_total, currency, 2)}
              </Text>
              <View style={styles.kpiFootRow}>
                <Text style={styles.kpiFootMuted}>
                  {summary.ebi_split.invest_pct}% of total outflow
                </Text>
                <Pressable onPress={() => navigate('/expenses/add?bucket=Invest')}>
                  <Text style={[styles.kpiFootHighlight, { color: colors.emerald300 }]}>
                    + Invest
                  </Text>
                </Pressable>
              </View>
            </GlassSurface>

            {/* 4. Cashflow Surplus & Income */}
            <GlassSurface
              borderRadius={24}
              topRightOrbColor="rgba(212, 175, 55, 0.14)"
              style={[
                styles.kpiCard,
                isSm && styles.kpiCardHalf,
                isXl && styles.kpiCardQuarter,
              ]}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel}>CASHFLOW SURPLUS</Text>
                <View
                  style={[
                    styles.kpiIconTile,
                    { backgroundColor: colors.goldSoft, borderColor: colors.goldBorder },
                  ]}
                >
                  <ClockCircleIcon size={20} color={colors.gold} />
                </View>
              </View>
              {monthlyIncome > 0 ? (
                <>
                  <Text
                    style={[
                      styles.kpiValue,
                      {
                        color:
                          summary.monthly_surplus >= 0 ? colors.gold : colors.rose400,
                      },
                    ]}
                  >
                    {formatMoney(summary.monthly_surplus, currency, 2)}
                  </Text>
                  <View style={styles.kpiFootRow}>
                    <Text style={styles.kpiFootMuted}>
                      Income: {formatMoney(monthlyIncome, currency, 0)}
                    </Text>
                    <Text style={[styles.kpiFootHighlight, { color: colors.gold }]}>
                      Score {summary.health_score}/100
                    </Text>
                  </View>
                </>
              ) : (
                <>
                  <Text style={[styles.kpiValue, { color: colors.gold }]}>
                    {summary.health_score}{' '}
                    <Text style={styles.kpiScoreDenominator}>/ 100</Text>
                  </Text>
                  <View style={styles.kpiFootRow}>
                    <Text style={styles.kpiFootMuted}>EBI Health Index</Text>
                    <Pressable onPress={() => navigate('/profile')}>
                      <Text
                        style={[
                          styles.kpiFootHighlight,
                          { color: colors.gold, fontWeight: '600' },
                        ]}
                      >
                        Set income →
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}
            </GlassSurface>
          </View>

          {/* ================= CENTERPIECE ROW: EBI GAUGES (7) + LIVE BALANCE BEAM & QUICK LOG (5) ================= */}
          <View style={[styles.row12, isLg && styles.row12Lg]}>
            {/* Left 7 Cols */}
            <GlassSurface
              borderRadius={24}
              topRightOrbColor="rgba(79, 139, 255, 0.12)"
              bottomLeftOrbColor="rgba(212, 175, 55, 0.09)"
              style={[styles.panelCard, isLg && { flex: 7 }]}
            >
              <View style={styles.panelHeader}>
                <View>
                  <Text style={styles.panelKicker}>CORE WEALTH ENGINE</Text>
                  <Text style={styles.panelTitle}>EBI Rule Momentum</Text>
                </View>

                <View
                  style={[
                    styles.modeBadge,
                    summary.is_pro_mode
                      ? {
                          backgroundColor: colors.emeraldSoft,
                          borderColor: colors.emeraldBorder,
                        }
                      : {
                          backgroundColor: colors.goldSoft,
                          borderColor: colors.goldBorder,
                        },
                  ]}
                >
                  <View
                    style={[
                      styles.modeDot,
                      {
                        backgroundColor: summary.is_pro_mode
                          ? colors.emerald
                          : colors.gold,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.modeBadgeText,
                      {
                        color: summary.is_pro_mode
                          ? colors.emerald300
                          : colors.amber200,
                      },
                    ]}
                  >
                    {summary.trajectory_mode}
                  </Text>
                </View>
              </View>

              <EbiGauges
                currency={currency}
                totalOutflow={summary.expenses.total_outflow}
                expenseTotal={summary.expenses.expense_bucket_total}
                budgetTotal={summary.expenses.budget_bucket_total}
                investTotal={summary.expenses.invest_bucket_total}
                expensePct={summary.ebi_split.expense_pct}
                budgetPct={summary.ebi_split.budget_pct}
                investPct={summary.ebi_split.invest_pct}
                healthScore={summary.health_score}
                exceededCount={summary.budgets.exceeded_count}
                twoColumnGauges={isSm}
              />

              {Object.keys(summary.expenses.by_category).length > 0 ? (
                <View style={styles.footprintWrap}>
                  <Text style={styles.footprintKicker}>CATEGORY SPEND FOOTPRINT</Text>
                  <View style={styles.footprintChips}>
                    {Object.entries(summary.expenses.by_category).map(([cat, amt]) => (
                      <Pressable
                        key={cat}
                        onPress={() =>
                          navigate(
                            buildHref('/expenses', {
                              month: activeMonth,
                              category: cat,
                            })
                          )
                        }
                        style={styles.footprintChip}
                      >
                        <Text style={styles.footprintChipText}>
                          {cat} ·{' '}
                          <Text style={styles.footprintChipAmt}>
                            {formatMoney(amt, currency, 0)}
                          </Text>
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </GlassSurface>

            {/* Right 5 Cols: Live Balance Beam + Instant Quick Log Form */}
            <GlassSurface
              borderRadius={24}
              topLeftOrbColor="rgba(16, 185, 129, 0.11)"
              style={[
                styles.panelCard,
                isLg && { flex: 5 },
                { justifyContent: 'space-between' },
              ]}
            >
              <View style={{ gap: 18 }}>
                <View style={styles.panelHeader}>
                  <View>
                    <Text style={[styles.panelKicker, { color: colors.electric }]}>
                      WEALTH TILT
                    </Text>
                    <Text style={styles.panelTitle}>Assets vs. Liabilities</Text>
                  </View>
                  <Pressable
                    onPress={() => navigate('/wealth')}
                    style={styles.goldPillOutlineBtn}
                  >
                    <Text style={styles.goldPillOutlineText}>Manage →</Text>
                  </Pressable>
                </View>

                <BalanceBeam
                  tiltDeg={summary.wealth.beam_tilt_deg}
                  verdict={summary.wealth.verdict}
                  tone={summary.wealth.verdict_tone}
                  uid="cmd-beam"
                >
                  <View style={styles.beamTotalsGrid}>
                    <View style={styles.beamTotalCol}>
                      <Text style={styles.beamTotalCaption}>Total Assets</Text>
                      <Text style={[styles.beamTotalVal, { color: colors.emerald300 }]}>
                        {formatMoney(summary.wealth.total_assets, currency, 0)}
                      </Text>
                    </View>
                    <View style={styles.beamTotalCol}>
                      <Text style={styles.beamTotalCaption}>Total Liabilities</Text>
                      <Text style={[styles.beamTotalVal, { color: colors.rose300 }]}>
                        {formatMoney(summary.wealth.total_liabilities, currency, 0)}
                      </Text>
                    </View>
                  </View>
                </BalanceBeam>
              </View>

              {/* Instant Quick-Log Form Right on Dashboard (with Category + Bucket Selects!) */}
              <View style={styles.quickLogSection}>
                <View style={styles.quickLogHeader}>
                  <Text style={styles.quickLogHeading}>Quick Log Entry</Text>
                  <Pressable onPress={() => navigate('/expenses/add')}>
                    <Text style={styles.quickLogStudioLink}>Full studio →</Text>
                  </Pressable>
                </View>

                <View style={styles.quickRow}>
                  <View style={{ flex: 7 }}>
                    <InputLux
                      value={qTitle}
                      onChangeText={setQTitle}
                      placeholder="Title (e.g. Coffee, SIP)"
                      inputStyle={styles.compactInput}
                    />
                  </View>
                  <View style={{ flex: 5 }}>
                    <InputLux
                      value={qAmount}
                      onChangeText={setQAmount}
                      placeholder={`${currency} Amount`}
                      keyboardType="decimal-pad"
                      inputStyle={styles.compactInput}
                    />
                  </View>
                </View>

                <View style={styles.quickRow}>
                  <View style={{ flex: 5 }}>
                    <SelectLux
                      compact
                      label="Category"
                      value={qCategory}
                      onChange={setQCategory}
                      options={meta.categories.map((c) => ({ label: c, value: c }))}
                    />
                  </View>
                  <View style={{ flex: 4 }}>
                    <SelectLux
                      compact
                      label="EBI Bucket"
                      value={qBucket}
                      onChange={setQBucket}
                      options={meta.ebi_buckets.map((b) => ({ label: b, value: b }))}
                    />
                  </View>
                  <Pressable
                    onPress={handleQuickLogSubmit}
                    disabled={qSaving}
                    style={[styles.quickSaveBtn, { flex: 3 }, qSaving && { opacity: 0.65 }]}
                  >
                    <Text style={styles.quickSaveText}>{qSaving ? '...' : 'Save'}</Text>
                  </Pressable>
                </View>
              </View>
            </GlassSurface>
          </View>

          {/* ================= LOWER ROW: RECENT LEDGER (7) + PROACTIVE BUDGET GUARDRAILS (5) ================= */}
          <View style={[styles.row12, isLg && styles.row12Lg]}>
            {/* Left 7 Cols: Recent Ledger Entries */}
            <GlassSurface borderRadius={24} style={[styles.panelCard, isLg && { flex: 7 }]}>
              <View style={styles.panelHeader}>
                <View>
                  <Text style={styles.panelKicker}>LIVE FEED</Text>
                  <Text style={styles.panelTitle}>Recent EBI Activity</Text>
                </View>
                <Pressable
                  onPress={() =>
                    navigate(buildHref('/expenses', { month: activeMonth }))
                  }
                  style={styles.slatePillBtn}
                >
                  <Text style={styles.slatePillBtnText}>Full Ledger →</Text>
                </Pressable>
              </View>

              {summary.recent_expenses.length > 0 ? (
                <View style={styles.recentList}>
                  {summary.recent_expenses.map((item, idx) => {
                    const isInvest = item.ebi_bucket === 'Invest';
                    const isBudget = item.ebi_bucket === 'Budget';
                    const tileStyle = isInvest
                      ? {
                          backgroundColor: colors.emeraldSoft,
                          borderColor: colors.emeraldBorder,
                        }
                      : isBudget
                      ? {
                          backgroundColor: colors.goldSoft,
                          borderColor: colors.goldBorder,
                        }
                      : {
                          backgroundColor: colors.electricSoft,
                          borderColor: colors.electricBorder,
                        };
                    const tileTextColor = isInvest
                      ? colors.emerald300
                      : isBudget
                      ? colors.gold
                      : colors.blue300;

                    return (
                      <View
                        key={item.id}
                        style={[
                          styles.recentRow,
                          idx > 0 && styles.recentRowDivider,
                        ]}
                      >
                        <View style={styles.recentLeft}>
                          <View style={[styles.bucketTile, tileStyle]}>
                            <Text style={[styles.bucketTileLetter, { color: tileTextColor }]}>
                              {item.ebi_bucket[0]}
                            </Text>
                          </View>

                          <View style={{ flex: 1 }}>
                            <View style={styles.recentTitleLine}>
                              <Text style={styles.recentTitle} numberOfLines={1}>
                                {item.title}
                              </Text>
                              {item.is_recurring ? (
                                <View style={styles.recurringPill}>
                                  <Text style={styles.recurringPillText}>Recurring</Text>
                                </View>
                              ) : null}
                            </View>
                            <Text style={styles.recentMeta} numberOfLines={1}>
                              {formatDateShort(item.expense_date)} · {item.category} ·{' '}
                              {item.payment_method}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.recentRight}>
                          <View style={{ alignItems: 'flex-end' }}>
                            <Text
                              style={[
                                styles.recentAmt,
                                isInvest && { color: colors.emerald300 },
                              ]}
                            >
                              {formatMoney(item.amount, currency, 2)}
                            </Text>
                            <Text style={styles.recentBucketSub}>{item.ebi_bucket}</Text>
                          </View>
                          <Pressable
                            onPress={() => navigate(`/expenses/${item.id}/edit`)}
                            style={styles.editIconBtn}
                            accessibilityLabel="Edit entry"
                          >
                            <EditPencilIcon size={16} color={colors.slate400} />
                          </Pressable>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.dashedEmpty}>
                  <Text style={styles.emptyPrimary}>
                    No transactions logged for {activeMonth} yet.
                  </Text>
                  <Text style={styles.emptySecondary}>
                    Use Quick Log or open the EBI Entry Studio to record your first rupee.
                  </Text>
                  <Pressable
                    onPress={() => navigate('/expenses/add')}
                    style={styles.emptyGoldBtn}
                  >
                    <Text style={styles.emptyGoldBtnText}>+ Log First Entry</Text>
                  </Pressable>
                </View>
              )}
            </GlassSurface>

            {/* Right 5 Cols: Monthly Budget Guardrails */}
            <GlassSurface borderRadius={24} style={[styles.panelCard, isLg && { flex: 5 }]}>
              <View style={styles.panelHeader}>
                <View>
                  <Text style={[styles.panelKicker, { color: colors.gold }]}>
                    ZERO MISSED DEADLINES
                  </Text>
                  <Text style={styles.panelTitle}>Budget Guardrails</Text>
                </View>
                <Pressable
                  onPress={() =>
                    navigate(buildHref('/budgets', { month: activeMonth }))
                  }
                  style={styles.slatePillBtn}
                >
                  <Text style={styles.slatePillBtnText}>Configure →</Text>
                </Pressable>
              </View>

              {summary.budgets.items.length > 0 ? (
                <View style={{ gap: 14 }}>
                  {summary.budgets.items.map((b) => {
                    const isExceeded = b.status === 'exceeded';
                    const isWarning = b.status === 'warning';
                    const badgeColors = isExceeded
                      ? {
                          backgroundColor: colors.roseSoft,
                          borderColor: colors.roseBorder,
                          text: colors.rose300,
                        }
                      : isWarning
                      ? {
                          backgroundColor: colors.goldSoft,
                          borderColor: colors.goldBorder,
                          text: colors.amber200,
                        }
                      : {
                          backgroundColor: colors.emeraldSoft,
                          borderColor: colors.emeraldBorder,
                          text: colors.emerald300,
                        };
                    const barColor = isExceeded
                      ? colors.rose
                      : isWarning
                      ? colors.gold
                      : colors.emerald;

                    return (
                      <View key={b.id} style={styles.guardrailCard}>
                        <View style={styles.guardrailTop}>
                          <Text style={styles.guardrailCategory}>{b.category}</Text>
                          <View
                            style={[
                              styles.guardrailBadge,
                              {
                                backgroundColor: badgeColors.backgroundColor,
                                borderColor: badgeColors.borderColor,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.guardrailBadgeText,
                                { color: badgeColors.text },
                              ]}
                            >
                              {isExceeded
                                ? `Exceeded ${b.utilization_pct}%`
                                : isWarning
                                ? `Alert ${b.utilization_pct}%`
                                : `${b.utilization_pct}% Used`}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.guardrailTrack}>
                          <View
                            style={[
                              styles.guardrailFill,
                              {
                                width: `${b.bar_width_pct}%`,
                                backgroundColor: barColor,
                              },
                            ]}
                          />
                        </View>

                        <View style={styles.guardrailFoot}>
                          <Text style={styles.guardrailSpent}>
                            {formatMoney(b.spent_amount, currency, 0)} of{' '}
                            {formatMoney(b.limit_amount, currency, 0)}
                          </Text>
                          {b.remaining_amount >= 0 ? (
                            <Text
                              style={[
                                styles.guardrailRemain,
                                { color: colors.emerald300 },
                              ]}
                            >
                              {formatMoney(b.remaining_amount, currency, 0)} left
                            </Text>
                          ) : (
                            <Text
                              style={[
                                styles.guardrailRemain,
                                { color: colors.rose400 },
                              ]}
                            >
                              {formatMoney(Math.abs(b.remaining_amount), currency, 0)} over
                            </Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.dashedEmpty}>
                  <Text style={styles.emptyPrimary}>
                    No monthly caps configured for {activeMonth}.
                  </Text>
                  <Text style={styles.emptySecondary}>
                    Set proactive alerts at 80% utilization so bills never catch you off guard.
                  </Text>
                  <Pressable
                    onPress={() =>
                      navigate(buildHref('/budgets', { month: activeMonth }))
                    }
                    style={styles.emptyOutlineBtn}
                  >
                    <Text style={styles.emptyOutlineBtnText}>Set Budget Caps →</Text>
                  </Pressable>
                </View>
              )}
            </GlassSurface>
          </View>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: 26,
  },
  welcomeCard: {
    padding: 20,
    borderColor: colors.emeraldBorder,
  },
  welcomeInner: {
    gap: 14,
  },
  welcomeInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  welcomeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  welcomeIconTile: {
    width: 40,
    height: 40,
    borderRadius: 16,
    backgroundColor: colors.emeraldSoft,
    borderWidth: 1,
    borderColor: colors.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 14,
    fontWeight: '700',
  },
  welcomeSubtitle: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 2,
  },
  welcomeActionBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.emeraldSoft,
    borderWidth: 1,
    borderColor: colors.emeraldBorder,
  },
  welcomeActionText: {
    color: colors.emerald300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },

  // Hero Header
  heroHeader: {
    gap: 18,
  },
  heroHeaderLg: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  heroHeaderLeft: {
    gap: 9,
    flex: 1,
  },
  h1: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  heroSub: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 15,
  },
  heroSubMonth: {
    color: colors.slate200,
    fontWeight: '600',
  },
  heroControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
  },
  logEbiBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: colors.pureWhite,
  },
  logEbiBtnText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '700',
  },
  loaderBox: {
    paddingVertical: 80,
    alignItems: 'center',
  },

  // 4 Bento KPI Cards
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
  },
  kpiCard: {
    width: '100%',
    padding: 22,
    gap: 12,
  },
  kpiCardHalf: {
    width: '48.2%',
  },
  kpiCardQuarter: {
    flex: 1,
    minWidth: 240,
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  kpiLabel: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  kpiIconTile: {
    width: 40,
    height: 40,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  kpiScoreDenominator: {
    color: colors.slate400,
    fontSize: 16,
    fontWeight: '500',
  },
  kpiFootRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  kpiFootMuted: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  kpiFootHighlight: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '500',
  },
  kpiFootLink: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },

  // 12-Col Panels
  row12: {
    gap: 22,
  },
  row12Lg: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  panelCard: {
    padding: 26,
    gap: 20,
  },
  panelHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  panelKicker: {
    color: colors.slatecool,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  panelTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 2,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 99,
  },
  modeBadgeText: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  footprintWrap: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
    paddingTop: 18,
    gap: 10,
  },
  footprintKicker: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.3,
  },
  footprintChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  footprintChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  footprintChipText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  footprintChipAmt: {
    color: colors.pureWhite,
    fontWeight: '600',
  },

  goldPillOutlineBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  goldPillOutlineText: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  slatePillBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  slatePillBtnText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },

  beamTotalsGrid: {
    width: '100%',
    flexDirection: 'row',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
    gap: 12,
  },
  beamTotalCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  beamTotalCaption: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
  },
  beamTotalVal: {
    fontFamily: fonts.display,
    fontSize: 16,
    fontWeight: '700',
  },

  // Quick Log Entry
  quickLogSection: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
    paddingTop: 18,
    marginTop: 4,
    gap: 10,
  },
  quickLogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  quickLogHeading: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  quickLogStudioLink: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
  },
  quickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactInput: {
    paddingVertical: 9,
    fontSize: 12,
  },
  quickSaveBtn: {
    backgroundColor: colors.gold,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickSaveText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },

  // Recent EBI Activity
  recentList: {
    gap: 0,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    paddingVertical: 14,
  },
  recentRowDivider: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.07)',
  },
  recentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  bucketTile: {
    width: 40,
    height: 40,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bucketTileLetter: {
    fontFamily: fonts.display,
    fontSize: 12,
    fontWeight: '700',
  },
  recentTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recentTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  recurringPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
  },
  recurringPillText: {
    color: colors.amber200,
    fontFamily: fonts.sans,
    fontSize: 10,
    fontWeight: '600',
  },
  recentMeta: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    marginTop: 2,
  },
  recentRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  recentAmt: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 14,
    fontWeight: '700',
  },
  recentBucketSub: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
    marginTop: 1,
  },
  editIconBtn: {
    padding: 8,
    borderRadius: 999,
  },

  // Budget Guardrails
  guardrailCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(7, 11, 20, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    gap: 10,
  },
  guardrailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  guardrailCategory: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  guardrailBadge: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  guardrailBadgeText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '700',
  },
  guardrailTrack: {
    width: '100%',
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  guardrailFill: {
    height: '100%',
    borderRadius: 999,
  },
  guardrailFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  guardrailSpent: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  guardrailRemain: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '500',
  },

  // Empty States
  dashedEmpty: {
    borderRadius: 16,
    backgroundColor: 'rgba(7, 11, 20, 0.45)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 38,
    paddingHorizontal: 22,
    alignItems: 'center',
    gap: 10,
  },
  emptyPrimary: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  emptySecondary: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  emptyGoldBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.gold,
    marginTop: 2,
  },
  emptyGoldBtnText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyOutlineBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    marginTop: 2,
  },
  emptyOutlineBtnText: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
});
