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
import type { BudgetStatusItem, BudgetsResponse } from '../api/types';
import { ClockCircleIcon, CloseIcon } from '../components/brand/Icons';
import { confirmAction } from '../components/ui/ConfirmDialog';
import { GlassSurface } from '../components/ui/GlassSurface';
import {
  FlashBanner,
  InputLux,
  KickerPill,
  MonthPickerPill,
  RangeSliderLux,
  SelectLux,
} from '../components/ui/LuxControls';
import { useAuth } from '../context/AuthContext';
import { buildHref, useRouter } from '../navigation/router';
import { currentMonthKey, formatMoney, isValidMonthKey } from '../theme/format';
import { colors, fonts } from '../theme/tokens';

export function BudgetsScreen() {
  const { token, user, meta } = useAuth();
  const { location, navigate } = useRouter();
  const { width } = useWindowDimensions();

  const isLg = width >= 1024;
  const isMd = width >= 768;

  const activeMonth = isValidMonthKey(location.query.month)
    ? location.query.month.trim()
    : currentMonthKey();
  const saved = location.query.saved || '';
  const queryError = location.query.error || '';

  const [budgetData, setBudgetData] = useState<BudgetsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(queryError || null);

  // Upsert Guardrail Studio state (1:1 templates/budgets.html + main.js)
  const [category, setCategory] = useState(meta.categories[0] || 'Food & Dining');
  const [limitAmount, setLimitAmount] = useState('');
  const [alertThreshold, setAlertThreshold] = useState(80);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError(queryError || null);
  }, [queryError]);

  const loadBudgets = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.listBudgets(token, activeMonth);
      setBudgetData(res);
    } catch (err: any) {
      setError(err?.message || 'Unable to load monthly budgets.');
    } finally {
      setLoading(false);
    }
  }, [token, activeMonth]);

  useEffect(() => {
    void loadBudgets();
  }, [loadBudgets]);

  // Pre-fill existing cap & threshold when selecting an already-budgeted category (1:1 main.js)
  const handleSelectCategory = (nextCat: string) => {
    setCategory(nextCat);
    const existing = budgetData?.items.find((b) => b.category === nextCat);
    if (existing) {
      setLimitAmount(String(existing.limit_amount));
      setAlertThreshold(existing.alert_threshold_pct);
    }
  };

  const handlePrefillCard = (item: BudgetStatusItem) => {
    setCategory(item.category);
    setLimitAmount(String(item.limit_amount));
    setAlertThreshold(item.alert_threshold_pct);
  };

  const handleSave = async () => {
    if (!token) return;
    const parsedLimit = parseFloat(limitAmount);
    if (!Number.isFinite(parsedLimit) || parsedLimit < 1) {
      setError('Monthly budget limit must be at least 1.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await api.upsertBudget(token, {
        category,
        month: activeMonth,
        limit_amount: parsedLimit,
        alert_threshold_pct: alertThreshold,
      });
      setLimitAmount('');
      navigate(buildHref('/budgets', { month: activeMonth, saved: '1' }), {
        replace: true,
      });
      await loadBudgets();
    } catch (err: any) {
      setError(err?.message || 'Unable to save budget guardrail.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: BudgetStatusItem) => {
    confirmAction(
      `Remove budget cap for ${item.category}?`,
      async () => {
        if (!token) return;
        try {
          await api.deleteBudget(token, item.id);
          navigate(
            buildHref('/budgets', { month: activeMonth, saved: 'deleted' }),
            { replace: true }
          );
          await loadBudgets();
        } catch (err: any) {
          setError(err?.message || 'Unable to remove budget guardrail.');
        }
      },
      'Remove Guardrail'
    );
  };

  const currency = user?.currency || '₹';
  const items = budgetData?.items || [];
  const exceededCount = budgetData?.exceeded_count ?? 0;
  const alertsCount = budgetData?.alerts_count ?? 0;

  const webGoldBtn =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #D4AF37 0%, #FCD34D 100%)',
          boxShadow: '0 10px 28px rgba(212, 175, 55, 0.22)',
        } as any)
      : undefined;

  return (
    <View style={styles.page}>
      {saved === '1' ? (
        <FlashBanner
          tone="emerald"
          message={`Monthly budget guardrail saved for ${activeMonth}.`}
        />
      ) : saved === 'deleted' ? (
        <FlashBanner tone="gold" icon="none" message="Budget guardrail removed." />
      ) : null}

      {error ? (
        <FlashBanner tone="rose" message={error} onDismiss={() => setError(null)} />
      ) : null}

      {/* Header */}
      <View style={[styles.headerRow, isLg && styles.headerRowLg]}>
        <View style={styles.headerCopy}>
          <KickerPill label="Zero Missed Deadlines" color={colors.gold} />
          <Text style={styles.h1}>Budget Blueprint</Text>
          <Text style={styles.subtitle}>
            Assign proactive spending ceilings for{' '}
            <Text style={styles.subtitleMonth}>{activeMonth}</Text> before surprise bills strike.
          </Text>
        </View>

        <MonthPickerPill
          month={activeMonth}
          buttonLabel="Switch Month"
          buttonVariant="white"
          onApply={(nextMonth) =>
            navigate(buildHref('/budgets', { month: nextMonth }))
          }
        />
      </View>

      {/* 3 KPI Strip */}
      <View style={[styles.kpiRow, isMd && styles.kpiRowWide]}>
        <GlassSurface
          borderRadius={24}
          topRightOrbColor="rgba(212, 175, 55, 0.14)"
          style={[styles.kpiCard, isMd && { flex: 1 }]}
        >
          <Text style={styles.kpiLabel}>TOTAL GUARDRAIL CAP</Text>
          <Text style={[styles.kpiVal, { color: colors.gold }]}>
            {formatMoney(budgetData?.total_budgeted ?? 0, currency, 2)}
          </Text>
          <Text style={styles.kpiMeta}>{items.length} active category caps</Text>
        </GlassSurface>

        <GlassSurface
          borderRadius={24}
          topRightOrbColor="rgba(79, 139, 255, 0.14)"
          style={[styles.kpiCard, isMd && { flex: 1 }]}
        >
          <Text style={styles.kpiLabel}>TRACKED CATEGORY SPEND</Text>
          <Text style={styles.kpiVal}>
            {formatMoney(budgetData?.total_spent_in_budgets ?? 0, currency, 2)}
          </Text>
          <Text style={[styles.kpiMeta, { color: colors.blue300 }]}>
            {budgetData?.overall_utilization_pct ?? 0}% aggregate utilization
          </Text>
        </GlassSurface>

        <GlassSurface
          borderRadius={24}
          topRightOrbColor="rgba(16, 185, 129, 0.14)"
          style={[styles.kpiCard, isMd && { flex: 1 }]}
        >
          <Text style={styles.kpiLabel}>GUARDRAIL HEALTH</Text>
          <Text
            style={[
              styles.kpiVal,
              {
                color:
                  exceededCount > 0
                    ? colors.rose400
                    : alertsCount > 0
                    ? colors.gold
                    : colors.emerald300,
              },
            ]}
          >
            {exceededCount > 0
              ? `${exceededCount} Exceeded`
              : alertsCount > 0
              ? `${alertsCount} Warning`
              : 'All Clear'}
          </Text>
          <Text style={styles.kpiMeta}>
            {alertsCount} total threshold alert(s)
          </Text>
        </GlassSurface>
      </View>

      {/* 12-Col Layout: Configure Form (4) + Active Guardrail Cards (8) */}
      <View style={[styles.mainGrid, isLg && styles.mainGridLg]}>
        {/* Left 4 Cols: Upsert Guardrail Studio */}
        <GlassSurface
          borderRadius={24}
          topGoldLine
          style={[styles.formCard, isLg && { flex: 4 }]}
        >
          <View>
            <Text style={styles.formTitle}>Set Category Cap</Text>
            <Text style={styles.formSub}>
              Selecting an existing category updates its cap for {activeMonth}.
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Category</Text>
            <SelectLux
              label="Category"
              value={category}
              onChange={handleSelectCategory}
              options={meta.categories.map((c) => ({ label: c, value: c }))}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Monthly Ceiling ({currency})</Text>
            <InputLux
              value={limitAmount}
              onChangeText={setLimitAmount}
              currencyPrefix={currency}
              placeholder="15000"
              keyboardType="decimal-pad"
              inputStyle={{ fontFamily: fonts.display, fontWeight: '700' }}
            />
          </View>

          <View style={styles.field}>
            <View style={styles.thresholdHeader}>
              <Text style={styles.fieldLabel}>Early Alert Threshold</Text>
              <View style={styles.thresholdBadge}>
                <Text style={styles.thresholdBadgeText}>{alertThreshold}%</Text>
              </View>
            </View>
            <RangeSliderLux
              min={10}
              max={100}
              step={5}
              value={alertThreshold}
              onChange={setAlertThreshold}
            />
            <Text style={styles.thresholdHint}>
              Triggers amber warning before hitting 100% cap.
            </Text>
          </View>

          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, webGoldBtn, saving && { opacity: 0.65 }]}
          >
            {saving ? (
              <ActivityIndicator color={colors.obsidian} size="small" />
            ) : (
              <Text style={styles.saveBtnText}>Save Budget Guardrail</Text>
            )}
          </Pressable>
        </GlassSurface>

        {/* Right 8 Cols: Active Budget Cards Grid */}
        <View style={[styles.rightCol, isLg && { flex: 8 }]}>
          {loading ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator color={colors.gold} size="large" />
            </View>
          ) : items.length > 0 ? (
            <View style={styles.cardsGrid}>
              {items.map((b) => {
                const isExceeded = b.status === 'exceeded';
                const isWarning = b.status === 'warning';
                const borderColor = isExceeded
                  ? colors.roseBorder
                  : isWarning
                  ? colors.goldBorder
                  : 'rgba(255, 255, 255, 0.10)';
                const badgeTone = isExceeded
                  ? {
                      bg: colors.roseSoft,
                      border: colors.roseBorder,
                      text: colors.rose300,
                      label: `Exceeded (${b.utilization_pct}%)`,
                      bar: colors.rose,
                      grad: 'linear-gradient(90deg, #F43F5E 0%, #F87171 100%)',
                    }
                  : isWarning
                  ? {
                      bg: colors.goldSoft,
                      border: colors.goldBorder,
                      text: colors.amber200,
                      label: `Warning (${b.utilization_pct}%)`,
                      bar: colors.gold,
                      grad: 'linear-gradient(90deg, #F59E0B 0%, #D4AF37 100%)',
                    }
                  : {
                      bg: colors.emeraldSoft,
                      border: colors.emeraldBorder,
                      text: colors.emerald300,
                      label: `On Track (${b.utilization_pct}%)`,
                      bar: colors.emerald,
                      grad: 'linear-gradient(90deg, #10B981 0%, #34D399 100%)',
                    };

                const webBarGrad =
                  Platform.OS === 'web'
                    ? ({ backgroundImage: badgeTone.grad } as any)
                    : undefined;

                return (
                  <Pressable
                    key={b.id}
                    onPress={() => handlePrefillCard(b)}
                    style={[
                      styles.cardItemWrap,
                      isMd && styles.cardItemHalf,
                    ]}
                  >
                    <GlassSurface
                      borderRadius={24}
                      style={[styles.budgetCard, { borderColor }]}
                    >
                      <View style={styles.budgetCardTop}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.budgetCatName}>{b.category}</Text>
                          <View
                            style={[
                              styles.statusPill,
                              {
                                backgroundColor: badgeTone.bg,
                                borderColor: badgeTone.border,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusPillText,
                                { color: badgeTone.text },
                              ]}
                            >
                              {badgeTone.label}
                            </Text>
                          </View>
                        </View>

                        <Pressable
                          onPress={() => handleDelete(b)}
                          style={styles.removeBtn}
                          accessibilityLabel="Remove guardrail"
                        >
                          <CloseIcon size={16} color={colors.slate400} />
                        </Pressable>
                      </View>

                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${b.bar_width_pct}%`,
                              backgroundColor: badgeTone.bar,
                            },
                            webBarGrad,
                          ]}
                        />
                      </View>

                      <View style={styles.budgetCardFoot}>
                        <View>
                          <Text style={styles.footCaption}>Spent / Cap</Text>
                          <Text style={styles.spentLine}>
                            {formatMoney(b.spent_amount, currency, 2)}{' '}
                            <Text style={styles.capInline}>
                              / {formatMoney(b.limit_amount, currency, 0)}
                            </Text>
                          </Text>
                        </View>

                        <View style={{ alignItems: 'flex-end' }}>
                          {b.remaining_amount >= 0 ? (
                            <>
                              <Text style={styles.footCaption}>Remaining</Text>
                              <Text
                                style={[
                                  styles.remainVal,
                                  { color: colors.emerald300 },
                                ]}
                              >
                                {formatMoney(b.remaining_amount, currency, 2)}
                              </Text>
                            </>
                          ) : (
                            <>
                              <Text
                                style={[
                                  styles.footCaption,
                                  { color: colors.rose300 },
                                ]}
                              >
                                Over Limit
                              </Text>
                              <Text
                                style={[
                                  styles.remainVal,
                                  { color: colors.rose400 },
                                ]}
                              >
                                {formatMoney(
                                  Math.abs(b.remaining_amount),
                                  currency,
                                  2
                                )}
                              </Text>
                            </>
                          )}
                        </View>
                      </View>
                    </GlassSurface>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <GlassSurface borderRadius={24} style={styles.emptyCard}>
              <View style={styles.emptyIconTile}>
                <ClockCircleIcon size={24} color={colors.gold} />
              </View>
              <Text style={styles.emptyTitle}>
                No category caps configured for {activeMonth}
              </Text>
              <Text style={styles.emptySub}>
                Create your first monthly guardrail on the left to unlock real-time utilization
                alerts.
              </Text>
            </GlassSurface>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: 26,
  },
  headerRow: {
    gap: 16,
  },
  headerRowLg: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  headerCopy: {
    gap: 8,
    flex: 1,
  },
  h1: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  subtitle: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 14,
  },
  subtitleMonth: {
    color: colors.pureWhite,
    fontWeight: '600',
  },

  // 3 KPI Strip
  kpiRow: {
    gap: 18,
  },
  kpiRowWide: {
    flexDirection: 'row',
  },
  kpiCard: {
    padding: 24,
    gap: 8,
  },
  kpiLabel: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  kpiVal: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 28,
    fontWeight: '700',
  },
  kpiMeta: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },

  // 12-Col Layout
  mainGrid: {
    gap: 22,
  },
  mainGridLg: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  formCard: {
    padding: 26,
    gap: 16,
  },
  formTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700',
  },
  formSub: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    marginTop: 4,
  },
  field: {
    gap: 6,
  },
  fieldLabel: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  thresholdHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  thresholdBadge: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
  },
  thresholdBadgeText: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  thresholdHint: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
  },
  saveBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: colors.gold,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '700',
  },

  rightCol: {
    width: '100%',
  },
  loaderBox: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  cardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  cardItemWrap: {
    width: '100%',
  },
  cardItemHalf: {
    width: '48.4%',
  },
  budgetCard: {
    padding: 24,
    gap: 16,
  },
  budgetCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  budgetCatName: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '700',
  },
  statusPill: {
    alignSelf: 'flex-start',
    marginTop: 5,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '700',
  },
  removeBtn: {
    padding: 8,
    borderRadius: 999,
  },
  progressTrack: {
    width: '100%',
    height: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(7, 11, 20, 0.80)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  budgetCardFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  footCaption: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  spentLine: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  capInline: {
    color: colors.slate400,
    fontWeight: '400',
  },
  remainVal: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },

  // Empty State
  emptyCard: {
    paddingVertical: 60,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconTile: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  emptyTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 420,
    lineHeight: 20,
  },
});
