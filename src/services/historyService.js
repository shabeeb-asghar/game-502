// historyService.js
// Saves and loads finished games (BONUS: Firebase Cloud Firestore).
// Collection: "gameHistory". Each document is one finished game.
// If Firebase is not configured or not reachable, AsyncStorage on the
// device is used instead so the history screen still works.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, addDoc, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { getDb } from './firebase';

const LOCAL_KEY = '@game502/history';
const DEVICE_KEY = '@game502/deviceId';
const COLLECTION = 'gameHistory';

// A random id stored on the phone, so each device only sees its own games.
async function getDeviceId() {
  let id = await AsyncStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    await AsyncStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

// Turns the final game state into a small record to store.
export function buildGameRecord(state, humanId) {
  const winner = state.players.find((p) => p.id === state.gameWinnerId);
  const human = state.players.find((p) => p.id === humanId);
  return {
    playedAt: Date.now(),
    playerName: human.name,
    opponents: state.players.length - 1,
    rounds: state.round,
    winnerName: winner.name,
    humanWon: winner.id === humanId,
    humanScore: human.score,
    players: state.players.map((p) => ({
      name: p.name,
      isHuman: p.isHuman,
      score: p.score,
      eliminatedRound: p.eliminatedRound,
    })),
    roundResults: state.roundHistory.map((r) => ({
      round: r.round,
      winnerName: r.winnerName,
      reason: r.reason,
      points: r.points.map((p) => ({ name: p.name, points: p.points, total: p.total })),
    })),
  };
}

async function saveLocal(record) {
  const raw = await AsyncStorage.getItem(LOCAL_KEY);
  const list = raw ? JSON.parse(raw) : [];
  list.unshift({ ...record, id: `local-${record.playedAt}` });
  await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(list.slice(0, 100)));
}

async function loadLocal() {
  const raw = await AsyncStorage.getItem(LOCAL_KEY);
  return raw ? JSON.parse(raw) : [];
}

// Returns 'cloud' or 'local' depending on where the game was saved.
export async function saveGame(record) {
  const db = getDb();
  if (db) {
    try {
      const deviceId = await getDeviceId();
      await addDoc(collection(db, COLLECTION), {
        ...record,
        deviceId,
        createdAt: serverTimestamp(),
      });
      return 'cloud';
    } catch (e) {
      console.warn('Firestore save failed, saving locally', e?.message);
    }
  }
  await saveLocal(record);
  return 'local';
}

// Returns { games, source } with the newest game first.
export async function loadHistory() {
  const db = getDb();
  if (db) {
    try {
      const deviceId = await getDeviceId();
      const q = query(collection(db, COLLECTION), where('deviceId', '==', deviceId));
      const snap = await getDocs(q);
      const cloudGames = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      // Also show any games that had to be saved locally (e.g. offline).
      const games = [...cloudGames, ...(await loadLocal())];
      games.sort((a, b) => b.playedAt - a.playedAt);
      return { games, source: 'cloud' };
    } catch (e) {
      console.warn('Firestore load failed, using local history', e?.message);
    }
  }
  return { games: await loadLocal(), source: 'local' };
}
