import React from 'react';
import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg';

export function FinamoLogo({ size = 36, uid = 'nav' }: { size?: number; uid?: string }) {
  const height = Math.round(size * 1.12);
  const leftId = `finamo-l-${uid}`;
  const topId = `finamo-t-${uid}`;
  const rightId = `finamo-r-${uid}`;

  return (
    <Svg width={size} height={height} viewBox="0 0 100 112" fill="none">
      <Defs>
        <LinearGradient id={leftId} x1="10" y1="88" x2="48" y2="42" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#00E5FF" />
          <Stop offset="55%" stopColor="#08B3FF" />
          <Stop offset="100%" stopColor="#1E82F7" />
        </LinearGradient>
        <LinearGradient id={topId} x1="14" y1="30" x2="86" y2="30" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#18C8FF" />
          <Stop offset="50%" stopColor="#2985F7" />
          <Stop offset="100%" stopColor="#335CE2" />
        </LinearGradient>
        <LinearGradient id={rightId} x1="52" y1="98" x2="90" y2="36" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#0FA6FF" />
          <Stop offset="52%" stopColor="#2368E8" />
          <Stop offset="100%" stopColor="#2442AD" />
        </LinearGradient>
      </Defs>
      <Polygon
        fill={`url(#${leftId})`}
        points="47.93,100.80 10.16,79.00 10.16,35.39 47.93,57.20 47.93,64.92 31.87,74.19 23.91,69.59 23.91,61.87 31.87,66.47 41.24,61.06 16.86,46.98 16.86,75.14 47.93,93.08"
      />
      <Polygon
        fill={`url(#${rightId})`}
        points="89.84,35.39 89.84,79.00 52.07,100.80 52.07,57.20 58.76,53.33 74.82,62.60 74.82,71.80 68.13,75.66 68.13,66.47 58.76,61.06 58.76,89.21 83.14,75.14 83.14,39.26"
      />
      <Polygon
        fill={`url(#${topId})`}
        points="12.23,31.80 50.00,10.00 87.77,31.80 50.00,53.61 43.31,49.74 43.31,31.21 51.27,26.61 57.97,30.47 50.00,35.07 50.00,45.88 74.38,31.80 50.00,17.73 18.93,35.67"
      />
    </Svg>
  );
}
