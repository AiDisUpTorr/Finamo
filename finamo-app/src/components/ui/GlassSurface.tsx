import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../../theme/tokens';

interface GlassSurfaceProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
  topGoldLine?: boolean;
  topRightOrbColor?: string;
  topLeftOrbColor?: string;
  bottomLeftOrbColor?: string;
  bottomRightOrbColor?: string;
}

export function GlassSurface({
  children,
  style,
  borderRadius = 24,
  topGoldLine = false,
  topRightOrbColor,
  topLeftOrbColor,
  bottomLeftOrbColor,
  bottomRightOrbColor,
}: GlassSurfaceProps) {
  const webGlass =
    Platform.OS === 'web'
      ? ({
          backgroundImage:
            'linear-gradient(145deg, rgba(16, 26, 46, 0.72), rgba(8, 13, 24, 0.62))',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.46), inset 0 1px 0 rgba(255, 255, 255, 0.09)',
        } as any)
      : undefined;

  return (
    <View style={[styles.surface, { borderRadius }, webGlass, style]}>
      {topGoldLine && <View pointerEvents="none" style={styles.topGoldHairline} />}

      {topRightOrbColor ? (
        <View
          pointerEvents="none"
          style={[styles.orb, styles.orbTopRight, { backgroundColor: topRightOrbColor }]}
        />
      ) : null}
      {topLeftOrbColor ? (
        <View
          pointerEvents="none"
          style={[styles.orb, styles.orbTopLeft, { backgroundColor: topLeftOrbColor }]}
        />
      ) : null}
      {bottomLeftOrbColor ? (
        <View
          pointerEvents="none"
          style={[styles.orb, styles.orbBottomLeft, { backgroundColor: bottomLeftOrbColor }]}
        />
      ) : null}
      {bottomRightOrbColor ? (
        <View
          pointerEvents="none"
          style={[styles.orb, styles.orbBottomRight, { backgroundColor: bottomRightOrbColor }]}
        />
      ) : null}

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    backgroundColor: colors.glassSurface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    position: 'relative',
  },
  topGoldHairline: {
    position: 'absolute',
    top: 0,
    left: 44,
    right: 44,
    height: 1,
    backgroundColor: 'rgba(212, 175, 55, 0.58)',
    zIndex: 2,
  },
  orb: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 999,
  },
  orbTopRight: {
    top: -64,
    right: -64,
  },
  orbTopLeft: {
    top: -64,
    left: -64,
  },
  orbBottomLeft: {
    bottom: -64,
    left: -64,
  },
  orbBottomRight: {
    bottom: -64,
    right: -64,
  },
});
