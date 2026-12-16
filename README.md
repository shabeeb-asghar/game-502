# 502: Card Game (React Native / Expo)

A mobile version of the card game **502** (from https://502-game.vercel.app/), built with
React Native + Expo. You play against 1–5 computer opponents. The rules are the same as the
original game. The UI and design are my own.

## Group Members

- Shabeeb Asghar - 22I-2574
- Ali Hassan - 22I-1545

## Run the app

```bash
npm install
npx expo start        # scan the QR code with Expo Go (Android / iOS)
npx expo start --web  # or play in the browser
```

## Game rules (as implemented)

- 2–6 players, one 52-card deck, **7 cards** each. One card is flipped to start the discard
  pile. A 2, Jack, Ace or 7♥ is put back and another card is flipped.
- On your turn: **play one card** matching the top card's **suit or value**, or **draw one card**.
  Drawing ends your turn. You can draw even if you have a playable card.
- Special cards:
  | Card | Effect |
  |---|---|
  | **Jack** | Wild. Play on anything and name the next suit. |
  | **7♥** | Wild. **Ends the round immediately**. The player who played it wins the round. |
  | **2** | Next player draws 2. They can answer with a 2: 2 → 4 → 6 → 8. |
  | **A♠** | Next player draws 5. They can answer with any Ace (stays at 5). |
  | **8** | Next player is skipped. They can answer with an 8 to pass the skip on. |
  | Other Aces | No effect, except passing on an A♠ penalty. |
- **Penalties come first.** While a 2 / Ace / skip is pending, you may only answer with the
  same card type or accept it. Jacks and the 7♥ cannot block a penalty.
- **Round ends** when a player plays their last card, or plays the 7♥. If the last card is a 2
  or A♠, the next player still draws the penalty.
- Empty draw pile → the discard pile (except the top card) is shuffled into a new draw pile.
- **Scoring** (cards left in hand): 7♥ and A♠ = 100 · 2, 8, J = 30 · other Aces = 20 ·
  10, Q, K = 10 · 3, 4, 5, 6, 9 and other 7s = 5.
- Scores carry over. After each round anyone with **502 or more is eliminated**. The round
  winner is not eliminated in the round they win. The last player left **wins**. If everyone
  crosses 502 in the same round, the lowest total wins.
- The next round is started by the player with the fewest points in the last round.

## Project structure (what every file does)

```
App.js                         Root: switches between Home / Game / History screens
index.js                       Expo entry point (registers App)
app.json                       Expo config (name, icon, dark theme)
src/
  theme.js                     Colours, radii and shadows used everywhere
  game/
    deck.js                    Cards: create & shuffle deck, card points, special-card checks
    engine.js                  ALL game rules as pure functions:
                                 createGame, startRound, canPlayCard, playCard,
                                 drawOrAccept, endRound (scoring + elimination)
    bot.js                     Computer player strategy + "finish round" simulation
  components/
    PlayingCard.js             Card face / card back (spring lift + press animation)
    OpponentSeat.js            Computer player box (pulses when it is their turn)
    SuitPicker.js              Modal to choose a suit after playing a Jack
    ResultModal.js             Round summary and game-over screen (Play again / Home)
    PrimaryButton.js           Animated button
  screens/
    HomeScreen.js              Name, number of opponents, Start, Score history
    GameScreen.js              The table: hand, piles, bots' turns, restart/exit
    HistoryScreen.js           BONUS: past games and round-by-round scores
  services/
    firebase.js                Initialises Firebase + Firestore
    historyService.js          Save / load finished games (Firestore, or device storage)
  config/
    firebaseConfig.js          Your Firebase keys go here
```

**How it works:** `GameScreen` keeps the whole game in one `state` object. When you tap a card
it calls `playCard(state, cardId)` from `engine.js`, which returns a new state. When it's a
computer's turn, a `useEffect` waits ~1 second and calls `applyBotMove(state)`. When the phase
becomes `gameOver`, the game is saved with `saveGame()`.

## Animations

Built with **react-native-reanimated** (see `package.json`):
- Shared values + `withSpring`: cards lift when playable and shrink when pressed; buttons bounce.
- `withRepeat` / `withSequence`: the active opponent pulses, and the home logo swings.
- Layout animations: `ZoomIn` (new discard card, suit picker), `FadeInDown` (cards dealt into
  the hand, result rows), `SlideInDown` (result sheet), `LinearTransition` (hand re-layout).

## BONUS: Firebase Firestore score history

1. Create a project at https://console.firebase.google.com → **Build → Firestore Database →
   Create database** (start in test mode).
2. Project settings → **Your apps → Web app (</>)** → copy the config.
3. Paste the values into `src/config/firebaseConfig.js`.
4. Firestore rules (for the demo):
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /gameHistory/{doc} {
         allow read, create: if true;
       }
     }
   }
   ```

Each finished game is saved as a document in the `gameHistory` collection (winner, rounds,
every player's final score, and the points of every round). The History screen loads the
games for this device. Until Firebase is configured, games are saved on the phone with
AsyncStorage, so the app always works.
