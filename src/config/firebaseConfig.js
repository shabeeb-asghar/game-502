// firebaseConfig.js
// Paste your Firebase project's web config here
// (Firebase console → Project settings → Your apps → Web app → Config).
// While these are still placeholders the app saves history on the device
// instead, so the game always runs.

export const firebaseConfig = {
  apiKey: 'AIzaSyCINN639DYPxyD2dqWMl6r2OpVf_4EYdzw',
  authDomain: 'neon-victory-466819-c1.firebaseapp.com',
  projectId: 'neon-victory-466819-c1',
  storageBucket: 'neon-victory-466819-c1.firebasestorage.app',
  messagingSenderId: '598033350976',
  appId: '1:598033350976:web:9f239baba7116352787aa5',
};

export const isFirebaseConfigured = !firebaseConfig.apiKey.startsWith('YOUR_');
