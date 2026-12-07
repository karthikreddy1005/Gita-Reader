# Gita Reader: Play Console submission steps

Account: Copper Leaf Studio. Package: `app.gitareader.mobile`. Everything referenced lives in this `store/` folder.

## Deliverables ready in `store/`

| File / Folder | Purpose |
| --- | --- |
| `GitaReader-0.1.0-release.aab` | Signed Android App Bundle (`versionCode: 1`, upload alias `gitareader-upload`) for Play Console |
| `GitaReader-0.1.0-release.apk` | Signed standalone APK for direct device testing (see `../FRIEND_TESTING.md`) |
| `listing.md` | App title, descriptions, tags, content rating, and Data safety answers |
| `graphics/icon.png` | 512×512 store icon |
| `graphics/feature.png` | 1024×500 feature graphic |
| `screenshots/01-home.png` … `05-settings.png` | Framed 1080×1920 phone screenshots (`raw/` holds unframed 1080×2400 captures) |
| `website/gitareader/` | `index.html`, `privacy.html`, `terms.html`, `icon.png` for GitHub Pages |
| `website/app-ads.txt` | AdMob seller verification (`pub-7012552569975329` and `pub-1830143198859206`) |

## 0. Before you start

- Back up `~/Desktop/android apps/GitaReader-keys/` (`gitareader-upload.jks` and `KEYSTORE-BACKUP-README.txt`) somewhere private. Every future update must be signed with this key.
- Publish the website:
  - Copy `website/gitareader/` into `karthikreddy1005/karthikreddy1005.github.io` as `gitareader/`.
  - Copy `website/app-ads.txt` to the root of `karthikreddy1005/karthikreddy1005.github.io`.
  - Commit and push, then verify:
    - `https://karthikreddy1005.github.io/gitareader/`
    - `https://karthikreddy1005.github.io/gitareader/privacy.html`
    - `https://karthikreddy1005.github.io/gitareader/terms.html`
    - `https://karthikreddy1005.github.io/app-ads.txt`
- AdMob (Koushik's account `pub-1830143198859206`, wired in `app.json` + Home banner):
  - Create/confirm the Interstitial (`Chapter interstitial`) and Rewarded (`Ad-free 24h`) unit IDs.
  - Before final production build, pass `EXPO_PUBLIC_ADMOB_CHAPTER_INTERSTITIAL_ID` and `EXPO_PUBLIC_ADMOB_AD_FREE_REWARDED_ID` (current build falls back to Google test IDs for those two units), bump `versionCode`, and rebuild the AAB.
  - Once live on Play, link the app to its Play Store listing in AdMob.
- Content check before public production: import the full 700-verse public-domain Gita dataset (`node scripts/import-corpus.mjs <dataset.json> --strict`) and complete native-speaker review of the 9 Indian UI translations.

## 1. Create the app

Play Console → Create app → name **Gita Reader: Bhagavad Gita**, default language **English**, **App**, **Free**, then accept the declarations.

## 2. Set up your app (Dashboard → "Set up your app")

Answer each item from `listing.md` → **App content answers**:
- Privacy policy: `https://karthikreddy1005.github.io/gitareader/privacy.html`
- App access: all functionality available without login
- Ads: **Yes**
- Content rating: Reference, News, or Educational (expected Everyone / PEGI 3 / IARC 3+)
- Target audience: **13 and over**
- News: **No** · Government app: **No** · Financial features: **None** · Health: **No**
- Advertising ID: **Yes** (AdMob)
- Data safety: copy the exact table from `listing.md`

## 3. Store listing (Grow → Store presence → Main store listing)

- Name, short description, and full description: copy from `listing.md`.
- App icon: `store/graphics/icon.png` (512×512).
- Feature graphic: `store/graphics/feature.png` (1024×500).
- Phone screenshots: upload `store/screenshots/01-home.png` through `05-settings.png`.
- Category: **Books & Reference**.
- Contact email, Website (`https://karthikreddy1005.github.io/gitareader/`), Privacy Policy, and Terms (`https://karthikreddy1005.github.io/gitareader/terms.html`): from `listing.md`.

## 4. Internal testing first

Test and release → Testing → Internal testing → Create new release:
- Play App Signing: accept **"Use Google-generated key"** (your `.jks` is the *upload* key).
- Upload `store/GitaReader-0.1.0-release.aab`. Release name `0.1.0 (1)`.
- Add testers → Save → Review → Start rollout. Install from the tester link and verify ads, daily goal/reminders, notifications, Indian languages, and widget.

## 5. Closed test → Production

New personal developer accounts require a closed test (12+ testers opted in for 14 days) before production access; if Copper Leaf Studio already has production access (from Cozy Tent), promote the tested AAB directly to Production.

## Every update afterwards

Bump `android.versionCode` in `app.json` (and `version` if user-visible), then run:
```bash
cd ~/Desktop/"android apps"/gita-reader && export PATH="$HOME/.local/node/bin:$PATH" && npx expo prebuild --platform android --no-install && cd android && JAVA_HOME="$HOME/Library/Java/JavaVirtualMachines/jbr-21.0.11/Contents/Home" ./gradlew bundleRelease
```
Then copy `android/app/build/outputs/bundle/release/app-release.aab` into `store/`.
