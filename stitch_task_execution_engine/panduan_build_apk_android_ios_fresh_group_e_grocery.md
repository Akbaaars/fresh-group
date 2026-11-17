# Panduan Implementasi & Adaptasi Mobile Cross-Platform (Android & iOS)
**Aplikasi:** Fresh Group E-Grocery Mobile App (Omnichannel Retail)  
**Target Platform:** Android (APK / Android App Bundle) & iOS (IPA / TestFlight / App Store)  
**Framework Rekomendasi:** Flutter 3.x / React Native (Expo SDK 51+)  
**Design System:** `{{DATA:DESIGN_SYSTEM:DESIGN_SYSTEM_1}}` (Plus Jakarta Sans, Emerald Green `#059669`)

---

## 1. Arsitektur Kompatibilitas Android vs. iOS

Seluruh 15 layar antarmuka Fresh Group yang telah dirancang mengadopsi standar **390px viewport width** dengan pendekatan *adaptive design* yang siap dikompilasi menjadi native package (.apk/.aab untuk Android dan .ipa untuk iOS).

### A. Penyesuaian Safe Area & Status Bar
* **iOS (iPhone 13–16 Pro with Dynamic Island / Notch):**
  - Menggunakan komponen `SafeArea` (Flutter) atau `react-native-safe-area-context` dengan padding atas dinamis (`top: 44px–59px`) dan padding bawah home indicator (`bottom: 34px`).
  - Top header (warna `#059669`) membentang sampai ke status bar (`edges=['top']`) dengan status bar style `light-content` (ikon putih).
* **Android (Material 3 & Edge-to-Edge Android 14/15):**
  - Implementasi *translucent system navigation bar* dan *status bar*.
  - Mengatur `android:windowLayoutInDisplayCutoutMode` ke `shortEdges` agar header hijau tidak terpotong kamera punch-hole.

---

## 2. Fitur Hardware & Permission Matriks (Native Device APIs)

| Fitur Layar | Target Layar | Kebutuhan Android API / Permission | Kebutuhan iOS Framework / Info.plist |
|---|---|---|---|
| **Barcode & QR Scanner Rak** | `SCR-14` & `SCR-07` | `android.permission.CAMERA`<br>Google ML Kit Barcode Scanning | `NSCameraUsageDescription`<br>Vision Framework / AVFoundation |
| **Kecerahan Layar Maksimal (100% Brightness)** | `SCR-07` (QR Member Kasir) | `WindowManager.LayoutParams.screenBrightness = 1.0f` | `UIScreen.main.brightness = 1.0` (saat layar aktif, revert saat dismiss) |
| **Rute & Pelacakan Kurir Toko (GPS)** | `SCR-12` (Fresh Rider) | `ACCESS_FINE_LOCATION`<br>`ACCESS_BACKGROUND_LOCATION` | `NSLocationWhenInUseUsageDescription`<br>CoreLocation & MapKit |
| **Foto Bukti Serah Terima (POD)** | `SCR-12` (Fresh Rider) | `CAMERA` + EXIF Metadata tagging (GPS + Timestamp) | `NSCameraUsageDescription` + GPS EXIF metadata |
| **Integrasi Notifikasi WhatsApp & CS** | `SCR-04`, `SCR-11`, `SCR-15` | `Intent.ACTION_VIEW` (`wa.me/+62812...`) | Deep-link `whatsapp://send?phone=...` dengan fallback universal links |
| **Haptic Feedback (Sentuhan Nyata)** | Stepper `+ / -`, Scan Beep | `Vibrator` / `HapticFeedbackConstants` | `UIImpactFeedbackGenerator(style: .medium)` |

---

## 3. Komponen Khusus & Konfigurasi Ekspor Build

### Android (.apk / .aab)
```xml
<!-- AndroidManifest.xml Key Configurations -->
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.VIBRATE" />

<!-- Splash Screen API Android 12+ -->
<item name="android:windowSplashScreenBackground">#059669</item>
<item name="android:windowSplashScreenAnimatedIcon">@drawable/fresh_logo</item>
```

### iOS (.ipa / Xcode Project)
```xml
<!-- Info.plist Key Configurations -->
<key>NSCameraUsageDescription</key>
<string>Fresh Group membutuhkan akses kamera untuk memindai barcode produk di rak toko dan foto bukti serah terima kurir.</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>Lokasi Anda digunakan untuk menampilkan cabang Fresh Group terdekat dan estimasi waktu kurir toko.</string>
<key>UIStatusBarStyle</key>
<string>UIStatusBarStyleLightContent</string>
<key>UIViewControllerBasedStatusBarAppearance</key>
<false/>
```

---

## 4. Rekomendasi Struktur Folder Kode (Flutter / React Native)

```
fresh_group_mobile/
├── assets/
│   ├── icons/          # SVG Material Symbols & Brand Logos
│   ├── images/         # Asset banner lokal Jambi & produk
│   └── fonts/          # PlusJakartaSans-VariableFont.ttf
├── src / lib/
│   ├── core/
│   │   ├── theme/      # Token {{DATA:DESIGN_SYSTEM:DESIGN_SYSTEM_1}} (Emerald, Gold, Surface)
│   │   ├── network/    # API client sinkronisasi kasir POS & WhatsApp webhook
│   │   └── utils/      # Currency formatter (Rp & tabular-nums)
│   ├── screens/
│   │   ├── customer/   # SCR-01 (Home), SCR-02 (Cart), SCR-03 (Checkout), SCR-04 (Tracking), dll.
│   │   ├── in_store/   # SCR-07 (QR Member Peak Brightness), SCR-14 (Scanner Rak)
│   │   ├── rider/      # SCR-12 (Mode Kurir GPS & POD)
│   │   └── management/ # SCR-05 (Owner KPI), SCR-06 (Live Queue Kasir)
│   └── widgets/        # FloatingRoleSwitcher, ProductCard, BottomTabBar
```

---

## 5. Ringkasan Keunggulan untuk Presentasi APK / TestFlight ke Direksi

1. **Satu Basis Kode untuk Dua Platform:** Desain 15 layar ini langsung kompatibel dijalankan di ponsel Android (Samsung, Xiaomi, Oppo) maupun iPhone tanpa perubahan layout karena rasio ukuran container berbasis `w-full max-w-[390px]`.
2. **Offline-First & Fast Scan:** Scanner kamera barcode di rak toko (`SCR-14`) dan QR kode member kasir (`SCR-07`) dioptimalkan untuk performa native 60 FPS.
3. **Penyelarasan Struk POS & WA:** Menghubungkan langsung aplikasi seluler ke nomor WhatsApp pembeli dan sistem mesin kasir fisik toko di Jambi.