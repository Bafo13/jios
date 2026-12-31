// ============================================================
// JIOS — Web Alert Polyfill
// react-native-web's Alert.alert is a no-op; this wires it to
// an in-app dark modal (WebAlertHost) with window fallback.
// ============================================================

import { Alert, Platform, type AlertButton, type AlertOptions } from 'react-native';

export interface WebAlertPayload {
  id: number;
  title: string;
  message?: string;
  buttons: AlertButton[];
  options?: AlertOptions;
}

type Listener = (payload: WebAlertPayload | null) => void;

let nextId = 1;
let listener: Listener | null = null;
const queue: WebAlertPayload[] = [];
let activeAlert: WebAlertPayload | null = null;

function flushNext() {
  if (!listener) return;
  if (!activeAlert && queue.length > 0) {
    activeAlert = queue.shift() ?? null;
    listener(activeAlert);
  } else {
    listener(activeAlert);
  }
}

export function subscribeWebAlert(fn: Listener): () => void {
  listener = fn;
  flushNext();
  return () => {
    if (listener === fn) {
      listener = null;
    }
  };
}

export function dismissWebAlert(button?: AlertButton) {
  activeAlert = null;
  flushNext();
  if (button?.onPress) {
    button.onPress();
  }
}

export function showWebAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[],
  options?: AlertOptions
) {
  const normalizedButtons: AlertButton[] =
    buttons && buttons.length > 0 ? buttons : [{ text: 'OK' }];

  if (!listener && typeof window !== 'undefined') {
    const text = message ? `${title}\n\n${message}` : title;
    if (normalizedButtons.length > 1) {
      const confirmed = window.confirm(text);
      const target = confirmed
        ? normalizedButtons.find((b) => b.style !== 'cancel') ?? normalizedButtons[normalizedButtons.length - 1]
        : normalizedButtons.find((b) => b.style === 'cancel');
      target?.onPress?.();
    } else {
      window.alert(text);
      normalizedButtons[0]?.onPress?.();
    }
    return;
  }

  queue.push({
    id: nextId++,
    title,
    message,
    buttons: normalizedButtons,
    options,
  });
  flushNext();
}

let installed = false;

export function installWebAlertPolyfill() {
  if (Platform.OS !== 'web' || installed) return;
  installed = true;
  Alert.alert = showWebAlert;
}
