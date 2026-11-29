# Gita Reader: Play Console submission steps

Account: Copper Leaf Studio. Everything referenced lives in this `store/` folder.

## 0. Before you start
- Back up `~/Desktop/android apps/GitaReader-keys/` (the .jks and its README) somewhere private.
  Every future update must be signed with this key.
- Publish the website: copy `website/gitareader/` into the repo `karthikreddy1005/karthikreddy1005.github.io`
  as the folder `gitareader/`, then commit and push. Check that
  https://karthikreddy1005.github.io/gitareader/privacy.html opens.
- AdMob (your account, pub-7012552569975329): Apps → Add app → Android → "No, not listed yet" →
  name it "Gita Reader". Create three ad units: Banner ("Home banner"), Interstitial ("Chapter interstitial")
  and Rewarded ("Ad-free 24h", reward 1 "day"). Send the app ID and the three unit IDs so they can go into
  the build. Later, once the app is live, link it to its Play listing in AdMob.
- The `app-ads.txt` on the website root already lists your publisher ID (from Cozy Tent / Circuit Rush).

## 1. Create the app
Play Console → Create app → name "Gita Reader: Bhagavad Gita", default language English, **App**, **Free**,
then accept the declarations.

## 2. Set up your app (Dashboard → "Set up your app")
Answer each item from `listing.md` → "App content answers":
privacy policy, app access, ads (Yes), content rating, target audience (13+), news (No),
Data safety (copy the table), government (No), financial features (None), health (No), advertising ID (Yes).

## 3. Store listing (Grow → Store presence → Main store listing)
- Name, short description and full description: copy them from `listing.md`.
- App icon: `graphics/icon.png`. Feature graphic: `graphics/feature.png`.
- Phone screenshots: everything in `screenshots/`.
- Category: Books & Reference. Contact email and website: from `listing.md`.

## 4. Internal testing first
Test and release → Testing → Internal testing → Create new release.
- Play App Signing: accept "Use Google-generated key" (your file is the *upload* key).
- Upload `GitaReader-0.1.0-release.aab`. Release name `0.1.0 (1)`.
- Add testers (your email list) → Save → Review → Start rollout. Install from the tester link and check the app.

## 5. Closed test → production
New personal developer accounts need a closed test with at least 12 testers for 14 days before
production access. If Copper Leaf Studio already has production access (from Cozy Tent), skip that.
Then: Production → Create release → promote the tested AAB → countries → rollout.

## Every update afterwards
Bump `android.versionCode` in `app.json` (and `version` if it is user-visible), then:
```bash
cd ~/Desktop/"android apps"/gita-reader && export PATH="$HOME/.local/node/bin:$PATH" && npx expo prebuild --platform android --no-install && cd android && JAVA_HOME="$HOME/Library/Java/JavaVirtualMachines/jbr-21.0.11/Contents/Home" ./gradlew bundleRelease
```
The AAB is at `android/app/build/outputs/bundle/release/app-release.aab`.
