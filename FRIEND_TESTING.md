# Try Gita Reader

Send `store/GitaReader-0.1.0-release.apk` to your friend as a document attachment
using WhatsApp, Telegram, email, or a shared-drive link. This is a standalone signed
release APK; it works offline without Metro or a computer.

On the tester's Android phone (Android 8.0 or newer):

1. Download the APK and tap it.
2. If prompted, allow the browser or Files app to **Install unknown apps** using
   **Allow from this source**, then return to the installation screen.
3. Tap **Install**, then **Open**.

Device, organization, or regional policies may restrict manual installs. If a phone
blocks sideloading, use Google Play internal testing instead of disabling device
security protections.

## What to test

- **Daily Habit & Goal:** On Home, tap **Goal: 3/day** to change your daily verse goal,
  read a couple of verses in Chapter 1 or 2 (keep each verse on screen for ~1.5 seconds),
  and verify the Home progress bar and 7-day habit strip update.
- **Daily Reminder & Lock Screen:** Open **Set daily reminder** (or Settings → Daily
  Reminder), enable it, grant notification permission, and tap **Send test notification
  now**. Also test the **Lock-Screen Shloka** toggle in Settings.
- **Indian Language Localisation:** Open Settings → **App Language** and switch across
  Hindi, Telugu, Tamil, Kannada, Marathi, Bengali, Gujarati, Malayalam, and Punjabi.
- **Home-Screen Widget:** Long-press the Android home screen → **Widgets** →
  **Gita Reader** → drag **Shloka of the Day** onto the home screen.
- **Reader, Highlights & Share:** Long-press a verse to highlight it, tap the bookmark icon,
  and tap **Share** to verify the verse snippet + deep link.

To report a problem, send the phone model, Android version, app version (`0.1.0`),
steps to reproduce it, and a screenshot if possible.

All highlights, bookmarks, and reading goals stay locally on the device and are
removed when the app is uninstalled.
