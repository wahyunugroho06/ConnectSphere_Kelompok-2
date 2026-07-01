# ConnectSphere — Setup Final

Project ini sudah berisi semua perbaikan yang sudah diuji:
1. Fix race condition navigasi di `app/index.jsx` (error "Attempted to navigate
   before mounting the Root Layout component").
2. Fix `firestore.rules` — permission untuk users, posts, chats (termasuk
   typing indicator listener), notifications, dan follow requests.
3. Fix polyfill crypto (`react-native-get-random-values`) di `app/_layout.jsx`
   untuk mengatasi error "Native crypto module could not be used to get
   secure random number" pada enkripsi pesan.
4. `firebaseConfig` di `src/constants/firebase.js` sudah terisi lengkap
   (project: connectsphere-39010).

## Langkah setup (jalankan berurutan di CMD)

### 1. Extract & masuk folder
```
cd C:\ConnectSphere_Final
```
(extract isi zip ini ke folder tersebut, timpa yang lama)

### 2. Install dependencies
```
npm install
```

### 3. Login Firebase CLI (pakai akun ayoylity470@gmail.com — pemilik project Firebase)
```
firebase login
```
Kalau sudah pernah login dengan akun lain, jalankan `firebase logout` dulu.

### 4. Hubungkan ke project Firebase yang sudah ada
```
firebase init
```
- Pilih fitur: **Firestore** saja (centang spasi, Enter)
- "Please select an option": **Use an existing project**
- Pilih: **connectsphere-39010 (ConnectSphere)**
- "What file should be used for Firestore Rules?": Enter (default firestore.rules)
- "File firestore.rules already exists. Overwrite?": **Y** (pakai versi yang sudah diperbaiki di repo ini)
- "What file should be used for Firestore indexes?": Enter (default)
- "Overwrite?": **N** (biarkan index yang sudah ada di console)
- Skip "Agent Skills": **N**

### 5. Deploy security rules ke Firebase
```
firebase deploy --only firestore:rules
```
Harus muncul "Deploy complete!" tanpa error compile.

### 6. Login EAS (pakai akun yang masih punya jatah build gratis)
```
eas login
```

### 7. Build development client (APK untuk testing dengan Metro)
```
eas build -p android --profile development
```
Karena `eas.projectId` di app.json sudah dikosongkan, EAS akan otomatis
membuat/menghubungkan project baru sesuai akun yang login — ikuti saja
prompt "Configure this project?" → **Y**.

### 8. Install APK di HP
Setelah build selesai (status "Finished" di expo.dev), buka link/scan QR
dari HP untuk download APK. Sebelum install, pastikan HP sudah mengizinkan
"Install unknown apps" untuk browser yang dipakai download (Setelan →
Aplikasi → [nama browser] → Instal aplikasi tidak dikenal → aktifkan).

### 9. Jalankan Metro bundler & connect
```
npx expo start --dev-client
```
Buka app dev-client yang baru diinstall di HP (pastikan HP & laptop
konek WiFi yang sama), scan QR yang muncul di terminal.

## Catatan untuk fitur Storage (upload foto profil/media chat)

Storage Firebase **belum diaktifkan** di project ini karena butuh upgrade
ke Blaze plan (pay-as-you-go, tetap ada free tier). Kalau nanti perlu fitur
upload foto, jalankan dulu di Firebase Console:
https://console.firebase.google.com/project/connectsphere-39010/storage
→ klik "Get Started" → upgrade ke Blaze → baru jalankan:
```
firebase init
```
pilih fitur **Storage**, lalu:
```
firebase deploy --only storage
```

## Troubleshooting cepat

- **Error "Missing or insufficient permissions"**: pastikan langkah 5
  (deploy rules) sudah berhasil dan tidak ada error compile.
- **App tampil blank/kosong total**: pastikan APK yang dipakai adalah hasil
  build TERBARU (setelah fix index.jsx) — APK lama sebelum perbaikan masih
  punya bug ini, hapus dan install ulang APK baru.
- **"eas build" gagal karena limit Free plan**: limit reset tiap bulan;
  cek waktu reset di pesan error, atau pakai akun Expo lain yang masih
  punya jatah.
