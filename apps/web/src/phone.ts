import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

// What only the phone app has. In a browser these do nothing.
export const isApp = Capacitor.isNativePlatform();
export const tick = () => { if (isApp) void Haptics.impact({ style: ImpactStyle.Light }); };
if (isApp) void StatusBar.setStyle({ style: Style.Dark }); // light text
