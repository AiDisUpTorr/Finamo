import { Alert, Platform } from 'react-native';

/**
 * 1:1 confirmation dialog matching static/js/main.js form[data-confirm].
 */
export function confirmAction(message: string, onConfirm: () => void, title = 'Confirm'): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(message)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Confirm', style: 'destructive', onPress: onConfirm },
  ]);
}
