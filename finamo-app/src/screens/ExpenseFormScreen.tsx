import React, { useEffect, useState } from 'react';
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
import type { EbiBucket } from '../api/types';
import { CheckIcon } from '../components/brand/Icons';
import { GlassSurface } from '../components/ui/GlassSurface';
import {
  FlashBanner,
  InputLux,
  KickerPill,
  SelectLux,
} from '../components/ui/LuxControls';
import { useAuth } from '../context/AuthContext';
import { buildHref, useRouter } from '../navigation/router';
import { todayIso } from '../theme/format';
import { colors, fonts } from '../theme/tokens';

const LANE_CARDS: {
  key: EbiBucket;
  dotColor: string;
  activeBg: string;
  subtitle: string;
}[] = [
  {
    key: 'Expense',
    dotColor: colors.electric,
    activeBg: colors.electricSoft,
    subtitle: 'Daily & lifestyle spend',
  },
  {
    key: 'Budget',
    dotColor: colors.gold,
    activeBg: colors.goldSoft,
    subtitle: 'Planned bills & EMIs',
  },
  {
    key: 'Invest',
    dotColor: colors.emerald,
    activeBg: colors.emeraldSoft,
    subtitle: 'Compounding assets & SIPs',
  },
];

export function ExpenseFormScreen({ mode }: { mode: 'add' | 'edit' }) {
  const { token, user, meta } = useAuth();
  const { location, navigate } = useRouter();
  const { width } = useWindowDimensions();
  const isSm = width >= 640;

  const editId = mode === 'edit' ? parseInt(location.params.id || '0', 10) : 0;
  const requestedBucket = location.query.bucket;
  const defaultBucket: EbiBucket =
    requestedBucket === 'Budget' || requestedBucket === 'Invest' || requestedBucket === 'Expense'
      ? requestedBucket
      : 'Expense';

  const [ebiBucket, setEbiBucket] = useState<string>(defaultBucket);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(meta.categories[0] || 'Food & Dining');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [expenseDate, setExpenseDate] = useState(todayIso());
  const [isRecurring, setIsRecurring] = useState(false);
  const [notes, setNotes] = useState('');

  const [loadingItem, setLoadingItem] = useState(mode === 'edit');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mode !== 'add') return;
    setEbiBucket(defaultBucket);
    setTitle('');
    setAmount('');
    setCategory(meta.categories[0] || 'Food & Dining');
    setPaymentMethod('UPI');
    setExpenseDate(todayIso());
    setIsRecurring(false);
    setNotes('');
    setError(null);
  }, [mode, defaultBucket, meta.categories]);

  useEffect(() => {
    if (mode !== 'edit' || !token || !editId) return;
    let active = true;
    setLoadingItem(true);
    setError(null);
    (async () => {
      try {
        const existing = await api.getExpense(token, editId);
        if (!active) return;
        setEbiBucket(existing.ebi_bucket);
        setTitle(existing.title);
        setAmount(String(existing.amount));
        setCategory(existing.category);
        setPaymentMethod(existing.payment_method);
        setExpenseDate(existing.expense_date);
        setIsRecurring(existing.is_recurring);
        setNotes(existing.notes || '');
      } catch (err: any) {
        if (active) setError(err?.message || 'Expense not found.');
      } finally {
        if (active) setLoadingItem(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [mode, token, editId]);

  const handleSubmit = async () => {
    if (!token) return;
    const cleanTitle = title.trim();
    const parsedAmount = parseFloat(amount);
    if (!cleanTitle) {
      setError('Please enter a title or description.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expenseDate.trim())) {
      setError('Date must be in YYYY-MM-DD format.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: cleanTitle,
        amount: parsedAmount,
        category,
        ebi_bucket: ebiBucket,
        payment_method: paymentMethod,
        expense_date: expenseDate.trim(),
        is_recurring: isRecurring,
        notes: notes.trim() || '',
      };

      if (mode === 'edit' && editId) {
        const updated = await api.updateExpense(token, editId, payload);
        navigate(
          buildHref('/expenses', {
            month: updated.expense_date.slice(0, 7),
            saved: 'updated',
          })
        );
      } else {
        const created = await api.createExpense(token, payload);
        navigate(
          buildHref('/expenses', {
            month: created.expense_date.slice(0, 7),
            saved: 'created',
          })
        );
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to save entry.');
    } finally {
      setSaving(false);
    }
  };

  const currency = user?.currency || '₹';

  const webGoldBtn =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #D4AF37 0%, #FCD34D 100%)',
          boxShadow: '0 12px 30px rgba(212, 175, 55, 0.24)',
        } as any)
      : undefined;

  return (
    <View style={styles.container}>
      {/* Studio Header */}
      <View style={[styles.headerRow, isSm && styles.headerRowWide]}>
        <View style={styles.headerCopy}>
          <KickerPill label="EBI Entry Studio" color={colors.gold} />
          <Text style={styles.h1}>
            {mode === 'edit' ? 'Refine Ledger Entry' : 'Log New EBI Entry'}
          </Text>
          <Text style={styles.subtitle}>
            Assign every outgoing rupee intentionally to Expense, Budget, or Invest.
          </Text>
        </View>

        <Pressable
          onPress={() => navigate('/expenses')}
          style={styles.backBtn}
        >
          <Text style={styles.backBtnText}>← Back to Ledger</Text>
        </Pressable>
      </View>

      {/* Glass Studio Form Card */}
      <GlassSurface borderRadius={32} topGoldLine style={styles.card}>
        {error ? <FlashBanner tone="rose" message={error} /> : null}

        {loadingItem ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator color={colors.gold} size="large" />
          </View>
        ) : (
          <View style={styles.formStack}>
            {/* 1. Visual 3-Card EBI Rule Lane Picker */}
            <View style={{ gap: 10 }}>
              <Text style={styles.sectionLabel}>1. SELECT EBI RULE LANE</Text>
              <View style={[styles.laneGrid, isSm && styles.laneGridRow]}>
                {LANE_CARDS.map((lane) => {
                  const active = ebiBucket === lane.key;
                  return (
                    <Pressable
                      key={lane.key}
                      onPress={() => setEbiBucket(lane.key)}
                      style={[
                        styles.laneCard,
                        isSm && { flex: 1 },
                        active && {
                          borderColor: lane.dotColor,
                          backgroundColor: lane.activeBg,
                        },
                      ]}
                    >
                      <View style={styles.laneTitleRow}>
                        <View
                          style={[
                            styles.laneDot,
                            { backgroundColor: lane.dotColor },
                          ]}
                        />
                        <Text style={styles.laneName}>{lane.key}</Text>
                      </View>
                      <Text style={styles.laneSubtitle}>{lane.subtitle}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Title & Amount */}
            <View style={[styles.twoFieldGrid, isSm && styles.twoFieldGridRow]}>
              <View style={[styles.fieldCol, isSm && { flex: 7 }]}>
                <Text style={styles.fieldLabel}>Title / Description</Text>
                <InputLux
                  value={title}
                  onChangeText={setTitle}
                  maxLength={160}
                  placeholder="e.g., Fresh Groceries, Rent, or Nifty 50 SIP"
                />
              </View>

              <View style={[styles.fieldCol, isSm && { flex: 5 }]}>
                <Text style={styles.fieldLabel}>Amount ({currency})</Text>
                <InputLux
                  value={amount}
                  onChangeText={setAmount}
                  currencyPrefix={currency}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  inputStyle={{ fontFamily: fonts.display, fontWeight: '700' }}
                />
              </View>
            </View>

            {/* Category, Payment Method & Date */}
            <View style={[styles.threeFieldGrid, isSm && styles.threeFieldGridRow]}>
              <View style={[styles.fieldCol, isSm && { flex: 1 }]}>
                <Text style={styles.fieldLabel}>Category</Text>
                <SelectLux
                  label="Category"
                  value={category}
                  onChange={setCategory}
                  options={meta.categories.map((c) => ({ label: c, value: c }))}
                />
              </View>

              <View style={[styles.fieldCol, isSm && { flex: 1 }]}>
                <Text style={styles.fieldLabel}>Payment Method</Text>
                <SelectLux
                  label="Payment Method"
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                  options={meta.payment_methods.map((pm) => ({ label: pm, value: pm }))}
                />
              </View>

              <View style={[styles.fieldCol, isSm && { flex: 1 }]}>
                <Text style={styles.fieldLabel}>Date</Text>
                <InputLux
                  webType="date"
                  value={expenseDate}
                  onChangeText={setExpenseDate}
                  placeholder="YYYY-MM-DD"
                />
              </View>
            </View>

            {/* Recurring Toggle Pill */}
            <Pressable
              onPress={() => setIsRecurring((v) => !v)}
              style={styles.recurringBox}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.recurringTitle}>Recurring Monthly Commitment</Text>
                <Text style={styles.recurringSub}>
                  Flag subscriptions, rent, EMIs, or automated SIPs for proactive tracking.
                </Text>
              </View>
              <View
                style={[
                  styles.checkbox,
                  isRecurring && styles.checkboxChecked,
                ]}
              >
                {isRecurring ? (
                  <CheckIcon size={13} color={colors.obsidian} strokeWidth={3} />
                ) : null}
              </View>
            </Pressable>

            {/* Notes */}
            <View style={styles.fieldCol}>
              <Text style={styles.fieldLabel}>Notes (Optional)</Text>
              <InputLux
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
                placeholder="Optional bill reference, merchant note, or investment thesis..."
              />
            </View>

            {/* Submit Row */}
            <View style={styles.submitRow}>
              <Pressable
                onPress={handleSubmit}
                disabled={saving}
                style={[styles.saveBtn, webGoldBtn, saving && { opacity: 0.65 }]}
              >
                {saving ? (
                  <ActivityIndicator color={colors.obsidian} size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>
                    {mode === 'edit' ? 'Save Updated Entry' : 'Save EBI Entry'}
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => navigate('/expenses')}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        )}
      </GlassSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    maxWidth: 768,
    width: '100%',
    alignSelf: 'center',
    gap: 24,
  },
  headerRow: {
    gap: 14,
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
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  subtitle: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 14,
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  backBtnText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    padding: 30,
    gap: 20,
  },
  loaderWrap: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  formStack: {
    gap: 22,
  },
  sectionLabel: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  laneGrid: {
    gap: 12,
  },
  laneGridRow: {
    flexDirection: 'row',
  },
  laneCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(7, 11, 20, 0.50)',
  },
  laneTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  laneDot: {
    width: 10,
    height: 10,
    borderRadius: 99,
  },
  laneName: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 14,
    fontWeight: '700',
  },
  laneSubtitle: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
    marginTop: 4,
  },
  twoFieldGrid: {
    gap: 16,
  },
  twoFieldGridRow: {
    flexDirection: 'row',
  },
  threeFieldGrid: {
    gap: 16,
  },
  threeFieldGridRow: {
    flexDirection: 'row',
  },
  fieldCol: {
    gap: 6,
  },
  fieldLabel: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  recurringBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(7, 11, 20, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  recurringTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  recurringSub: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.6,
    borderColor: colors.slate400,
    backgroundColor: colors.obsidianInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.amber300,
    borderColor: colors.amber300,
  },
  submitRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingTop: 6,
  },
  saveBtn: {
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: colors.gold,
    alignItems: 'center',
  },
  saveBtnText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '700',
  },
  cancelBtn: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 999,
  },
  cancelBtnText: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
});
