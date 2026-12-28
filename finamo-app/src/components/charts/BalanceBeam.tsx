import React from 'react';
import { Platform, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Polygon, Rect, Stop } from 'react-native-svg';
import { colors, fonts } from '../../theme/tokens';

interface BalanceBeamProps {
  tiltDeg: number;
  verdict: string;
  tone?: 'emerald' | 'danger' | 'gold';
  uid?: string;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}

export function BalanceBeam({
  tiltDeg,
  verdict,
  tone = 'gold',
  uid = 'beam',
  style,
  children,
}: BalanceBeamProps) {
  const gradId = `beamGrad-${uid}`;

  const badgeStyle =
    tone === 'emerald'
      ? styles.badgeEmerald
      : tone === 'danger'
      ? styles.badgeDanger
      : styles.badgeGold;

  const badgeTextColor =
    tone === 'emerald'
      ? colors.emerald300
      : tone === 'danger'
      ? colors.rose300
      : colors.gold;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.topRow}>
        <Text style={styles.assetLabel}>Assets</Text>
        <View style={[styles.badge, badgeStyle]}>
          <Text style={[styles.badgeText, { color: badgeTextColor }]}>{verdict}</Text>
        </View>
        <Text style={styles.liabilityLabel}>Liabilities</Text>
      </View>

      <View style={styles.svgWrap}>
        <Svg
          width="100%"
          height={110}
          viewBox="0 0 360 110"
          style={Platform.OS === 'web' ? ({ overflow: 'visible' } as any) : undefined}
        >
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#10B981" />
              <Stop offset="50%" stopColor="#D4AF37" />
              <Stop offset="100%" stopColor="#F43F5E" />
            </LinearGradient>
          </Defs>
          <Polygon
            points="180,62 162,98 198,98"
            fill="#0D1B2A"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.5"
          />
          <Rect x="135" y="96" width="90" height="6" rx="3" fill="rgba(255,255,255,0.16)" />
          <G transform={`rotate(${tiltDeg} 180 58)`}>
            <Rect x="35" y="54" width="290" height="8" rx="4" fill={`url(#${gradId})`} />
            <Circle
              cx="52"
              cy="40"
              r="14"
              fill="rgba(16,185,129,0.22)"
              stroke="#10B981"
              strokeWidth="2"
            />
            <Circle
              cx="308"
              cy="40"
              r="14"
              fill="rgba(244,63,94,0.22)"
              stroke="#F43F5E"
              strokeWidth="2"
            />
          </G>
          <Circle cx="180" cy="58" r="6" fill="#D4AF37" />
        </Svg>
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(7, 11, 20, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
  },
  topRow: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 8,
  },
  assetLabel: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: colors.emerald300,
  },
  liabilityLabel: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: colors.rose300,
  },
  badge: {
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeEmerald: {
    backgroundColor: colors.emeraldSoft,
    borderColor: colors.emeraldBorder,
  },
  badgeDanger: {
    backgroundColor: colors.roseSoft,
    borderColor: colors.roseBorder,
  },
  badgeGold: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: colors.goldBorder,
  },
  badgeText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
  },
  svgWrap: {
    width: '100%',
    maxWidth: 400,
    height: 110,
  },
});
