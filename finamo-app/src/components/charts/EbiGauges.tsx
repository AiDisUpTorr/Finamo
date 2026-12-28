import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { colors, fonts } from '../../theme/tokens';
import { formatMoney } from '../../theme/format';

interface EbiGaugesProps {
  currency: string;
  totalOutflow: number;
  expenseTotal: number;
  budgetTotal: number;
  investTotal: number;
  expensePct: number;
  budgetPct: number;
  investPct: number;
  healthScore: number;
  exceededCount: number;
  twoColumnGauges: boolean;
}

export function EbiGauges({
  currency,
  totalOutflow,
  expenseTotal,
  budgetTotal,
  investTotal,
  expensePct,
  budgetPct,
  investPct,
  healthScore,
  exceededCount,
  twoColumnGauges,
}: EbiGaugesProps) {
  // Exact 1:1 math from templates/dashboard.html lines 167–170
  const expDash = Math.round(Math.max(0, Math.min(100, expensePct)) * 2.26 * 10) / 10;
  const budDash = Math.round(Math.max(0, Math.min(100, budgetPct)) * 2.26 * 10) / 10;
  const invDash = Math.round(Math.max(0, Math.min(100, investPct)) * 2.26 * 10) / 10;
  const arcOffset =
    Math.round((226 - Math.max(0, Math.min(100, healthScore)) * 2.26) * 10) / 10;

  const arcStroke =
    healthScore >= 70 ? '#10B981' : healthScore >= 45 ? '#D4AF37' : '#EF4444';
  const arcTextColor =
    healthScore >= 70
      ? colors.emerald300
      : healthScore >= 45
      ? colors.gold
      : colors.rose400;

  return (
    <View style={styles.container}>
      {/* Dual SVG Gauges Row */}
      <View style={[styles.gaugesGrid, twoColumnGauges && styles.gaugesGridRow]}>
        {/* Multi-segment Donut Ring */}
        <View style={[styles.donutBox, twoColumnGauges && { flex: 1 }]}>
          <Svg width={80} height={80} viewBox="0 0 100 100">
            <G transform="rotate(-90 50 50)">
              <Circle
                cx="50"
                cy="50"
                r="36"
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="10"
              />
              {totalOutflow > 0 && expDash > 0 && (
                <Circle
                  cx="50"
                  cy="50"
                  r="36"
                  fill="none"
                  stroke="#4F8BFF"
                  strokeWidth="10"
                  strokeDasharray={`${expDash} 226`}
                  strokeDashoffset={0}
                />
              )}
              {totalOutflow > 0 && budDash > 0 && (
                <Circle
                  cx="50"
                  cy="50"
                  r="36"
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="10"
                  strokeDasharray={`${budDash} 226`}
                  strokeDashoffset={-expDash}
                />
              )}
              {totalOutflow > 0 && invDash > 0 && (
                <Circle
                  cx="50"
                  cy="50"
                  r="36"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="10"
                  strokeDasharray={`${invDash} 226`}
                  strokeDashoffset={-Math.round((expDash + budDash) * 10) / 10}
                />
              )}
            </G>
          </Svg>

          <View style={styles.donutCopy}>
            <Text style={styles.gaugeTitle}>Live Outflow Mix</Text>
            <Text style={styles.donutTotalLine}>
              Total:{' '}
              <Text style={styles.donutTotalVal}>
                {formatMoney(totalOutflow, currency, 0)}
              </Text>
            </Text>
            <Text style={styles.gaugeCaption}>
              Blue: Expense · Gold: Bills · Emerald: Invest
            </Text>
          </View>
        </View>

        {/* Health Momentum Arc Gauge */}
        <View style={[styles.arcBox, twoColumnGauges && { flex: 1 }]}>
          <View style={styles.arcHeader}>
            <Text style={styles.gaugeTitle}>Health Arc</Text>
            <Text style={[styles.arcScore, { color: arcTextColor }]}>
              {healthScore} / 100
            </Text>
          </View>
          <Svg width="100%" height={64} viewBox="0 0 180 96">
            <Path
              d="M 18 82 A 72 72 0 0 1 162 82"
              fill="none"
              stroke="rgba(255,255,255,0.10)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <Path
              d="M 18 82 A 72 72 0 0 1 162 82"
              fill="none"
              stroke={arcStroke}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="226"
              strokeDashoffset={arcOffset}
            />
          </Svg>
          <Text style={styles.gaugeCaption}>
            {exceededCount > 0
              ? `${exceededCount} budget cap(s) exceeded this month.`
              : 'Disciplined EBI habits keep bill risk low.'}
          </Text>
        </View>
      </View>

      {/* Three Animated EBI Lane Bars */}
      <View style={styles.lanesStack}>
        <EbiLaneBar
          label="Expense (Daily & Lifestyle)"
          dotColor={colors.electric}
          labelColor={colors.blue300}
          barColor={colors.electric}
          webGradient="linear-gradient(90deg, #3B82F6 0%, #4F8BFF 100%)"
          amountText={formatMoney(expenseTotal, currency, 2)}
          pct={expensePct}
        />
        <EbiLaneBar
          label="Budget (Reserved Bills & EMIs)"
          dotColor={colors.gold}
          labelColor={colors.amber200}
          barColor={colors.gold}
          webGradient="linear-gradient(90deg, #F59E0B 0%, #D4AF37 100%)"
          amountText={formatMoney(budgetTotal, currency, 2)}
          pct={budgetPct}
        />
        <EbiLaneBar
          label="Invest (Compounding Surplus)"
          dotColor={colors.emerald}
          labelColor={colors.emerald300}
          barColor={colors.emerald}
          webGradient="linear-gradient(90deg, #10B981 0%, #34D399 100%)"
          amountText={formatMoney(investTotal, currency, 2)}
          pct={investPct}
        />
      </View>
    </View>
  );
}

function EbiLaneBar({
  label,
  dotColor,
  labelColor,
  barColor,
  webGradient,
  amountText,
  pct,
}: {
  label: string;
  dotColor: string;
  labelColor: string;
  barColor: string;
  webGradient: string;
  amountText: string;
  pct: number;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const webFill =
    Platform.OS === 'web' ? ({ backgroundImage: webGradient } as any) : undefined;

  return (
    <View style={styles.laneWrap}>
      <View style={styles.laneHeader}>
        <View style={styles.laneTitleRow}>
          <View style={[styles.laneDot, { backgroundColor: dotColor }]} />
          <Text style={[styles.laneTitle, { color: labelColor }]}>{label}</Text>
        </View>
        <Text style={styles.laneAmount}>
          {amountText}{' '}
          <Text style={styles.lanePct}>({pct}%)</Text>
        </Text>
      </View>
      <View style={styles.laneTrack}>
        <View
          style={[
            styles.laneFill,
            { width: `${clamped}%`, backgroundColor: barColor },
            webFill,
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 22,
  },
  gaugesGrid: {
    gap: 14,
  },
  gaugesGridRow: {
    flexDirection: 'row',
  },
  donutBox: {
    backgroundColor: 'rgba(7, 11, 20, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  donutCopy: {
    flex: 1,
    gap: 4,
  },
  gaugeTitle: {
    color: colors.pureWhite,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  donutTotalLine: {
    color: colors.slate300,
    fontFamily: fonts.sans,
    fontSize: 12,
  },
  donutTotalVal: {
    color: colors.pureWhite,
    fontWeight: '600',
  },
  gaugeCaption: {
    color: colors.slate400,
    fontFamily: fonts.sans,
    fontSize: 11,
    lineHeight: 15,
  },
  arcBox: {
    backgroundColor: 'rgba(7, 11, 20, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    borderRadius: 16,
    padding: 16,
    justifyContent: 'space-between',
  },
  arcHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  arcScore: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '700',
  },
  lanesStack: {
    gap: 15,
  },
  laneWrap: {
    gap: 6,
  },
  laneHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  laneTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  laneDot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  laneTitle: {
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  laneAmount: {
    color: colors.slate200,
    fontFamily: fonts.sans,
    fontSize: 12,
    fontWeight: '600',
  },
  lanePct: {
    color: colors.slate400,
    fontWeight: '400',
  },
  laneTrack: {
    width: '100%',
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    overflow: 'hidden',
  },
  laneFill: {
    height: '100%',
    borderRadius: 999,
  },
});
