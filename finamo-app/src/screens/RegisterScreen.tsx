import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { API_BASE_URL } from '../api/client';
import type { EbiBucket } from '../api/types';
import {
  GitHubIcon,
  GoogleIcon,
  LockIcon,
  MailEnvelopeIcon,
  UserIcon,
} from '../components/brand/Icons';
import { GlassSurface } from '../components/ui/GlassSurface';
import { FlashBanner, InputLux, KickerPill } from '../components/ui/LuxControls';
import { useAuth } from '../context/AuthContext';
import { buildHref, useRouter } from '../navigation/router';
import { colors, fonts } from '../theme/tokens';

const VALID_BUCKETS: EbiBucket[] = ['Expense', 'Budget', 'Invest'];

export function RegisterScreen() {
  const { signUp, meta } = useAuth();
  const { location, navigate } = useRouter();

  const initialFocus: EbiBucket = VALID_BUCKETS.includes(location.query.focus as EbiBucket)
    ? (location.query.focus as EbiBucket)
    : 'Expense';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [ebiFocus, setEbiFocus] = useState<EbiBucket>(initialFocus);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (VALID_BUCKETS.includes(location.query.focus as EbiBucket)) {
      setEbiFocus(location.query.focus as EbiBucket);
    }
  }, [location.query.focus]);

  const handleSubmit = async () => {
    setError(null);
    if (name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!email.trim().includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setLoading(true);
    try {
      await signUp(name.trim(), email.trim(), password, ebiFocus);
      navigate('/dashboard?welcome=1', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Unable to create account.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = (provider: 'google' | 'github') => {
    if (!meta.oauth_enabled?.[provider]) {
      const label = provider === 'google' ? 'Google' : 'Github';
      const upper = provider.toUpperCase();
      const msg = `${label} OAuth 2.0 is ready — add ${upper}_CLIENT_ID and ${upper}_CLIENT_SECRET in .env to enable it.`;
      navigate(buildHref('/login', { error: msg }));
      return;
    }
    void Linking.openURL(`${API_BASE_URL}/auth/oauth/${provider}`);
  };

  const webGoldGradient =
    Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(90deg, #D4AF37 0%, #FCD34D 50%, #D4AF37 100%)',
          boxShadow: '0 12px 32px rgba(212, 175, 55, 0.25)',
        } as any)
      : undefined;

  return (
    <View style={styles.section}>
      <View style={styles.cardWrap}>
        {/* Ambient Glow Orbs (1:1 templates/register.html) */}
        <View pointerEvents="none" style={[styles.orb, styles.orbTopRight]} />
        <View pointerEvents="none" style={[styles.orb, styles.orbBottomLeft]} />

        {/* Header */}
        <View style={styles.header}>
          <KickerPill
            label="Expense · Budget · Invest"
            color={colors.gold}
            style={{ alignSelf: 'center' }}
          />
          <Text style={styles.title}>Create your account</Text>
          <Text style={styles.subtitle}>
            Let money work for you — start mastering EBI today.
          </Text>
        </View>

        {/* Glass Registration Card */}
        <GlassSurface borderRadius={32} topGoldLine style={styles.card}>
          {error ? (
            <View style={{ marginBottom: 4 }}>
              <FlashBanner tone="rose" message={error} />
            </View>
          ) : null}

          <View style={styles.formStack}>
            <View style={styles.field}>
              <Text style={styles.label}>Full name</Text>
              <InputLux
                value={name}
                onChangeText={setName}
                placeholder="Nitish Kumar"
                leftIcon={<UserIcon size={16} color={colors.slate500} />}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email address</Text>
              <InputLux
                value={email}
                onChangeText={setEmail}
                placeholder="nitish@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                leftIcon={<MailEnvelopeIcon size={16} color={colors.slate500} />}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <InputLux
                value={password}
                onChangeText={setPassword}
                placeholder="Min. 8 characters"
                secureTextEntry
                onSubmitEditing={handleSubmit}
                leftIcon={<LockIcon size={16} color={colors.slate500} />}
              />
            </View>

            {/* Interactive EBI Focus Pill Selector */}
            <View style={styles.field}>
              <Text style={styles.label}>Choose your first EBI focus</Text>
              <View style={styles.focusGrid}>
                {VALID_BUCKETS.map((b) => {
                  const active = ebiFocus === b;
                  const activeColor =
                    b === 'Expense'
                      ? colors.electric
                      : b === 'Budget'
                      ? colors.gold
                      : colors.emerald;
                  return (
                    <Pressable
                      key={b}
                      onPress={() => setEbiFocus(b)}
                      style={[
                        styles.focusPill,
                        active && { backgroundColor: activeColor, borderColor: activeColor },
                      ]}
                    >
                      <Text
                        style={[
                          styles.focusPillText,
                          active && { color: colors.obsidian },
                        ]}
                      >
                        {b}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              style={[styles.submitBtn, webGoldGradient, loading && { opacity: 0.65 }]}
            >
              {loading ? (
                <ActivityIndicator color={colors.obsidian} size="small" />
              ) : (
                <Text style={styles.submitBtnText}>Create free workspace</Text>
              )}
            </Pressable>
          </View>

          {/* OAuth 2.0 Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR SIGN UP WITH</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.oauthGrid}>
            <Pressable
              onPress={() => handleOAuth('google')}
              style={styles.oauthBtn}
            >
              <GoogleIcon size={16} color={colors.gold} />
              <Text style={styles.oauthBtnText}>Google</Text>
            </Pressable>
            <Pressable
              onPress={() => handleOAuth('github')}
              style={styles.oauthBtn}
            >
              <GitHubIcon size={16} color={colors.slate200} />
              <Text style={styles.oauthBtnText}>GitHub</Text>
            </Pressable>
          </View>
        </GlassSurface>

        <View style={styles.bottomRow}>
          <Text style={styles.bottomCopy}>Already have an account?</Text>
          <Pressable onPress={() => navigate('/login')}>
            <Text style={styles.bottomLink}>Sign in</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    minHeight: 560,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 448,
    position: 'relative',
  },
  orb: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 999,
  },
  orbTopRight: {
    top: -56,
    right: -56,
    backgroundColor: 'rgba(212, 175, 55, 0.13)',
  },
  orbBottomLeft: {
    bottom: -56,
    left: -56,
    backgroundColor: 'rgba(16, 185, 129, 0.11)',
  },
  header: {
    alignItems: 'center',
    marginBottom: 26,
    gap: 11,
  },
  title: {
    color: colors.pureWhite,
    fontFamily: fonts.display,
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subtitle: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  card: {
    padding: 30,
    gap: 16,
  },
  formStack: {
    gap: 15,
  },
  field: {
    gap: 6,
  },
  label: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  focusGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  focusPill: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
  },
  focusPillText: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  submitBtn: {
    backgroundColor: colors.gold,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: 6,
  },
  submitBtnText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 6,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
  },
  dividerText: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.4,
  },
  oauthGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  oauthBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  oauthBtnText: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 22,
  },
  bottomCopy: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 14,
  },
  bottomLink: {
    color: colors.gold,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
  },
});
