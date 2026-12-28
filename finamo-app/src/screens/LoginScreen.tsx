import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { API_BASE_URL } from '../api/client';
import {
  GitHubIcon,
  GoogleIcon,
  LockIcon,
  MailEnvelopeIcon,
} from '../components/brand/Icons';
import { GlassSurface } from '../components/ui/GlassSurface';
import { FlashBanner, InputLux, KickerPill } from '../components/ui/LuxControls';
import { useAuth } from '../context/AuthContext';
import { safeNextUrl, useRouter } from '../navigation/router';
import { colors, fonts } from '../theme/tokens';

export function LoginScreen() {
  const { signIn, meta } = useAuth();
  const { location, navigate } = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(location.query.error || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setError(location.query.error || null);
  }, [location.query.error]);

  const notice =
    location.query.logged_out === '1' ? 'You have signed out safely.' : null;
  const nextUrl = safeNextUrl(location.query.next, '/dashboard');

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim().includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      navigate(nextUrl, { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = (provider: 'google' | 'github') => {
    if (!meta.oauth_enabled?.[provider]) {
      const label = provider === 'google' ? 'Google' : 'Github';
      const upper = provider.toUpperCase();
      setError(
        `${label} OAuth 2.0 is ready — add ${upper}_CLIENT_ID and ${upper}_CLIENT_SECRET in .env to enable it.`
      );
      return;
    }
    void Linking.openURL(`${API_BASE_URL}/auth/oauth/${provider}`);
  };

  return (
    <View style={styles.section}>
      <View style={styles.cardWrap}>
        {/* Ambient Glow Orbs (1:1 templates/login.html) */}
        <View pointerEvents="none" style={[styles.orb, styles.orbTopLeft]} />
        <View pointerEvents="none" style={[styles.orb, styles.orbBottomRight]} />

        {/* Header */}
        <View style={styles.header}>
          <KickerPill
            label="Expense · Budget · Invest"
            color={colors.gold}
            style={{ alignSelf: 'center' }}
          />
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>
            Sign in to command your Assets, Liabilities, and EBI trajectory.
          </Text>
        </View>

        {/* Glass Auth Card */}
        <GlassSurface borderRadius={32} topGoldLine style={styles.card}>
          {error ? (
            <View style={{ marginBottom: 4 }}>
              <FlashBanner tone="rose" message={error} />
            </View>
          ) : null}

          {notice && !error ? (
            <View style={{ marginBottom: 4 }}>
              <FlashBanner tone="emerald" message={notice} />
            </View>
          ) : null}

          <View style={styles.formStack}>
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
                placeholder="Enter your password"
                secureTextEntry
                onSubmitEditing={handleSubmit}
                leftIcon={<LockIcon size={16} color={colors.slate500} />}
              />
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={loading}
              style={[styles.submitBtn, loading && { opacity: 0.65 }]}
            >
              {loading ? (
                <ActivityIndicator color={colors.obsidian} size="small" />
              ) : (
                <Text style={styles.submitBtnText}>Sign in to Command</Text>
              )}
            </Pressable>
          </View>

          {/* OAuth 2.0 Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR OAUTH 2.0</Text>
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
          <Text style={styles.bottomCopy}>Don&apos;t have an account?</Text>
          <Pressable onPress={() => navigate('/register')}>
            <Text style={styles.bottomLink}>Create one free</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    minHeight: 540,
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
    width: 208,
    height: 208,
    borderRadius: 999,
  },
  orbTopLeft: {
    top: -56,
    left: -56,
    backgroundColor: 'rgba(79, 139, 255, 0.13)',
  },
  orbBottomRight: {
    bottom: -56,
    right: -56,
    backgroundColor: 'rgba(212, 175, 55, 0.13)',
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
    gap: 16,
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
  submitBtn: {
    backgroundColor: colors.pureWhite,
    paddingVertical: 14,
    borderRadius: 999,
    alignItems: 'center',
    marginTop: 6,
  },
  submitBtnText: {
    color: colors.obsidian,
    fontFamily: fonts.sans,
    fontSize: 14,
    fontWeight: '600',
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
