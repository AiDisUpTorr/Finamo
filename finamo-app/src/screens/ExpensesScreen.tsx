import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { api } from '../api/client';
import type { ExpenseItem, ExpenseStats } from '../api/types';
import { CurrencyCircleIcon, PlusIcon } from '../components/brand/Icons';
import { confirmAction } from '../components/ui/ConfirmDialog';
import { GlassSurface } from '../components/ui/GlassSurface';
import {
  FlashBanner,
  InputLux,
  KickerPill,
  SelectLux,
} from '../components/ui/LuxControls';
import { useAuth } from '../context/AuthContext';
import { buildHref, useRouter } from '../navigation/router';
import {
  currentMonthKey,
  formatDateShort,
  formatMoney,
  isValidMonthKey,
  shiftMonthKey,
} from '../theme/format';
import { colors, fonts } from '../theme/tokens';

export function ExpensesScreen() {
  const { token, user, meta } = useAuth();
  const { location, navigate } = useRouter();
  const { width } = useWindowDimensions();

  const isXl = width >= 1200;
  const isLg = width >= 1024;
  const isSm = width >= 640;

  // Query state from URL (1:1 routers/pages.py GET /expenses)
  const activeMonth = isValidMonthKey(location.query.month)
    ? location.query.month.trim()
    : currentMonthKey();
  const filterCategory = location.query.category || '';
  const filterBucket = location.query.ebi_bucket || '';
  const filterQ = location.query.q || '';
  const saved = location.query.saved || '';

  // Controlled Filter Dock drafts
  const [draftMonth, setDraftMonth] = useState(activeMonth);
  const [draftCategory, setDraftCategory] = useState(filterCategory);
  const [draftBucket, setDraftBucket] = useState(filterBucket);
  const [draftQ, setDraftQ] = useState(filterQ);

  useEffect(() => {
    setDraftMonth(activeMonth);
    setDraftCategory(filterCategory);
    setDraftBucket(filterBucket);
    setDraftQ(filterQ);
  }, [activeMonth, filterCategory, filterBucket, filterQ]);

  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [monthStats, setMonthStats] = useState<ExpenseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLedger = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.listExpenses(token, {
        month: activeMonth,
        category: filterCategory || undefined,
        ebi_bucket: filterBucket || undefined,
        q: filterQ || undefined,
      });
      setExpenses(res.items);
      setMonthStats(res.stats);
    } catch (err: any) {
      setError(err?.message || 'Failed to load ledger entries.');
    } finally {
      setLoading(false);
    }
  }, [token, activeMonth, filterCategory, filterBucket, filterQ]);

  useEffect(() => {
    void loadLedger();
  }, [loadLedger]);

  const applyFilterForm = () => {
    navigate(
      buildHref('/expenses', {
        month: isValidMonthKey(draftMonth) ? draftMonth : activeMonth,
        category: draftCategory || undefined,
        ebi_bucket: draftBucket || undefined,
        q: draftQ.trim() || undefined,
      })
    );
  };

  const handleDelete = (item: ExpenseItem) => {
    confirmAction(
      `Delete '${item.title}'?`,
      async () => {
        if (!token) return;
        try {
          await api.deleteExpense(token, item.id);
          navigate(
            buildHref('/expenses', {
              month: activeMonth,
              category: filterCategory || undefined,
              ebi_bucket: filterBucket || undefined,
              q: filterQ || undefined,
              saved: 'deleted',
            }),
            { replace: true }
          );
          await loadLedger();
        } catch (err: any) {
          setError(err?.message || 'Unable to delete entry.');
        }
      },
      'Delete Entry'
    );
  };

  const currency = user?.currency || '₹';

  const webGoldBtn =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #D4AF37 0%, #FCD34D 100%)',
          boxShadow: '0 12px 30px rgba(212, 175, 55, 0.22)',
        } as any)
      : undefined;

  return (
    <View style={styles.page}>
      {/* Flash Banners (?saved=created|updated|deleted) */}
      {saved === 'created' ? (
        <FlashBanner tone="emerald" message="Ledger entry logged successfully." />
      ) : saved === 'updated' ? (
        <FlashBanner tone="emerald" message="Ledger entry updated cleanly." />
      ) : saved === 'deleted' ? (
        <FlashBanner
          tone="gold"
          icon="trash"
          message="Entry removed from your ledger."
        />
      ) : null}

      {error ? <FlashBanner tone="rose" message={error} onDismiss={() => setError(null)} /> : null}

      {/* Header */}
      <View style={[styles.headerRow, isSm && styles.headerRowWide]}>
        <View style={styles.headerCopy}>
          <KickerPill label="Clarity Before Spend" color={colors.electric} />
          <Text style={styles.h1}>EBI Ledger</Text>
          <Text style={styles.subtitle}>
            Inspect, filter, and refine every rupee across Expense, Budget & Invest lanes.
          </Text>
        </View>

        <Pressable
          onPress={() => navigate('/expenses/add')}
          style={[styles.logNewBtn, webGoldBtn]}
        >
          <PlusIcon size={15} color={colors.obsidian} strokeWidth={2.5} />
          <Text style={styles.logNewBtnText}>Log New Entry</Text>
        </Pressable>
      </View>

      {/* 4 Summary Cards */}
      <View style={styles.statsGrid}>
        <GlassSurface
          borderRadius={24}
          style={[
            styles.statCard,
            isSm && styles.statCardHalf,
            isXl && styles.statCardQuarter,
          ]}
        >
          <Text style={styles.statLabel}>TOTAL OUTFLOW ({activeMonth})</Text>
          <Text style={styles.statValue}>
            {formatMoney(monthStats?.total_outflow ?? 0, currency, 2)}
          </Text>
          <Text style={styles.statMeta}>
            {monthStats?.count ?? 0} total transactions
          </Text>
        </GlassSurface>

        <GlassSurface
          borderRadius={24}
          style={[
            styles.statCard,
            { borderColor: 'rgba(79, 139, 255, 0.25)' },
            isSm && styles.statCardHalf,
            isXl && styles.statCardQuarter,
          ]}
        >
          <Text style={[styles.statLabel, { color: colors.blue300 }]}>EXPENSE LANE</Text>
          <Text style={[styles.statValue, { color: colors.blue300 }]}>
            {formatMoney(monthStats?.expense_bucket_total ?? 0, currency, 2)}
          </Text>
          <Text style={styles.statMeta}>Daily & discretionary spend</Text>
        </GlassSurface>

        <GlassSurface
          borderRadius={24}
          style={[
            styles.statCard,
            { borderColor: 'rgba(212, 175, 55, 0.25)' },
            isSm && styles.statCardHalf,
            isXl && styles.statCardQuarter,
          ]}
        >
          <Text style={[styles.statLabel, { color: colors.amber200 }]}>BUDGET LANE</Text>
          <Text style={[styles.statValue, { color: colors.gold }]}>
            {formatMoney(monthStats?.budget_bucket_total ?? 0, currency, 2)}
          </Text>
          <Text style={styles.statMeta}>Reserved bills & EMIs</Text>
        </GlassSurface>

        <GlassSurface
          borderRadius={24}
          style={[
            styles.statCard,
            { borderColor: 'rgba(16, 185, 129, 0.25)' },
            isSm && styles.statCardHalf,
            isXl && styles.statCardQuarter,
          ]}
        >
          <Text style={[styles.statLabel, { color: colors.emerald300 }]}>INVEST LANE</Text>
          <Text style={[styles.statValue, { color: colors.emerald300 }]}>
            {formatMoney(monthStats?.invest_bucket_total ?? 0, currency, 2)}
          </Text>
          <Text style={styles.statMeta}>Compounding long-term assets</Text>
        </GlassSurface>
      </View>

      {/* Quick EBI Lane Filter Pills + 12-Col Smart Search Dock */}
      <GlassSurface borderRadius={24} style={styles.filterCard}>
        {/* Quick Lane Pills */}
        <View style={styles.quickLaneRow}>
          <Text style={styles.quickLaneCaption}>Quick Lane:</Text>

          <Pressable
            onPress={() => navigate(buildHref('/expenses', { month: activeMonth }))}
            style={[
              styles.quickPill,
              !filterBucket ? styles.quickPillAllActive : styles.quickPillAllIdle,
            ]}
          >
            <Text
              style={[
                styles.quickPillText,
                !filterBucket ? { color: colors.obsidian } : { color: colors.slate300 },
              ]}
            >
              All
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              navigate(buildHref('/expenses', { month: activeMonth, ebi_bucket: 'Expense' }))
            }
            style={[
              styles.quickPill,
              filterBucket === 'Expense'
                ? { backgroundColor: colors.electric, borderColor: colors.electric }
                : {
                    backgroundColor: 'rgba(79, 139, 255, 0.10)',
                    borderColor: 'rgba(79, 139, 255, 0.25)',
                  },
            ]}
          >
            <Text
              style={[
                styles.quickPillText,
                {
                  color:
                    filterBucket === 'Expense' ? colors.obsidian : colors.blue300,
                },
              ]}
            >
              Expense
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              navigate(buildHref('/expenses', { month: activeMonth, ebi_bucket: 'Budget' }))
            }
            style={[
              styles.quickPill,
              filterBucket === 'Budget'
                ? { backgroundColor: colors.gold, borderColor: colors.gold }
                : {
                    backgroundColor: 'rgba(212, 175, 55, 0.10)',
                    borderColor: 'rgba(212, 175, 55, 0.25)',
                  },
            ]}
          >
            <Text
              style={[
                styles.quickPillText,
                {
                  color:
                    filterBucket === 'Budget' ? colors.obsidian : colors.amber200,
                },
              ]}
            >
              Budget
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              navigate(buildHref('/expenses', { month: activeMonth, ebi_bucket: 'Invest' }))
            }
            style={[
              styles.quickPill,
              filterBucket === 'Invest'
                ? { backgroundColor: colors.emerald, borderColor: colors.emerald }
                : {
                    backgroundColor: 'rgba(16, 185, 129, 0.10)',
                    borderColor: 'rgba(16, 185, 129, 0.25)',
                  },
            ]}
          >
            <Text
              style={[
                styles.quickPillText,
                {
                  color:
                    filterBucket === 'Invest' ? colors.obsidian : colors.emerald300,
                },
              ]}
            >
              Invest
            </Text>
          </Pressable>
        </View>

        {/* 12-Col Smart Search Form */}
        <View style={[styles.filterGrid, isLg && styles.filterGridLg]}>
          {/* Month (2 cols) */}
          <View style={[styles.filterCol, isLg && { flex: 2 }]}>
            <Text style={styles.filterFieldLabel}>MONTH</Text>
            {Platform.OS === 'web' ? (
              React.createElement('input', {
                type: 'month',
                'aria-label': 'Month',
                value: draftMonth,
                onChange: (e: any) => setDraftMonth(e.target.value),
                className: 'finamo-input-web',
                style: {
                  width: '100%',
                  padding: '9.5px 12px',
                  borderRadius: 16,
                  fontSize: 12,
                },
              })
            ) : (
              <View style={styles.nativeMonthBox}>
                <Pressable
                  onPress={() => setDraftMonth((m) => shiftMonthKey(m, -1))}
                  style={styles.nativeMonthArrow}
                >
                  <Text style={styles.nativeMonthArrowTxt}>◀</Text>
                </Pressable>
                <Text style={styles.nativeMonthVal}>{draftMonth}</Text>
                <Pressable
                  onPress={() => setDraftMonth((m) => shiftMonthKey(m, 1))}
                  style={styles.nativeMonthArrow}
                >
                  <Text style={styles.nativeMonthArrowTxt}>▶</Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Category (3 cols) */}
          <View style={[styles.filterCol, isLg && { flex: 3 }]}>
            <Text style={styles.filterFieldLabel}>CATEGORY</Text>
            <SelectLux
              compact
              label="Category"
              value={draftCategory}
              onChange={setDraftCategory}
              options={[
                { label: 'All categories', value: '' },
                ...meta.categories.map((c) => ({ label: c, value: c })),
              ]}
            />
          </View>

          {/* EBI Lane (2 cols) */}
          <View style={[styles.filterCol, isLg && { flex: 2 }]}>
            <Text style={styles.filterFieldLabel}>EBI LANE</Text>
            <SelectLux
              compact
              label="EBI Lane"
              value={draftBucket}
              onChange={setDraftBucket}
              options={[
                { label: 'All lanes', value: '' },
                ...meta.ebi_buckets.map((b) => ({ label: b, value: b })),
              ]}
            />
          </View>

          {/* Search (3 cols) */}
          <View style={[styles.filterCol, isLg && { flex: 3 }]}>
            <Text style={styles.filterFieldLabel}>SEARCH</Text>
            <InputLux
              value={draftQ}
              onChangeText={setDraftQ}
              placeholder="Search title or notes..."
              onSubmitEditing={applyFilterForm}
              inputStyle={{ paddingVertical: 9.5, fontSize: 12 }}
            />
          </View>

          {/* Filter + Reset (2 cols) */}
          <View style={[styles.filterButtonsCol, isLg && { flex: 2 }]}>
            <Pressable onPress={applyFilterForm} style={styles.filterSubmitBtn}>
              <Text style={styles.filterSubmitText}>Filter</Text>
            </Pressable>
            <Pressable
              onPress={() => navigate('/expenses')}
              style={styles.filterResetBtn}
            >
              <Text style={styles.filterResetText}>Reset</Text>
            </Pressable>
          </View>
        </View>
      </GlassSurface>

      {/* 7-Column Ledger Glass Table (1:1 templates/expenses.html lines 116–190) */}
      <GlassSurface borderRadius={24} style={styles.tableSurface}>
        {loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator color={colors.gold} size="large" />
          </View>
        ) : expenses.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
            contentContainerStyle={styles.tableScrollContent}
          >
            <View style={styles.tableInner}>
              {/* Table Header */}
              <View style={styles.theadRow}>
                <Text style={[styles.thText, styles.colDate]}>DATE</Text>
                <Text style={[styles.thText, styles.colDesc]}>DESCRIPTION</Text>
                <Text style={[styles.thText, styles.colCat]}>CATEGORY</Text>
                <Text style={[styles.thText, styles.colLane]}>EBI LANE</Text>
                <Text style={[styles.thText, styles.colMethod]}>METHOD</Text>
                <Text style={[styles.thText, styles.colAmt, { textAlign: 'right' }]}>
                  AMOUNT
                </Text>
                <Text style={[styles.thText, styles.colActions, { textAlign: 'right' }]}>
                  ACTIONS
                </Text>
              </View>

              {/* Table Body */}
              {expenses.map((item, idx) => {
                const isInvest = item.ebi_bucket === 'Invest';
                const isBudget = item.ebi_bucket === 'Budget';
                const badgeStyle = isInvest
                  ? {
                      backgroundColor: colors.emeraldSoft,
                      borderColor: colors.emeraldBorder,
                      dot: colors.emerald,
                      text: colors.emerald300,
                    }
                  : isBudget
                  ? {
                      backgroundColor: colors.goldSoft,
                      borderColor: colors.goldBorder,
                      dot: colors.gold,
                      text: colors.amber200,
                    }
                  : {
                      backgroundColor: colors.electricSoft,
                      borderColor: colors.electricBorder,
                      dot: colors.electric,
                      text: colors.blue300,
                    };

                return (
                  <View
                    key={item.id}
                    style={[styles.tbodyRow, idx > 0 && styles.tbodyDivider]}
                  >
                    {/* 1. Date */}
                    <View style={styles.colDate}>
                      <Text style={styles.tdDate}>{formatDateShort(item.expense_date)}</Text>
                    </View>

                    {/* 2. Description */}
                    <View style={styles.colDesc}>
                      <View style={styles.descTitleRow}>
                        <Text style={styles.tdTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        {item.is_recurring ? (
                          <View style={styles.recBadge}>
                            <Text style={styles.recBadgeText}>Recurring</Text>
                          </View>
                        ) : null}
                      </View>
                      {item.notes ? (
                        <Text style={styles.tdNotes} numberOfLines={1}>
                          {item.notes}
                        </Text>
                      ) : null}
                    </View>

                    {/* 3. Category */}
                    <View style={styles.colCat}>
                      <Text style={styles.tdCategory} numberOfLines={1}>
                        {item.category}
                      </Text>
                    </View>

                    {/* 4. EBI Lane */}
                    <View style={styles.colLane}>
                      <View
                        style={[
                          styles.laneBadge,
                          {
                            backgroundColor: badgeStyle.backgroundColor,
                            borderColor: badgeStyle.borderColor,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.laneBadgeDot,
                            { backgroundColor: badgeStyle.dot },
                          ]}
                        />
                        <Text style={[styles.laneBadgeText, { color: badgeStyle.text }]}>
                          {item.ebi_bucket}
                        </Text>
                      </View>
                    </View>

                    {/* 5. Method */}
                    <View style={styles.colMethod}>
                      <Text style={styles.tdMethod}>{item.payment_method}</Text>
                    </View>

                    {/* 6. Amount */}
                    <View style={[styles.colAmt, { alignItems: 'flex-end' }]}>
                      <Text
                        style={[
                          styles.tdAmount,
                          isInvest && { color: colors.emerald300 },
                        ]}
                      >
                        {formatMoney(item.amount, currency, 2)}
                      </Text>
                    </View>

                    {/* 7. Actions */}
                    <View style={[styles.colActions, styles.actionsCell]}>
                      <Pressable
                        onPress={() => navigate(`/expenses/${item.id}/edit`)}
                        style={styles.editActionBtn}
                      >
                        <Text style={styles.editActionText}>Edit</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => handleDelete(item)}
                        style={styles.deleteActionBtn}
                      >
                        <Text style={styles.deleteActionText}>Delete</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIconBox}>
              <CurrencyCircleIcon size={24} color={colors.electric} />
            </View>
            <Text style={styles.emptyHeading}>No ledger entries match this view</Text>
            <Text style={styles.emptySub}>
              Log an expense, reserved bill, or investment to begin tracking your monthly EBI flow.
            </Text>
            <Pressable
              onPress={() => navigate('/expenses/add')}
              style={styles.emptyLogBtn}
            >
              <Text style={styles.emptyLogBtnText}>+ Log Entry</Text>
            </Pressable>
          </View>
        )}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    gap: 24,
  },
  headerRow: {
    gap: 16,
  },
  headerRowWide: {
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
  logNewBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: colors.gold,
  },
  logNewBtnText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '700',
  },

  // 4 Summary Cards
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  statCard: {
    width: '100%',
    padding: 20,
    gap: 5,
  },
  statCardHalf: {
    width: '48.2%',
  },
  statCardQuarter: {
    flex: 1,
    minWidth: 230,
  },
  statLabel: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  statValue: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 24,
    fontWeight: '700',
    marginTop: 2,
  },
  statMeta: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },

  // Filter Card
  filterCard: {
    padding: 20,
    gap: 16,
  },
  quickLaneRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  quickLaneCaption: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
    marginRight: 4,
  },
  quickPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  quickPillAllActive: {
    backgroundColor: colors.pureWhite,
    borderColor: colors.pureWhite,
  },
  quickPillAllIdle: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  quickPillText: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  filterGrid: {
    gap: 12,
  },
  filterGridLg: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  filterCol: {
    gap: 5,
  },
  filterFieldLabel: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  nativeMonthBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.obsidianInput,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  nativeMonthArrow: {
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nativeMonthArrowTxt: {
    color: colors.slate200,
    fontSize: 9,
    fontWeight: '700',
  },
  nativeMonthVal: {
    color: colors.white,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  filterButtonsCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterSubmitBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.pureWhite,
    alignItems: 'center',
  },
  filterSubmitText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  filterResetBtn: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 16,
  },
  filterResetText: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },

  // 7-Column Glass Ledger Table
  tableSurface: {
    padding: 0,
  },
  loaderWrap: {
    paddingVertical: 64,
    alignItems: 'center',
  },
  tableScrollContent: {
    minWidth: '100%',
  },
  tableInner: {
    minWidth: 920,
    width: '100%',
  },
  theadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(7, 11, 20, 0.42)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.10)',
  },
  thText: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  tbodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
  },
  tbodyDivider: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  colDate: {
    width: 116,
    paddingRight: 10,
  },
  colDesc: {
    flex: 1,
    minWidth: 230,
    paddingRight: 14,
  },
  colCat: {
    width: 156,
    paddingRight: 10,
  },
  colLane: {
    width: 124,
    paddingRight: 10,
  },
  colMethod: {
    width: 116,
    paddingRight: 10,
  },
  colAmt: {
    width: 132,
    paddingLeft: 8,
  },
  colActions: {
    width: 152,
    paddingLeft: 10,
  },
  tdDate: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  descTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tdTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  recBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  recBadgeText: {
    color: colors.amber200,
    fontFamily: fonts.sans,
    fontSize: 10,
    fontWeight: '600',
  },
  tdNotes: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    marginTop: 2,
  },
  tdCategory: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  laneBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  laneBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 99,
  },
  laneBadgeText: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  tdMethod: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  tdAmount: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 14,
    fontWeight: '700',
  },
  actionsCell: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  editActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  editActionText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  deleteActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(244, 63, 94, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.30)',
  },
  deleteActionText: {
    color: colors.rose300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },

  // Empty State
  emptyWrap: {
    paddingVertical: 60,
    paddingHorizontal: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.electricSoft,
    borderWidth: 1,
    borderColor: colors.electricBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyHeading: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 18,
    fontWeight: '700',
  },
  emptySub: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 430,
    lineHeight: 20,
  },
  emptyLogBtn: {
    marginTop: 6,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: colors.gold,
  },
  emptyLogBtnText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
});
