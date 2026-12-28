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
import type { WealthItem, WealthOverview } from '../api/types';
import { CloseIcon } from '../components/brand/Icons';
import { BalanceBeam } from '../components/charts/BalanceBeam';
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
import { formatMoney } from '../theme/format';
import { colors, fonts } from '../theme/tokens';

export function WealthScreen() {
  const { token, user, meta } = useAuth();
  const { location, navigate } = useRouter();
  const { width } = useWindowDimensions();

  const isLg = width >= 1024;
  const isMd = width >= 768;

  const saved = location.query.saved || '';
  const queryError = location.query.error || '';

  const [wealth, setWealth] = useState<WealthOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(queryError || null);

  // Record Asset or Liability Studio state (1:1 templates/wealth.html + main.js syncWealthCategories)
  const [itemType, setItemType] = useState<'asset' | 'liability'>('asset');
  const [category, setCategory] = useState(
    meta.asset_categories[0] || 'Emergency Reserve'
  );
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setError(queryError || null);
  }, [queryError]);

  const loadWealth = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await api.getWealth(token);
      setWealth(res);
    } catch (err: any) {
      setError(err?.message || 'Unable to load balance sheet.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadWealth();
  }, [loadWealth]);

  const handleChangeSide = (nextSide: string) => {
    const cleanSide: 'asset' | 'liability' =
      nextSide === 'liability' ? 'liability' : 'asset';
    setItemType(cleanSide);
    const list =
      cleanSide === 'asset' ? meta.asset_categories : meta.liability_categories;
    if (!list.includes(category)) {
      setCategory(list[0] || '');
    }
  };

  const handleAdd = async () => {
    if (!token) return;
    const cleanName = name.trim();
    if (!cleanName) {
      setError('Item name is required (max 160 characters).');
      return;
    }
    const parsedAmt = parseFloat(amount);
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      setError('Item value must be greater than zero.');
      return;
    }
    let parsedDue: number | null = null;
    if (dueDay.trim() !== '') {
      const d = parseInt(dueDay.trim(), 10);
      if (!Number.isFinite(d) || d < 1 || d > 31) {
        setError('Due day must be between 1 and 31.');
        return;
      }
      parsedDue = d;
    }

    setSaving(true);
    setError(null);
    try {
      await api.createWealth(token, {
        name: cleanName,
        item_type: itemType,
        category,
        amount: parsedAmt,
        due_day: parsedDue,
        notes: notes.trim() || null,
      });
      setName('');
      setAmount('');
      setDueDay('');
      setNotes('');
      navigate(buildHref('/wealth', { saved: '1' }), { replace: true });
      await loadWealth();
    } catch (err: any) {
      setError(err?.message || 'Unable to add balance sheet item.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: WealthItem) => {
    confirmAction(
      `Remove '${item.name}'?`,
      async () => {
        if (!token) return;
        try {
          await api.deleteWealth(token, item.id);
          navigate(buildHref('/wealth', { saved: 'deleted' }), {
            replace: true,
          });
          await loadWealth();
        } catch (err: any) {
          setError(err?.message || 'Unable to remove item.');
        }
      },
      'Remove Item'
    );
  };

  const currency = user?.currency || '₹';
  const activeCategories =
    itemType === 'asset' ? meta.asset_categories : meta.liability_categories;

  const webGoldBtn =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #D4AF37 0%, #FCD34D 100%)',
        } as any)
      : undefined;

  const webEmeraldBar =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #10B981 0%, #34D399 100%)',
        } as any)
      : undefined;

  return (
    <View style={styles.page}>
      {saved === '1' ? (
        <FlashBanner tone="emerald" message="Wealth balance sheet updated." />
      ) : saved === 'deleted' ? (
        <FlashBanner
          tone="gold"
          icon="none"
          message="Item removed from balance sheet."
        />
      ) : null}

      {error ? (
        <FlashBanner tone="rose" message={error} onDismiss={() => setError(null)} />
      ) : null}

      {/* Header */}
      <View style={styles.header}>
        <KickerPill label="Private Balance Sheet" color={colors.emerald300} />
        <Text style={styles.h1}>Assets vs. Liabilities</Text>
        <Text style={styles.subtitle}>
          Build appreciating strength on the left, eliminate high-interest bill drag on the right.
        </Text>
      </View>

      {loading && !wealth ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator color={colors.gold} size="large" />
        </View>
      ) : wealth ? (
        <>
          {/* Hero Showcase: Net Worth + Live Rotating Balance Beam */}
          <GlassSurface
            borderRadius={32}
            topLeftOrbColor="rgba(16, 185, 129, 0.12)"
            bottomRightOrbColor="rgba(244, 63, 94, 0.10)"
            style={styles.heroCard}
          >
            <View style={[styles.heroGrid, isLg && styles.heroGridLg]}>
              <View style={[styles.heroLeft, isLg && { flex: 6 }]}>
                <View>
                  <Text style={styles.netWorthCaption}>CURRENT NET WORTH</Text>
                  <Text
                    style={[
                      styles.netWorthValue,
                      {
                        color:
                          wealth.net_worth >= 0
                            ? colors.pureWhite
                            : colors.rose400,
                      },
                    ]}
                  >
                    {formatMoney(wealth.net_worth, currency, 2)}
                  </Text>
                </View>

                <View style={styles.sideTotalsRow}>
                  <View style={styles.assetTotalBox}>
                    <Text
                      style={[
                        styles.sideTotalCaption,
                        { color: colors.emerald300 },
                      ]}
                    >
                      TOTAL ASSETS
                    </Text>
                    <Text style={styles.sideTotalVal}>
                      {formatMoney(wealth.total_assets, currency, 2)}
                    </Text>
                  </View>

                  <View style={styles.liabilityTotalBox}>
                    <Text
                      style={[
                        styles.sideTotalCaption,
                        { color: colors.rose300 },
                      ]}
                    >
                      TOTAL LIABILITIES
                    </Text>
                    <Text style={styles.sideTotalVal}>
                      {formatMoney(wealth.total_liabilities, currency, 2)}
                    </Text>
                  </View>
                </View>

                <View style={{ gap: 6 }}>
                  <View style={styles.strengthHeader}>
                    <Text style={styles.strengthLabel}>
                      Asset Strength ({wealth.asset_share_pct}%)
                    </Text>
                    <Text style={styles.strengthVerdict}>{wealth.verdict}</Text>
                  </View>
                  <View style={styles.strengthTrack}>
                    <View
                      style={[
                        styles.strengthFill,
                        {
                          width: `${Math.max(
                            0,
                            Math.min(100, wealth.asset_share_pct)
                          )}%`,
                        },
                        webEmeraldBar,
                      ]}
                    />
                  </View>
                </View>
              </View>

              <View style={[isLg && { flex: 6 }]}>
                <BalanceBeam
                  tiltDeg={wealth.beam_tilt_deg}
                  verdict={wealth.verdict}
                  tone={wealth.verdict_tone}
                  uid="sheet-beam"
                  style={{ borderRadius: 24, padding: 24 }}
                />
              </View>
            </View>
          </GlassSurface>

          {/* Add Asset / Liability Studio (12-Col 2-Row Form) */}
          <GlassSurface borderRadius={24} style={styles.studioCard}>
            <Text style={styles.studioTitle}>Record Asset or Liability</Text>

            {/* Row 1: Balance Side (3) + Category (4) + Item Name (5) */}
            <View style={[styles.formRow, isMd && styles.formRowWide]}>
              <View style={[styles.fieldCol, isMd && { flex: 3 }]}>
                <Text style={styles.fieldLabel}>Balance Side</Text>
                <SelectLux
                  label="Balance Side"
                  value={itemType}
                  onChange={handleChangeSide}
                  options={[
                    { label: 'Asset (+ Wealth)', value: 'asset' },
                    { label: 'Liability (− Debt/Bill)', value: 'liability' },
                  ]}
                />
              </View>

              <View style={[styles.fieldCol, isMd && { flex: 4 }]}>
                <Text style={styles.fieldLabel}>Category</Text>
                <SelectLux
                  label="Category"
                  value={category}
                  onChange={setCategory}
                  options={activeCategories.map((c) => ({ label: c, value: c }))}
                />
              </View>

              <View style={[styles.fieldCol, isMd && { flex: 5 }]}>
                <Text style={styles.fieldLabel}>Item Name</Text>
                <InputLux
                  value={name}
                  onChangeText={setName}
                  maxLength={160}
                  placeholder="e.g., High-Yield Emergency Reserve or Credit Card Statement"
                />
              </View>
            </View>

            {/* Row 2: Value/Balance (4) + Bill Due Day (3) + Notes (3) + Add Item (2) */}
            <View style={[styles.formRow, isMd && styles.formRowBottomWide]}>
              <View style={[styles.fieldCol, isMd && { flex: 4 }]}>
                <Text style={styles.fieldLabel}>Value / Balance ({currency})</Text>
                <InputLux
                  value={amount}
                  onChangeText={setAmount}
                  placeholder="50000"
                  keyboardType="decimal-pad"
                  inputStyle={{ fontFamily: fonts.display, fontWeight: '700' }}
                />
              </View>

              <View style={[styles.fieldCol, isMd && { flex: 3 }]}>
                <Text style={styles.fieldLabel}>
                  Bill Due Day (1–31, optional)
                </Text>
                <InputLux
                  value={dueDay}
                  onChangeText={setDueDay}
                  placeholder="e.g., 15"
                  keyboardType="number-pad"
                />
              </View>

              <View style={[styles.fieldCol, isMd && { flex: 3 }]}>
                <Text style={styles.fieldLabel}>Notes (Optional)</Text>
                <InputLux
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Optional details"
                />
              </View>

              <View style={[isMd && { flex: 2 }]}>
                <Pressable
                  onPress={handleAdd}
                  disabled={saving}
                  style={[styles.addBtn, webGoldBtn, saving && { opacity: 0.65 }]}
                >
                  <Text style={styles.addBtnText}>
                    {saving ? '...' : '+ Add Item'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </GlassSurface>

          {/* Dual Columns: Assets Vault vs Liabilities Watch */}
          <View style={[styles.dualCols, isLg && styles.dualColsLg]}>
            {/* Assets Vault */}
            <GlassSurface
              borderRadius={24}
              style={[
                styles.vaultCard,
                { borderColor: 'rgba(16, 185, 129, 0.25)' },
                isLg && { flex: 1 },
              ]}
            >
              <View style={styles.vaultHeader}>
                <View style={styles.vaultTitleRow}>
                  <View
                    style={[
                      styles.vaultDot,
                      { backgroundColor: colors.emerald },
                    ]}
                  />
                  <Text style={styles.vaultTitle}>
                    Assets Vault ({wealth.assets.length})
                  </Text>
                </View>
                <Text style={[styles.vaultTotal, { color: colors.emerald300 }]}>
                  {formatMoney(wealth.total_assets, currency, 2)}
                </Text>
              </View>

              {wealth.assets.length > 0 ? (
                <View style={{ gap: 12 }}>
                  {wealth.assets.map((item) => (
                    <View key={item.id} style={styles.vaultItemRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.vaultItemName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text style={styles.vaultItemMeta} numberOfLines={1}>
                          {item.category}
                          {item.notes ? ` · ${item.notes}` : ''}
                        </Text>
                      </View>

                      <View style={styles.vaultItemRight}>
                        <Text
                          style={[
                            styles.vaultItemAmt,
                            { color: colors.emerald300 },
                          ]}
                        >
                          {formatMoney(item.amount, currency, 2)}
                        </Text>
                        <Pressable
                          onPress={() => handleDelete(item)}
                          style={styles.deleteIconBtn}
                          accessibilityLabel="Delete asset"
                        >
                          <CloseIcon size={16} color={colors.slate400} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.dashedEmpty}>
                  <Text style={styles.emptyMutedText}>
                    No assets recorded yet. Add emergency reserves, index portfolios, or property
                    above.
                  </Text>
                </View>
              )}
            </GlassSurface>

            {/* Liabilities Watch */}
            <GlassSurface
              borderRadius={24}
              style={[
                styles.vaultCard,
                { borderColor: 'rgba(244, 63, 94, 0.25)' },
                isLg && { flex: 1 },
              ]}
            >
              <View style={styles.vaultHeader}>
                <View style={styles.vaultTitleRow}>
                  <View
                    style={[styles.vaultDot, { backgroundColor: colors.rose }]}
                  />
                  <Text style={styles.vaultTitle}>
                    Liabilities Watch ({wealth.liabilities.length})
                  </Text>
                </View>
                <Text style={[styles.vaultTotal, { color: colors.rose300 }]}>
                  {formatMoney(wealth.total_liabilities, currency, 2)}
                </Text>
              </View>

              {wealth.liabilities.length > 0 ? (
                <View style={{ gap: 12 }}>
                  {wealth.liabilities.map((item) => (
                    <View key={item.id} style={styles.vaultItemRow}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.liabTitleLine}>
                          <Text style={styles.vaultItemName} numberOfLines={1}>
                            {item.name}
                          </Text>
                          {item.due_day ? (
                            <View style={styles.dueBadge}>
                              <Text style={styles.dueBadgeText}>
                                Due Day {item.due_day}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.vaultItemMeta} numberOfLines={1}>
                          {item.category}
                          {item.notes ? ` · ${item.notes}` : ''}
                        </Text>
                      </View>

                      <View style={styles.vaultItemRight}>
                        <Text
                          style={[
                            styles.vaultItemAmt,
                            { color: colors.rose300 },
                          ]}
                        >
                          {formatMoney(item.amount, currency, 2)}
                        </Text>
                        <Pressable
                          onPress={() => handleDelete(item)}
                          style={styles.deleteIconBtn}
                          accessibilityLabel="Delete liability"
                        >
                          <CloseIcon size={16} color={colors.slate400} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.dashedEmpty}>
                  <Text
                    style={[styles.emptyMutedText, { color: colors.emerald300 }]}
                  >
                    Zero liabilities recorded — clean debt-free slate!
                  </Text>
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
  header: {
    gap: 8,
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
  loaderBox: {
    paddingVertical: 70,
    alignItems: 'center',
  },

  // Hero Showcase
  heroCard: {
    padding: 30,
  },
  heroGrid: {
    gap: 26,
  },
  heroGridLg: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroLeft: {
    gap: 20,
  },
  netWorthCaption: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.4,
  },
  netWorthValue: {
    fontFamily: fonts.display,
    fontSize: 42,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 4,
  },
  sideTotalsRow: {
    flexDirection: 'row',
    gap: 14,
  },
  assetTotalBox: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  liabilityTotalBox: {
    flex: 1,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(244, 63, 94, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.25)',
  },
  sideTotalCaption: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  sideTotalVal: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 4,
  },
  strengthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  strengthLabel: {
    color: colors.emerald300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  strengthVerdict: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  strengthTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(244, 63, 94, 0.30)',
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.emerald,
  },

  // Studio Form
  studioCard: {
    padding: 26,
    gap: 16,
  },
  studioTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700',
  },
  formRow: {
    gap: 14,
  },
  formRowWide: {
    flexDirection: 'row',
  },
  formRowBottomWide: {
    flexDirection: 'row',
    alignItems: 'flex-end',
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
  addBtn: {
    width: '100%',
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 13,
    fontWeight: '700',
  },

  // Dual Vaults
  dualCols: {
    gap: 22,
  },
  dualColsLg: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  vaultCard: {
    padding: 26,
    gap: 18,
  },
  vaultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  vaultTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  vaultDot: {
    width: 12,
    height: 12,
    borderRadius: 99,
  },
  vaultTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700',
  },
  vaultTotal: {
    fontFamily: fonts.display,
    fontSize: 16,
    fontWeight: '700',
  },
  vaultItemRow: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(7, 11, 20, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  liabTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vaultItemName: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  dueBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  dueBadgeText: {
    color: colors.amber200,
    fontFamily: fonts.sans,
    fontSize: 10,
    fontWeight: '700',
  },
  vaultItemMeta: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    marginTop: 2,
  },
  vaultItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  vaultItemAmt: {
    fontFamily: fonts.display,
    fontSize: 14,
    fontWeight: '700',
  },
  deleteIconBtn: {
    padding: 6,
    borderRadius: 999,
  },
  dashedEmpty: {
    borderRadius: 16,
    backgroundColor: 'rgba(7, 11, 20, 0.45)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 38,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  emptyMutedText: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
});
