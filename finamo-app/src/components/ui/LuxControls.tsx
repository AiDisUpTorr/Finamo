import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { shiftMonthKey } from '../../theme/format';
import { colors, fonts } from '../../theme/tokens';
import { AlertCircleIcon, CheckIcon, ChevronDownIcon, TrashIcon } from '../brand/Icons';

// ------------------------------------------------------------------ //
// 1. Kicker Pill (.glass-pill-lux)                                   //
// ------------------------------------------------------------------ //

export function KickerPill({
  label,
  color = colors.gold,
  dot = true,
  pulse = false,
  style,
}: {
  label: string;
  color?: string;
  dot?: boolean;
  pulse?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!pulse) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 0.35,
          duration: 850,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 850,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, pulseAnim]);

  return (
    <View style={[styles.kickerPill, style]}>
      {dot && (
        <Animated.View
          style={[
            styles.kickerDot,
            { backgroundColor: color, opacity: pulse ? pulseAnim : 1 },
          ]}
        />
      )}
      <Text style={[styles.kickerText, { color }]}>{label}</Text>
    </View>
  );
}

// ------------------------------------------------------------------ //
// 2. InputLux (.input-lux with left SVG icon or currency prefix)     //
// ------------------------------------------------------------------ //

interface InputLuxProps extends Omit<TextInputProps, 'style'> {
  leftIcon?: React.ReactNode;
  currencyPrefix?: string;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<any>;
  webType?: 'text' | 'email' | 'password' | 'number' | 'date';
}

export function InputLux({
  leftIcon,
  currencyPrefix,
  containerStyle,
  inputStyle,
  webType,
  value,
  onChangeText,
  placeholder,
  multiline,
  numberOfLines,
  secureTextEntry,
  ...rest
}: InputLuxProps) {
  const [focused, setFocused] = useState(false);

  if (Platform.OS === 'web' && webType === 'date') {
    return (
      <View style={[styles.inputWrap, containerStyle]}>
        {React.createElement('input', {
          type: 'date',
          value: value ?? '',
          onChange: (e: any) => onChangeText?.(e.target.value),
          className: 'finamo-input-web',
          style: {
            width: '100%',
            padding: '11px 14px',
            borderRadius: 16,
            fontSize: 14,
          },
        })}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.inputBox,
        focused && styles.inputBoxFocused,
        multiline && { alignItems: 'flex-start' },
        containerStyle,
      ]}
    >
      {leftIcon ? <View style={styles.leftAdornment}>{leftIcon}</View> : null}
      {currencyPrefix ? <Text style={styles.currencyPrefix}>{currencyPrefix}</Text> : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.slate500}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        numberOfLines={numberOfLines}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          styles.textInput,
          multiline && { minHeight: (numberOfLines || 3) * 24, textAlignVertical: 'top' },
          Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null,
          inputStyle,
        ]}
        {...rest}
      />
    </View>
  );
}

// ------------------------------------------------------------------ //
// 3. SelectLux (<select class="input-lux"> on Web, Sheet on Native)  //
// ------------------------------------------------------------------ //

export interface SelectOption {
  label: string;
  value: string;
}

export function SelectLux({
  value,
  options,
  onChange,
  label,
  compact = false,
  style,
}: {
  value: string;
  options: SelectOption[];
  onChange: (nextVal: string) => void;
  label?: string;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [sheetOpen, setSheetOpen] = useState(false);

  if (Platform.OS === 'web') {
    return (
      <View style={[{ width: '100%' }, style]}>
        {React.createElement(
          'select',
          {
            'aria-label': label || 'Select option',
            value,
            onChange: (e: any) => onChange(e.target.value),
            className: 'finamo-select-web',
            style: {
              width: '100%',
              padding: compact ? '9px 12px' : '12px 14px',
              borderRadius: 16,
              fontSize: compact ? 12 : 14,
              cursor: 'pointer',
            },
          },
          options.map((opt) =>
            React.createElement('option', { key: opt.value, value: opt.value }, opt.label)
          )
        )}
      </View>
    );
  }

  const currentLabel = options.find((o) => o.value === value)?.label || value || 'Select';

  return (
    <>
      <Pressable
        onPress={() => setSheetOpen(true)}
        style={[styles.nativeSelectBtn, compact && { paddingVertical: 9, paddingHorizontal: 12 }, style]}
      >
        <Text
          numberOfLines={1}
          style={[styles.nativeSelectText, compact && { fontSize: 12 }]}
        >
          {currentLabel}
        </Text>
        <ChevronDownIcon size={15} color={colors.slate400} />
      </Pressable>

      <Modal
        visible={sheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSheetOpen(false)}
      >
        <Pressable style={styles.sheetBackdrop} onPress={() => setSheetOpen(false)}>
          <View style={styles.sheetPanel}>
            {label ? <Text style={styles.sheetTitle}>{label}</Text> : null}
            <ScrollView style={{ maxHeight: 340 }}>
              {options.map((opt) => {
                const active = opt.value === value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => {
                      onChange(opt.value);
                      setSheetOpen(false);
                    }}
                    style={[styles.sheetRow, active && styles.sheetRowActive]}
                  >
                    <Text style={[styles.sheetRowText, active && styles.sheetRowTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

// ------------------------------------------------------------------ //
// 4. MonthPickerPill (1:1 dashboard.html Apply / budgets.html Switch)//
// ------------------------------------------------------------------ //

export function MonthPickerPill({
  month,
  buttonLabel = 'Apply',
  buttonVariant = 'subtle',
  onApply,
}: {
  month: string;
  buttonLabel?: string;
  buttonVariant?: 'subtle' | 'white';
  onApply: (selectedMonth: string) => void;
}) {
  const [draft, setDraft] = useState(month);

  useEffect(() => {
    setDraft(month);
  }, [month]);

  return (
    <View style={styles.monthPill}>
      {Platform.OS === 'web' ? (
        React.createElement('input', {
          type: 'month',
          'aria-label': 'Select month',
          value: draft,
          onChange: (e: any) => setDraft(e.target.value),
          className: 'finamo-month-web',
          style: {
            paddingLeft: 10,
            paddingRight: 4,
            paddingTop: 4,
            paddingBottom: 4,
          },
        })
      ) : (
        <View style={styles.nativeMonthRow}>
          <Pressable
            onPress={() => setDraft((m) => shiftMonthKey(m, -1))}
            style={styles.monthStepBtn}
          >
            <Text style={styles.monthStepTxt}>◀</Text>
          </Pressable>
          <Text style={styles.nativeMonthLabel}>{draft}</Text>
          <Pressable
            onPress={() => setDraft((m) => shiftMonthKey(m, 1))}
            style={styles.monthStepBtn}
          >
            <Text style={styles.monthStepTxt}>▶</Text>
          </Pressable>
        </View>
      )}

      <Pressable
        onPress={() => {
          if (draft) onApply(draft);
        }}
        style={[
          styles.monthApplyBtn,
          buttonVariant === 'white' && styles.monthApplyBtnWhite,
        ]}
      >
        <Text
          style={[
            styles.monthApplyText,
            buttonVariant === 'white' && styles.monthApplyTextDark,
          ]}
        >
          {buttonLabel}
        </Text>
      </Pressable>
    </View>
  );
}

// ------------------------------------------------------------------ //
// 5. RangeSliderLux (1:1 budgets.html 10%..100% step 5% slider)      //
// ------------------------------------------------------------------ //

export function RangeSliderLux({
  value,
  min = 10,
  max = 100,
  step = 5,
  onChange,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (nextVal: number) => void;
}) {
  const [trackW, setTrackW] = useState(260);

  if (Platform.OS === 'web') {
    return React.createElement('input', {
      type: 'range',
      min,
      max,
      step,
      value,
      'aria-label': 'Early Alert Threshold',
      onChange: (e: any) => onChange(parseInt(e.target.value, 10) || 80),
      className: 'finamo-range-web',
    });
  }

  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const snapFromX = (x: number) => {
    const ratio = Math.max(0, Math.min(1, x / Math.max(1, trackW)));
    const raw = min + ratio * (max - min);
    const snapped = Math.round(raw / step) * step;
    onChange(Math.max(min, Math.min(max, snapped)));
  };

  return (
    <View
      onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => snapFromX(e.nativeEvent.locationX)}
      onResponderMove={(e) => snapFromX(e.nativeEvent.locationX)}
      style={styles.sliderOuter}
    >
      <View style={styles.sliderTrack}>
        <View style={[styles.sliderFill, { width: `${pct * 100}%` }]} />
      </View>
      <View style={[styles.sliderThumb, { left: Math.max(0, pct * trackW - 9) }]} />
    </View>
  );
}

// ------------------------------------------------------------------ //
// 6. FlashBanner (emerald checkmark / gold trash / rose error)       //
// ------------------------------------------------------------------ //

export function FlashBanner({
  tone,
  message,
  icon = 'auto',
  onDismiss,
}: {
  tone: 'emerald' | 'gold' | 'rose';
  message: string;
  icon?: 'auto' | 'trash' | 'none';
  onDismiss?: () => void;
}) {
  const boxStyle =
    tone === 'emerald'
      ? styles.flashEmerald
      : tone === 'gold'
      ? styles.flashGold
      : styles.flashRose;
  const textColor =
    tone === 'emerald'
      ? colors.emerald200
      : tone === 'gold'
      ? colors.amber200
      : colors.rose200;

  return (
    <View style={[styles.flashBase, boxStyle]}>
      <View style={styles.flashLeft}>
        {icon !== 'none' &&
          (icon === 'trash' ? (
            <TrashIcon size={16} color={colors.gold} />
          ) : tone === 'emerald' ? (
            <CheckIcon size={16} color={colors.emerald} />
          ) : tone === 'rose' ? (
            <AlertCircleIcon size={16} color={colors.rose400} />
          ) : null)}
        <Text style={[styles.flashText, { color: textColor }]}>{message}</Text>
      </View>
      {onDismiss ? (
        <Pressable onPress={onDismiss} hitSlop={8}>
          <Text style={[styles.flashDismiss, { color: textColor }]}>✕</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  kickerPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.glassPill,
    borderWidth: 1,
    borderColor: colors.borderInput,
  },
  kickerDot: {
    width: 6,
    height: 6,
    borderRadius: 99,
  },
  kickerText: {
    fontFamily: fonts.sans,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  inputWrap: {
    width: '100%',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.obsidianInput,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 16,
    paddingHorizontal: 14,
  },
  inputBoxFocused: {
    borderColor: colors.gold,
    backgroundColor: colors.obsidianFocus,
  },
  leftAdornment: {
    marginRight: 10,
  },
  currencyPrefix: {
    color: colors.gold,
    fontFamily: fonts.display,
    fontWeight: '700',
    fontSize: 14,
    marginRight: 7,
  },
  textInput: {
    flex: 1,
    color: colors.white,
    fontFamily: fonts.sans,
    fontSize: 14,
    paddingVertical: 12,
  },
  nativeSelectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: colors.obsidianInput,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  nativeSelectText: {
    color: colors.white,
    fontFamily: fonts.sans,
    fontSize: 14,
    flex: 1,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 14, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  sheetPanel: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.midnight,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderInput,
    padding: 14,
    gap: 8,
  },
  sheetTitle: {
    color: colors.slate400,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sheetRow: {
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  sheetRowActive: {
    backgroundColor: colors.goldSoft,
  },
  sheetRowText: {
    color: colors.slate200,
    fontSize: 14,
    fontWeight: '500',
  },
  sheetRowTextActive: {
    color: colors.gold,
    fontWeight: '700',
  },
  monthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 6,
    borderRadius: 999,
    backgroundColor: colors.glassSurface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  nativeMonthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 4,
  },
  monthStepBtn: {
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthStepTxt: {
    color: colors.slate200,
    fontSize: 9,
    fontWeight: '700',
  },
  nativeMonthLabel: {
    color: colors.slate200,
    fontSize: 12,
    fontWeight: '600',
    minWidth: 58,
    textAlign: 'center',
  },
  monthApplyBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
  },
  monthApplyBtnWhite: {
    backgroundColor: colors.white,
  },
  monthApplyText: {
    color: colors.pureWhite,
    fontSize: 12,
    fontWeight: '600',
  },
  monthApplyTextDark: {
    color: colors.obsidian,
    fontWeight: '700',
  },
  sliderOuter: {
    height: 28,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrack: {
    height: 6,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: colors.amber300,
    borderRadius: 99,
  },
  sliderThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 99,
    backgroundColor: colors.gold,
    borderWidth: 2,
    borderColor: colors.pureWhite,
  },
  flashBase: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  flashEmerald: {
    backgroundColor: colors.emeraldSoft,
    borderColor: colors.emeraldBorder,
  },
  flashGold: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.goldBorder,
  },
  flashRose: {
    backgroundColor: colors.roseSoft,
    borderColor: colors.roseBorder,
  },
  flashLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  flashText: {
    fontSize: 13,
    fontFamily: fonts.sans,
    fontWeight: '500',
    flex: 1,
  },
  flashDismiss: {
    fontSize: 13,
    fontWeight: '700',
  },
});
