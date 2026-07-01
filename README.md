# ConnectSphere 🌐

Social media app berbasis React Native + Expo + Firebase

Dibuat oleh Kelompok 2 — Mobile Programming

## Fitur
- 🔐 Registrasi & Login (Firebase Auth)
- 📱 Feed post dengan like & komentar
- 💬 Real-time chat antar user
- 🔔 Notifikasi
- 🌙 Dark/Light mode
- 👤 Profil user dengan follow system
- 🔒 Enkripsi pesan (CryptoJS)

## Tech Stack
- React Native + Expo SDK 54
- Firebase (Auth, Firestore, Storage)
- Expo Router (file-based routing)
- Zustand (state management)
- React Navigation v7

## Cara Menjalankan

### Prerequisites
- Node.js 18+
- npm atau yarn
- Expo Go (SDK 54) di HP Android

### Install
```bash
git clone https://github.com/USERNAME/ConnectSphere.git
cd ConnectSphere
npm install --legacy-peer-deps
```

### Konfigurasi Firebase
Isi Firebase config di `src/constants/firebase.js` dengan config project Firebase kamu.

### Jalankan
```bash
npx expo start --clear
```

Scan QR code dengan Expo Go di HP.

## Build APK
```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

## Struktur Project
```
ConnectSphere/
├── app/                  # Halaman (Expo Router)
│   ├── (tabs)/          # Tab navigation
│   ├── auth/            # Login, Register, Forgot Password
│   ├── chat/            # Chat screens
│   └── profile/         # Profile screens
├── src/
│   ├── components/      # Komponen reusable
│   ├── constants/       # Firebase config, theme
│   ├── screens/         # Screen components
│   ├── store/           # Zustand stores
│   └── utils/           # Helper functions, services
└── assets/              # Icons, images
```
