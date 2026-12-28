# 🕐 Senior Alarm Clock - Medication Reminder

A senior-friendly medication reminder and alarm clock app built with React Native (Expo). Features large text, visual alerts, custom medication scheduling, and an animated dog companion to make taking medication fun and engaging! 🐕

<img width="700" height="500" alt="image" src="https://github.com/user-attachments/assets/886b5c51-95a9-4385-a97c-1a9491fb0877" />


## ✨ Features

### 🎯 Core Features

- **Large, Easy-to-Read Clock** - Big numbers with high contrast for seniors
- **Medication Reminders** - Set custom reminders for each medication
- **Weekly Scheduling** - Choose specific days of the week for each reminder
- **Custom Icons** - Select from 12 medical icons (💊💉🧪🩺❤️🧬🫀🧠🦷👁️🦴💪)
- **Dosage & Notes** - Add dosage instructions and personal notes
- **Visual Alarm Alerts** - Flashing, bouncing, and rotating animations
- **Animated Dog Companion** - Dog dances when alarm rings! 🐕

### 🔊 Alarm Features

- **Sound Alerts** - Custom alarm sound (alarm.mp3)
- **Vibration** - Phone vibration on alarm (Android)
- **Push Notifications** - Background notifications (Android)
- **Snooze Function** - 5-minute snooze option
- **"Taken" Tracking** - Log when medication is taken

### 📱 Platform Support

- ✅ **Web** - Full functionality in any browser
- ✅ **Android** - Via Expo Go app
- ⚠️ **iOS** - Limited support (requires iOS app build)

### 💾 Data Persistence

- Medications saved in browser's localStorage (web)
- Automatic daily reset of reminders
- Tracks when medications were last taken

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- Expo Go app (for Android testing)

### Installation

1. **Clone the repository**

```bash
git clone https://github.com/charlespura/Senior-Alarm-Clock-App.git
cd senior-alarm-clock
```

2. **Install dependencies**

```bash
npm install
```

3. **Install additional packages**

```bash
npx expo install @react-native-community/datetimepicker expo-av expo-notifications react-native-web react-dom
```

4. **Add alarm sound**

```bash
# Create assets folder if not exists
mkdir assets

# Add your alarm.mp3 file to the assets folder
# Download a free alarm sound from: https://freesound.org/
# Save as: assets/alarm.mp3
```

5. **Add your dog GIF**

```javascript
// In app/index.js, replace the dogImage URL with your own:
const dogImage = "https://your-dog-gif-url.gif";
```

## Running the App

### Web

```bash
npm run web
```

Open http://localhost:8081 in your browser

### Android

```bash
npm run android
```

Scan the QR code with Expo Go app

### iOS

```bash
npm run ios
```

Scan the QR code with Expo Go app

## 📱 How to Use

### Setting a Medication Reminder

1. Tap "+ Add" button
2. Select an icon for your medication
3. Enter the Medication Name (required)
4. Enter Dosage (optional)
5. Add Notes (optional)
6. Tap the time to set when you want to be reminded
7. Select the days of the week for the reminder
8. Tap "Save"

### Testing the Alarm

1. Tap "⏰ Test Alarm (10s)"
2. Watch the countdown
3. Alarm will ring with sound, vibration, and dog animation
4. Tap "Stop Alarm" to dismiss

### Managing Reminders

- View all reminders in the list
- Delete individual reminders with the ✕ button
- Clear All - Use the confirmation modal to delete all reminders

### When Alarm Rings

- 💊 **Taken!** - Log that you took the medication
- ⏰ **Snooze 5min** - Remind again in 5 minutes
- ❌ **Dismiss** - Stop the alarm

## 🛠️ Technology Stack

| Technology                             | Purpose              |
| -------------------------------------- | -------------------- |
| React Native                           | Mobile framework     |
| Expo                                   | Development platform |
| React Native Web                       | Web support          |
| expo-av                                | Audio playback       |
| expo-notifications                     | Push notifications   |
| @react-native-community/datetimepicker | Time picker          |
| AsyncStorage / localStorage            | Data persistence     |
| Animated API                           | Animations           |

## 📁 Project Structure

```
senior-alarm-clock/
├── app/
│   ├── index.js          # Main application
│   └── _layout.tsx       # Router layout
├── assets/
│   └── alarm.mp3         # Alarm sound file
├── public/
│   └── alarm.mp3         # Web fallback sound
├── app.json              # Expo configuration
├── package.json          # Dependencies
└── README.md             # This file
```

## 🎨 Customization

### Change Colors

Edit the styles in `app/index.js`:

```javascript
// Primary colors
backgroundColor: "#1a1a2e";
accentColor: "#00d2ff";
dangerColor: "#ff4757";
successColor: "#2ecc71";
warningColor: "#f39c12";
```

### Change Dog Animation Speed

```javascript
// In startAlarmAnimation function
duration: 2000, // Rotate speed (ms)
duration: 500,  // Bounce speed (ms)
duration: 300,  // Flash speed (ms)
duration: 1000, // Move speed (ms)
```

### Add Custom Icons

```javascript
// In iconOptions array
const iconOptions = [
  "💊",
  "💉",
  "🧪",
  "🩺",
  "❤️",
  "🧬",
  "🫀",
  "🧠",
  "🦷",
  "👁️",
  "🦴",
  "💪",
  // Add more emojis here
];
```

## 🐛 Troubleshooting

### Common Issues

**Sound not playing on web:**

- Make sure alarm.mp3 is in the public folder
- Click anywhere on the page to unlock audio
- Check browser console for errors

**Android build issues:**

- Update Expo Go app
- Run `npx expo upgrade` to match SDK versions
- Clear cache: `npx expo start -c`

**Medication not triggering:**

- Check time is set correctly (24-hour format)
- Verify correct days are selected
- Ensure app is running (background alarms limited)

### Expo Go Compatibility

The app uses SDK 52. If you get version errors:

```bash
npx expo upgrade
```

## 📱 Android Background Alarms

Note: This app uses JavaScript timers which pause when the screen is locked. For true background alarms, you would need:

- expo-background-fetch - For periodic background checks
- expo-notifications with scheduled triggers
- Build a standalone APK with native background services

For a senior-friendly app, the current version works great when the app is open.

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

MIT License - See LICENSE file for details

## 🙏 Acknowledgments

- Dog GIF from GIPHY
- Sound effects from SoundJay
- Icons from Emoji
- Built with Expo

## 🎯 Roadmap

- [ ] iOS standalone app
- [ ] Android standalone APK
- [ ] Multiple dog animations
- [ ] Voice reminders
- [ ] Medication history log
- [ ] Export/Import settings
- [ ] Family sharing
- [ ] Refill reminders
- [ ] Pharmacy integration

## 🏆 Why This App is Perfect for Seniors

✅ Large, Clear Display - Big numbers and buttons
✅ Simple Interface - No confusing menus
✅ Visual Alerts - Dog animation is fun and engaging
✅ Multiple Reminders - All medications in one place
✅ Easy to Use - Just tap and set
✅ Audio + Visual - Multiple alert methods
✅ Responsive - Works on any device

## 📸 Screenshots

**Main Screen**
<img width="300" height="500" alt="image" src="https://github.com/user-attachments/assets/b3c2701d-8028-454d-b995-cd7f8f23fd49" />


**Add Medication Modal**
<img width="300" height="500" alt="image" src="https://github.com/user-attachments/assets/5eac403b-80be-4c2b-924c-a2c2dc4aa440" />


**Alarm Ringing**
<img width="300" height="500" alt="image" src="https://github.com/user-attachments/assets/b08a1873-4ff8-41e5-843d-94f366425426" />


**Clear All Confirmation**
<img width="300" height="500" alt="image" src="https://github.com/user-attachments/assets/2096c6e0-6610-4ca0-a5a8-d7e49081a50c" />


---

Made with ❤️ for our seniors 👴👵

## 🔧 Development Commands

```bash
# Start development
npm start

# Run on web
npm run web

# Run on Android
npm run android

# Run on iOS
npm run ios

# Build for web
npx expo export --platform web

# Check for updates
npx expo upgrade

# Clear cache
npx expo start -c
```

## 📝 Changelog

### v1.0.0

- Initial release
- Medication reminders
- Custom scheduling
- Dog animation
- Sound alerts
- Persistent storage

### v1.1.0 (Planned)

- Background notifications
- Medication history
- Multiple dogs
- Voice reminders

---

Happy medicating! 🐕💊

---

Built by [Charles Pura](https://charlespuraportfolio.vercel.app) · [GitHub](https://github.com/charlespura)
