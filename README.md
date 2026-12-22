# MC one four zero — starter project

This is a **starter**, not a finished production calling service. It includes a simple responsive UI, username/password registration (implemented through Firebase Auth using a generated internal email alias), admin approval, one-to-admin text message writes, and call-request permission checks.

## Important limitations
- Voice/video call request buttons are included, but actual WebRTC audio/video negotiation is **not implemented yet**. A real calling feature needs offer/answer + ICE candidate signaling, TURN relay configuration, permission handling, and testing across networks.
- DP upload and read-receipt ticks are not implemented in this first starter.
- Username aliases are not email addresses and users cannot use password reset by email. Add a secure recovery method before public launch.
- Do not publish this project until Firestore rules and admin identity are configured and tested. Never share your admin password or Firebase secret keys.

## Setup
1. Create a Firebase project at https://console.firebase.google.com/
2. Add a Web App and copy its Firebase config into `app.js`.
3. Enable Authentication → Email/Password.
4. Create the admin account manually in Firebase Authentication using a username alias such as `admin@mc140.invalid`. Copy its UID into `ADMIN_UID` in `app.js`.
5. Create Firestore Database.
6. Replace every `PASTE_ADMIN_UID` in `firestore.rules` with the same admin UID, then publish the rules.
7. Upload `index.html`, `style.css`, and `app.js` to a static host that supports ES modules (Firebase Hosting is a good option).

## First admin use
Sign in using the admin account created in Firebase Authentication. New users register from the Register tab and remain pending until the admin approves them.

## Before real launch
Implement secure DP storage with admin-only read rules, full WebRTC signaling and TURN, message read receipts, push notifications, rate limits, abuse reporting, and account recovery. Test Firestore rules using the Firebase Emulator Suite.
