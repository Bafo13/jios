# JIOS Deployment & Soft Launch Runbook

This guide covers everything needed to take JIOS from local development to the iOS App Store, Google Play Store, and manage live Over-The-Air (OTA) updates during the 2-week soft launch.

## 1. Prerequisites
Ensure you have the following accounts active and verified:
1. **Expo (EAS):** [expo.dev](https://expo.dev)
2. **Apple Developer Program:** For iOS App Store & TestFlight.
3. **Google Play Console:** For Android deployments.
4. **Sentry:** For crash reporting.

## 2. Environment Setup (`.env`)
Before building, ensure your local `.env` has the production variables:
```
EXPO_PUBLIC_SUPABASE_URL=https://<production-id>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<production-anon-key>
EXPO_PUBLIC_SENTRY_DSN=<your-sentry-dsn>
```

## 3. Building the Binaries
We use Expo Application Services (EAS) to build the standalone apps in the cloud.

### Build Android (AAB)
```bash
eas build --platform android --profile production
```
This generates an `.aab` file optimized for the Play Store. Follow the terminal prompts to generate your Android Keystore.

### Build iOS (IPA)
```bash
eas build --platform ios --profile production
```
Follow the prompts to log into your Apple Developer account and auto-generate the distribution certificates and provisioning profiles.

## 4. Submitting to App Stores
Once the builds complete, you can auto-submit them using EAS Submit.

**Android (Google Play Console):**
```bash
eas submit -p android --latest
```
*(Note: For the very first submission, you must manually upload the .aab via the Google Play Console web interface. Subsequent updates can use EAS Submit).*

**iOS (TestFlight / App Store):**
```bash
eas submit -p ios --latest
```

## 5. Soft Launch & OTA Updates (Expo Updates)
During the 2-week soft launch, you will likely discover minor UI bugs or logic flaws. **You do not need to submit a new binary to the App Stores.**

Instead, you can push "Over The Air" (OTA) updates instantly to users.

### How to push a Hotfix
1. Fix the bug in your code.
2. Run the update command:
```bash
eas update --branch production --message "Fixed snag submission bug"
```
3. The next time users open JIOS, it will silently download the patch and apply it.

> [!WARNING]
> You **cannot** push OTA updates if you add new native modules (e.g., a new native camera library, bluetooth, etc). Native changes require a full `eas build` and App Store review. For purely JS/TS/UI changes, OTA updates are safe.

## 6. Monitoring (Sentry)
- Monitor the Sentry dashboard daily during the soft launch.
- JIOS is configured to automatically capture uncaught exceptions and promise rejections.
- Ensure source maps are correctly uploaded during the EAS build process so stack traces point to actual TypeScript lines.
