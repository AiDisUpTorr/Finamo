import React from 'react';
import Svg, { Path } from 'react-native-svg';

export interface IconProps {
  size?: number;
  color?: string;
  strokeWidth?: number;
}

function StrokeIcon({
  d,
  size = 20,
  color = '#F8FAFC',
  strokeWidth = 1.8,
}: IconProps & { d: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d={d}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

// Navigation & Actions
export const MenuIcon = (p: IconProps) => (
  <StrokeIcon strokeWidth={2} {...p} d="M4 7h16M4 12h16M4 17h16" />
);

export const CloseIcon = (p: IconProps) => (
  <StrokeIcon strokeWidth={2} {...p} d="M6 18L18 6M6 6l12 12" />
);

export const PlusIcon = (p: IconProps) => (
  <StrokeIcon strokeWidth={2.4} {...p} d="M12 4v16m8-8H4" />
);

export const CheckIcon = (p: IconProps) => (
  <StrokeIcon strokeWidth={2.2} {...p} d="M5 13l4 4L19 7" />
);

export const ChevronDownIcon = (p: IconProps) => (
  <StrokeIcon strokeWidth={2} {...p} d="M19 9l-7 7-7-7" />
);

export const AlertCircleIcon = (p: IconProps) => (
  <StrokeIcon
    strokeWidth={2}
    {...p}
    d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
  />
);

export const TrashIcon = (p: IconProps) => (
  <StrokeIcon
    strokeWidth={2}
    {...p}
    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
  />
);

export const EditPencilIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"
  />
);

export function PlayTriangleIcon({ size = 16, color = '#0D1B2A' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d="M8 5v14l11-7z" fill={color} />
    </Svg>
  );
}

// Auth Input Leading Icons & OAuth Providers (1:1 login.html & register.html)
export const UserIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
  />
);

export const MailEnvelopeIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
  />
);

export const LockIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
  />
);

export function GoogleIcon({ size = 16, color = '#D4AF37' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fill={color}
        d="M21.35 11.1H12v2.9h5.35c-.25 1.4-1.05 2.6-2.25 3.4v2.8h3.65c2.15-1.98 3.4-4.9 3.4-8.35 0-.25-.03-.5-.05-.75z"
      />
      <Path
        fill={color}
        fillOpacity={0.8}
        d="M12 21c2.97 0 5.46-.98 7.28-2.66l-3.65-2.8c-1.01.68-2.3 1.09-3.63 1.09-2.79 0-5.15-1.88-6-4.42H2.25v2.88C4.06 18.68 7.74 21 12 21z"
      />
      <Path
        fill={color}
        fillOpacity={0.6}
        d="M6 12.21a6.5 6.5 0 010-4.12V5.21H2.25a10 10 0 000 8.98L6 12.21z"
      />
      <Path
        fill={color}
        fillOpacity={0.9}
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.74 1 4.06 3.32 2.25 6.91L6 9.79c.85-2.54 3.21-4.41 6-4.41z"
      />
    </Svg>
  );
}

export function GitHubIcon({ size = 16, color = '#E2E8F0' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        fill={color}
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </Svg>
  );
}

// Dashboard KPIs, Landing EBI Pillars & Empty States
export const HexagonCubeIcon = (p: IconProps) => (
  <StrokeIcon {...p} d="M12 3l8.5 4.75v8.5L12 21l-8.5-4.75v-8.5L12 3z" />
);

export const CreditCardIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M3 10h18M7 15h4m4 0h2M5 6h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z"
  />
);

export const TrendingUpIcon = (p: IconProps) => (
  <StrokeIcon {...p} d="M3 17l6-6 4 4 8-8m0 0h-6m6 0v6" />
);

export const ClockCircleIcon = (p: IconProps) => (
  <StrokeIcon {...p} d="M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z" />
);

export const CurrencyCircleIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
  />
);

// Terms & Conditions 5 Clause Icons (1:1 templates/terms.html)
export const ShieldCheckIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
  />
);

export const CoinCircleIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
  />
);

export const PadlockClosedIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
  />
);

export const ScaleBalanceIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3"
  />
);

export const RefreshCycleIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
  />
);

// Privacy Policy 5 Safeguard Icons (1:1 templates/privacy.html)
export const IdBadgeIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"
  />
);

export const PresentationChartIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z"
  />
);

export const ServerStackIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
  />
);

export const GlobeAltIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
  />
);

export const MailSimpleIcon = (p: IconProps) => (
  <StrokeIcon
    {...p}
    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
  />
);
