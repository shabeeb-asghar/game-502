// App.js
// Root of the app. Switches between the three screens using simple state:
//   home → game → (game over) → home / history

import React, { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import HomeScreen from './src/screens/HomeScreen';
import GameScreen from './src/screens/GameScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import { colors } from './src/theme';

export default function App() {
  const [screen, setScreen] = useState('home'); // 'home' | 'game' | 'history'
  const [settings, setSettings] = useState({ name: '', bots: 3 });

  // Android back button returns to the home screen
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'history') {
        setScreen('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [screen]);

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar style="light" />
        {screen === 'home' && (
          <SafeAreaView style={{ flex: 1 }}>
            <HomeScreen
              initialName={settings.name}
              initialBots={settings.bots}
              onStart={(s) => {
                setSettings(s);
                setScreen('game');
              }}
              onHistory={() => setScreen('history')}
            />
          </SafeAreaView>
        )}
        {screen === 'game' && (
          <GameScreen
            playerName={settings.name}
            botCount={settings.bots}
            onExit={() => setScreen('home')}
          />
        )}
        {screen === 'history' && <HistoryScreen onBack={() => setScreen('home')} />}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
});
