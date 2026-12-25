import { PAGES, type Page } from '@homebase/core';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Books } from './Books';
import { Room } from './Room';
import { load } from './saved';
import { styles } from './styles';

export function App() {
  const [page, setPage] = useState<Page>('home'), [ready, setReady] = useState(false);
  const [fonts] = useFonts({ Galmuri: require('../assets/fonts/Galmuri11.ttf'), 'Galmuri-Bold': require('../assets/fonts/Galmuri11-Bold.ttf') });
  useEffect(() => { void load().then(() => setReady(true)); }, []);
  if (!ready || !fonts) return <View style={styles.app} />;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.app}>
        <StatusBar style="light" />
        <View style={{ flex: 1 }}>
          {page === 'home' ? <Room open={setPage} /> : page === 'books' ? <Books /> : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Text style={styles.muted}>Not in this trial</Text></View>
          )}
        </View>
        <View style={styles.tabs}>
          {PAGES.map(({ id, label }) => (
            <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: id === page }} style={[styles.tab, id === page && styles.tabOn]} onPress={() => setPage(id)}>
              <Text style={id === page ? styles.text : styles.muted}>{id === 'home' ? 'Room' : label}</Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
