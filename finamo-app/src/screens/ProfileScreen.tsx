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
import { GlassSurface } from '../components/ui/GlassSurface';
import { FlashBanner, InputLux } from '../components/ui/LuxControls';
import { useAuth } from '../context/AuthContext';
import { buildHref, useRouter } from '../navigation/router';
import { computePasswordStrength, formatMoney } from '../theme/format';
import { colors, fonts } from '../theme/tokens';

function titleCase(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

export function ProfileScreen() {
  const { token, user, meta, setUser } = useAuth();
  const { location, navigate } = useRouter();
  const { width } = useWindowDimensions();

  const isLg = width >= 1024;
  const isSm = width >= 640;

  const saved = location.query.saved || '';
  const queryError = location.query.error || '';

  const [name, setName] = useState(user?.name || '');
  const [currency, setCurrency] = useState(user?.currency || '₹');
  const [ebiFocus, setEbiFocus] = useState(user?.ebi_focus || 'Expense');
  const [monthlyIncome, setMonthlyIncome] = useState(
    String(user?.monthly_income ?? 0)
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);
  const [error, setError] = useState<string | null>(queryError || null);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setCurrency(user.currency);
    setEbiFocus(user.ebi_focus);
    setMonthlyIncome(String(user.monthly_income ?? 0));
  }, [user]);

  useEffect(() => {
    setError(queryError || null);
  }, [queryError]);

  const handleSavePreferences = async () => {
    if (!token) return;
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    const parsedIncome = parseFloat(monthlyIncome || '0');
    if (!Number.isFinite(parsedIncome) || parsedIncome < 0) {
      setError('Monthly income must be zero or a positive amount.');
      return;
    }

    setSavingProfile(true);
    setError(null);
    try {
      const res = await api.updateProfile(token, {
        name: name.trim(),
        currency,
        monthly_income: parsedIncome,
        ebi_focus: ebiFocus,
      });
      setUser(res.user);
      navigate(buildHref('/profile', { saved: 'profile' }), { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Unable to update preferences.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!token) return;
    if (user?.has_password && !currentPassword) {
      setError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }

    setSavingPass(true);
    setError(null);
    try {
      const res = await api.changePassword(token, {
        current_password: user?.has_password ? currentPassword : NoneIfEmpty(currentPassword),
        new_password: newPassword,
      });
      setUser(res.user);
      setCurrentPassword('');
      setNewPassword('');
      navigate(buildHref('/profile', { saved: 'password' }), { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Unable to update password.');
    } finally {
      setSavingPass(false);
    }
  };

  const initial = (user?.name?.trim()?.[0] || 'F').toUpperCase();
  const passStrength = computePasswordStrength(newPassword);

  const webMonogramGrad =
    Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(135deg, rgba(212, 175, 55, 0.30) 0%, rgba(79, 139, 255, 0.20) 50%, rgba(16, 185, 129, 0.25) 100%)',
        } as any)
      : undefined;

  const webGoldBtn =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #D4AF37 0%, #FCD34D 100%)',
          boxShadow: '0 10px 28px rgba(212, 175, 55, 0.22)',
        } as any)
      : undefined;

  return (
    <View style={styles.container}>
      {saved === 'profile' ? (
        <FlashBanner
          tone="emerald"
          message="Workspace preferences updated."
        />
      ) : saved === 'password' ? (
        <FlashBanner
          tone="emerald"
          message="Password rotated securely with Argon2id."
        />
      ) : null}

      {error ? (
        <FlashBanner tone="rose" message={error} onDismiss={() => setError(null)} />
      ) : null}

      {/* Executive Profile Banner */}
      <GlassSurface
        borderRadius={32}
        topRightOrbColor="rgba(212, 175, 55, 0.12)"
        style={styles.bannerCard}
      >
        <View style={[styles.bannerInner, isSm && styles.bannerInnerRow]}>
          <View style={styles.bannerLeft}>
            <View style={[styles.monogramTile, webMonogramGrad]}>
              <Text style={styles.monogramLetter}>{initial}</Text>
            </View>

            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.nameLine}>
                <Text style={styles.userName}>{user?.name}</Text>
                <View style={styles.focusBadge}>
                  <Text style={styles.focusBadgeText}>
                    {user?.ebi_focus} Focus
                  </Text>
                </View>
              </View>

              <Text style={styles.userEmail}>
                {user?.email}
                {user?.oauth_provider ? (
                  <Text style={styles.oauthLinkedText}>
                    {' '}
                    · {titleCase(user.oauth_provider)} OAuth 2.0 Linked
                  </Text>
                ) : null}
              </Text>
            </View>
          </View>

          <View style={isSm ? { alignItems: 'flex-end' } : undefined}>
            <Text style={styles.incomeCaption}>MONTHLY INCOME BASELINE</Text>
            <Text style={styles.incomeValue}>
              {formatMoney(
                user?.monthly_income ?? 0,
                user?.currency || '₹',
                2
              )}
            </Text>
          </View>
        </View>
      </GlassSurface>

      {/* Two Columns: Preferences Studio + Argon2id Security Vault */}
      <View style={[styles.twoCols, isLg && styles.twoColsLg]}>
        {/* Left: Financial Baseline & Currency Studio */}
        <GlassSurface
          borderRadius={24}
          style={[styles.studioCard, isLg && { flex: 1 }]}
        >
          <View>
            <Text style={styles.cardHeading}>Financial Baseline</Text>
            <Text style={styles.cardSub}>
              Configure your display currency, monthly income baseline, and primary EBI lane.
            </Text>
          </View>

          <View style={styles.formStack}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <InputLux value={name} onChangeText={setName} />
            </View>

            {/* Interactive 5-Col Currency Pill Picker */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Display Currency</Text>
              <View style={styles.pillsRow}>
                {meta.currencies.map((cur) => {
                  const active = currency === cur;
                  return (
                    <Pressable
                      key={cur}
                      onPress={() => setCurrency(cur)}
                      style={[
                        styles.currencyPill,
                        active && styles.currencyPillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.currencyPillText,
                          active && styles.currencyPillTextActive,
                        ]}
                      >
                        {cur}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Interactive 3-Col EBI Focus Pill Picker */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Primary EBI Focus</Text>
              <View style={styles.pillsRow}>
                {meta.ebi_buckets.map((b) => {
                  const active = ebiFocus === b;
                  return (
                    <Pressable
                      key={b}
                      onPress={() => setEbiFocus(b)}
                      style={[
                        styles.focusOptionPill,
                        active && styles.focusOptionPillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.focusOptionText,
                          active && styles.focusOptionTextActive,
                        ]}
                      >
                        {b}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>
                Monthly Income ({currency})
              </Text>
              <InputLux
                value={monthlyIncome}
                onChangeText={setMonthlyIncome}
                keyboardType="decimal-pad"
                inputStyle={{ fontFamily: fonts.display, fontWeight: '700' }}
              />
            </View>

            <Pressable
              onPress={handleSavePreferences}
              disabled={savingProfile}
              style={[
                styles.savePrefsBtn,
                webGoldBtn,
                savingProfile && { opacity: 0.65 },
              ]}
            >
              {savingProfile ? (
                <ActivityIndicator color={colors.obsidian} size="small" />
              ) : (
                <Text style={styles.savePrefsText}>
                  Save Workspace Preferences
                </Text>
              )}
            </Pressable>
          </View>
        </GlassSurface>

        {/* Right: Security & Argon2id Password Vault */}
        <GlassSurface
          borderRadius={24}
          style={[
            styles.studioCard,
            isLg && { flex: 1 },
            { justifyContent: 'space-between' },
          ]}
        >
          <View style={styles.formStack}>
            <View>
              <View style={styles.vaultHeadRow}>
                <Text style={styles.cardHeading}>Security Vault</Text>
                <View style={styles.argonBadge}>
                  <Text style={styles.argonBadgeText}>ARGON2ID + JWT</Text>
                </View>
              </View>
              <Text style={styles.cardSub}>
                Rotate your password at any time. Sessions use stateless HttpOnly SameSite cookies
                with CSRF protection.
              </Text>
            </View>

            {user?.has_password ? (
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Current Password</Text>
                <InputLux
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  placeholder="Enter current password"
                  secureTextEntry
                />
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>
                New Password (min. 8 characters)
              </Text>
              <InputLux
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Enter strong new password"
                secureTextEntry
              />
              <View style={styles.strengthTrack}>
                <View
                  style={[
                    styles.strengthBar,
                    { width: `${passStrength}%` },
                  ]}
                />
              </View>
            </View>

            <Pressable
              onPress={handleUpdatePassword}
              disabled={savingPass}
              style={[styles.updatePassBtn, savingPass && { opacity: 0.65 }]}
            >
              {savingPass ? (
                <ActivityIndicator color={colors.pureWhite} size="small" />
              ) : (
                <Text style={styles.updatePassText}>Update Password</Text>
              )}
            </Pressable>
          </View>

          <View style={styles.vaultFooter}>
            <Text style={styles.vaultFootMuted}>Active Session Protection</Text>
            <Text style={styles.vaultFootActive}>
              CSRF + Rate Limit Active
            </Text>
          </View>
        </GlassSurface>
      </View>
    </View>
  );
}

function NoneIfEmpty(val: string): string | undefined {
  const trimmed = val.trim();
  return trimmed ? trimmed : undefined;
}

const styles = StyleSheet.create({
  container: {
    maxWidth: 1024,
    width: '100%',
    alignSelf: 'center',
    gap: 26,
  },
  bannerCard: {
    padding: 30,
  },
  bannerInner: {
    gap: 20,
  },
  bannerInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  monogramTile: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: 'rgba(212, 175, 55, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.40)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogramLetter: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 24,
    fontWeight: '800',
  },
  nameLine: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  userName: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 26,
    fontWeight: '800',
  },
  focusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: colors.goldSoft,
    borderWidth: 1,
    borderColor: colors.goldBorder,
  },
  focusBadgeText: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '700',
  },
  userEmail: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 14,
  },
  oauthLinkedText: {
    color: colors.emerald300,
    fontWeight: '500',
  },
  incomeCaption: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
  },
  incomeValue: {
    color: colors.emerald300,
    fontFamily: fonts.display,
    fontSize: 24,
    fontWeight: '700',
    marginTop: 2,
  },

  twoCols: {
    gap: 22,
  },
  twoColsLg: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  studioCard: {
    padding: 30,
    gap: 22,
  },
  cardHeading: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 20,
    fontWeight: '700',
  },
  cardSub: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  formStack: {
    gap: 18,
  },
  field: {
    gap: 7,
  },
  fieldLabel: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  currencyPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
  },
  currencyPillActive: {
    backgroundColor: colors.gold,
    borderColor: colors.gold,
  },
  currencyPillText: {
    color: colors.slate300,
    fontFamily: fonts.display,
    fontSize: 14,
    fontWeight: '700',
  },
  currencyPillTextActive: {
    color: colors.obsidian,
  },
  focusOptionPill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
  },
  focusOptionPillActive: {
    backgroundColor: colors.pureWhite,
    borderColor: colors.pureWhite,
  },
  focusOptionText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  focusOptionTextActive: {
    color: colors.obsidian,
  },
  savePrefsBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: colors.gold,
    alignItems: 'center',
    marginTop: 2,
  },
  savePrefsText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '700',
  },

  vaultHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  argonBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.emeraldSoft,
    borderWidth: 1,
    borderColor: colors.emeraldBorder,
  },
  argonBadgeText: {
    color: colors.emerald300,
    fontFamily: fonts.sans,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  strengthTrack: {
    width: '100%',
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    overflow: 'hidden',
    marginTop: 4,
  },
  strengthBar: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: colors.emerald,
  },
  updatePassBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    marginTop: 4,
  },
  updatePassText: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
  vaultFooter: {
    marginTop: 22,
    paddingTop: 18,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.10)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vaultFootMuted: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  vaultFootActive: {
    color: colors.emerald300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
});
