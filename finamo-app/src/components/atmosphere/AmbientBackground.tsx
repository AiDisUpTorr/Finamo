import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Line, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, fonts } from '../../theme/tokens';

export type AtmosphereVariant = 'default' | 'terms' | 'privacy';

interface BubblePreset {
  leftPct: number;
  size: number;
  durSec: number;
  delaySec: number;
  blur: number;
  op: number;
  driftX: number;
}

const SYMBOLS = ['₹', '$', '€', '£', '¥'];

// Exact 12 presets from static/js/main.js & templates/landing.html
const BUBBLE_PRESETS: BubblePreset[] = [
  { leftPct: 6, size: 58, durSec: 22, delaySec: -2, blur: 0.5, op: 0.45, driftX: 28 },
  { leftPct: 16, size: 84, durSec: 28, delaySec: -12, blur: 2, op: 0.32, driftX: -22 },
  { leftPct: 28, size: 48, durSec: 19, delaySec: -7, blur: 0, op: 0.52, driftX: 18 },
  { leftPct: 41, size: 70, durSec: 25, delaySec: -15, blur: 1.5, op: 0.34, driftX: -30 },
  { leftPct: 54, size: 52, durSec: 21, delaySec: -4, blur: 0.5, op: 0.46, driftX: 24 },
  { leftPct: 66, size: 92, durSec: 31, delaySec: -18, blur: 2.5, op: 0.28, driftX: -20 },
  { leftPct: 77, size: 56, durSec: 20, delaySec: -9, blur: 0, op: 0.5, driftX: 26 },
  { leftPct: 88, size: 76, durSec: 27, delaySec: -1, blur: 1.5, op: 0.36, driftX: -26 },
  { leftPct: 12, size: 44, durSec: 23, delaySec: -16, blur: 0.8, op: 0.4, driftX: 20 },
  { leftPct: 48, size: 64, durSec: 26, delaySec: -20, blur: 1.8, op: 0.3, driftX: -16 },
  { leftPct: 72, size: 46, durSec: 18, delaySec: -11, blur: 0, op: 0.48, driftX: 22 },
  { leftPct: 93, size: 60, durSec: 24, delaySec: -6, blur: 1, op: 0.38, driftX: -18 },
];

function FloatingCurrencyBubble({
  preset,
  symbol,
  stageHeight,
  stageWidth,
  useMono,
}: {
  preset: BubblePreset;
  symbol: string;
  stageHeight: number;
  stageWidth: number;
  useMono: boolean;
}) {
  const initialPhase = Math.min(0.95, Math.abs(preset.delaySec) / preset.durSec);
  const progress = useRef(new Animated.Value(initialPhase)).current;

  useEffect(() => {
    let mounted = true;
    const totalMs = preset.durSec * 1000;
    const firstLegMs = Math.max(400, Math.round((1 - initialPhase) * totalMs));

    const runLoop = () => {
      if (!mounted) return;
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: totalMs,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== 'web',
      }).start(({ finished }) => {
        if (finished && mounted) {
          runLoop();
        }
      });
    };

    Animated.timing(progress, {
      toValue: 1,
      duration: firstLegMs,
      easing: Easing.linear,
      useNativeDriver: Platform.OS !== 'web',
    }).start(({ finished }) => {
      if (finished && mounted) {
        runLoop();
      }
    });

    return () => {
      mounted = false;
      progress.stopAnimation();
    };
  }, [initialPhase, preset.durSec, progress]);

  const startY = Math.max(760, stageHeight) + 90;
  const endY = -150;
  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [startY, endY],
  });
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, preset.driftX],
  });
  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.06],
  });
  const opacity = progress.interpolate({
    inputRange: [0, 0.12, 0.85, 1],
    outputRange: [0, preset.op, preset.op, 0],
  });

  const leftPx = Math.round((preset.leftPct / 100) * Math.max(360, stageWidth));
  const webFilter =
    Platform.OS === 'web' && preset.blur > 0
      ? ({ filter: `blur(${preset.blur}px)` } as any)
      : undefined;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.bubble,
        {
          left: leftPx,
          width: preset.size,
          height: preset.size,
          opacity,
          transform: [{ translateY }, { translateX }, { scale }],
        },
        webFilter,
      ]}
    >
      <Text
        selectable={false}
        style={[
          styles.bubbleSymbol,
          {
            fontSize: Math.round(preset.size * 0.42),
            fontFamily: useMono ? fonts.mono : fonts.display,
          },
        ]}
      >
        {symbol}
      </Text>
    </Animated.View>
  );
}

export function AmbientBackground({ variant = 'default' }: { variant?: AtmosphereVariant }) {
  const { width, height } = useWindowDimensions();
  const w = Math.max(width || 1280, 360);
  const h = Math.max(height || 900, 640);

  const isTerms = variant === 'terms';
  const isPrivacy = variant === 'privacy';
  const isLegal = isTerms || isPrivacy;

  const baseBg = isLegal ? colors.legalNavyDeep : colors.obsidian;
  const gridStep = isLegal ? 56 : 64;
  const vStroke = isLegal ? 'rgba(96, 165, 250, 0.048)' : 'rgba(255, 255, 255, 0.036)';
  const hStroke = isTerms
    ? 'rgba(45, 212, 191, 0.038)'
    : isPrivacy
    ? 'rgba(248, 113, 113, 0.038)'
    : 'rgba(255, 255, 255, 0.036)';

  const orb1Color = isTerms ? '#0D9488' : isPrivacy ? '#DC2626' : '#4F8BFF';
  const orb1Opacity = isTerms ? '0.22' : isPrivacy ? '0.20' : '0.16';

  const orb2Color = isLegal ? '#1E40AF' : '#D4AF37';
  const orb2Opacity = isLegal ? '0.34' : '0.13';

  const orb3Color = isTerms ? '#14B8A6' : isPrivacy ? '#B91C1C' : '#10B981';
  const orb3Opacity = isLegal ? '0.14' : '0.09';

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: baseBg }]}>
      {/* Layer 1 & 2: Architectural Grid + Radial Ambient Glows */}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Pattern
            id={`grid-${variant}`}
            width={gridStep}
            height={gridStep}
            patternUnits="userSpaceOnUse"
          >
            <Line x1={gridStep} y1="0" x2={gridStep} y2={gridStep} stroke={vStroke} strokeWidth="1" />
            <Line x1="0" y1={gridStep} x2={gridStep} y2={gridStep} stroke={hStroke} strokeWidth="1" />
          </Pattern>

          <RadialGradient id={`orb1-${variant}`} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={orb1Color} stopOpacity={orb1Opacity} />
            <Stop offset="100%" stopColor={orb1Color} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`orb2-${variant}`} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={orb2Color} stopOpacity={orb2Opacity} />
            <Stop offset="100%" stopColor={orb2Color} stopOpacity="0" />
          </RadialGradient>
          <RadialGradient id={`orb3-${variant}`} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor={orb3Color} stopOpacity={orb3Opacity} />
            <Stop offset="100%" stopColor={orb3Color} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#grid-${variant})`} />

        <Circle cx={w * 0.16} cy={h * 0.18} r={Math.max(w, h) * 0.42} fill={`url(#orb1-${variant})`} />
        <Circle cx={w * 0.84} cy={h * 0.18} r={Math.max(w, h) * 0.42} fill={`url(#orb2-${variant})`} />
        <Circle cx={w * 0.50} cy={h * 0.78} r={Math.max(w, h) * 0.46} fill={`url(#orb3-${variant})`} />
      </Svg>

      {/* Layer 3: 12 Floating Glass Currency Bubbles (ZERO numbers anywhere) */}
      <View pointerEvents="none" style={styles.bubbleField}>
        {BUBBLE_PRESETS.map((preset, idx) => (
          <FloatingCurrencyBubble
            key={idx}
            preset={preset}
            symbol={SYMBOLS[idx % SYMBOLS.length]}
            stageHeight={h}
            stageWidth={w}
            useMono={isLegal}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubbleField: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  bubble: {
    position: 'absolute',
    top: 0,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.055)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  bubbleSymbol: {
    color: 'rgba(255, 255, 255, 0.54)',
    fontWeight: '600',
  },
});
