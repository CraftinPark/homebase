import { StyleSheet } from 'react-native';

export const C = { bg: '#121212', surface: '#191919', line: '#383838', text: '#efefef', muted: '#9c9c9c', accent: '#338ced', gold: '#ffcf5c' };
const font = 'Galmuri', bold = 'Galmuri-Bold';

export const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: C.bg },
  text: { color: C.text, fontFamily: font, fontSize: 12, lineHeight: 18 },
  bold: { color: C.text, fontFamily: bold, fontSize: 12, lineHeight: 16 },
  muted: { color: C.muted, fontFamily: font, fontSize: 12, lineHeight: 18 },
  tabs: { flexDirection: 'row', backgroundColor: C.surface, borderTopWidth: 2, borderColor: C.line },
  tab: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', borderTopWidth: 3, borderColor: 'transparent' },
  tabOn: { borderColor: C.accent },
  input: { color: C.text, fontFamily: font, fontSize: 12, borderWidth: 2, borderColor: '#57402f', padding: 10, minHeight: 44, backgroundColor: '#1c110d' },
  button: { minHeight: 44, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#57402f', backgroundColor: '#261812' },
  primary: { backgroundColor: '#1b64be', borderColor: '#1b64be' },
});
