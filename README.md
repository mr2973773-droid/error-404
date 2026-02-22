# AI Rural Healthcare Assistant - MVP Deployment Guide

This is your 1-hour Hackathon MVP project. It uses standard HTML/CSS/JS and Firebase Firestore to keep things lightweight, static, and seamlessly deployable without a complex Node backend.

## 1. Firebase Setup

### Create Project & Firestore
1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and pick a name (e.g., `rural-health-mvp`).
3. Create the project (you can disable Google Analytics for this prototype).
4. On the left sidebar menu, go to **Build** -> **Firestore Database**.
5. Click **Create database** -> Choose **Start in test mode** -> Choose a nearby location.

### Update Security Rules (Crucial for Demo)
Test mode allows up to 30 days of read/write access. If you want to make it strictly "read-only" (better practice):
1. In Firestore Database, go to the **Rules** tab.
2. Update rules to exactly this:
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read: if true;
         allow write: if false;
       }
     }
   }
   ```
3. Click **Publish**.

### Add Sample Hospital Data
1. In Firestore Database, go to the **Data** tab.
2. Click **Start collection** -> Collection ID: `hospitals` -> Click **Next**.
3. For Document ID, click **Auto-ID**.
4. Add the following fields for your first hospital:
   - `name` (string): `Rural Health Center A`
   - `city` (string): `Nagpur`
   - `address` (string): `Main Road, Nagpur`
   - `phone` (string): `9876543210`
5. Click **Save**.
6. Repeat step 2 (Add Document) to add 2-3 more sample hospitals in various cities for your demo.

### Connect App to Firebase
1. Go to **Project Settings** (gear icon near the top left).
2. Under "Your apps", click the **Web `< >`** icon to register a web app.
3. Register app (e.g., `healthcare-web`). You do **not** need to set up Firebase Hosting.
4. It will show a `firebaseConfig` snippet. Copy the keys.
5. Open `firebase-config.js` in your local project folder and replace the placeholder `firebaseConfig` values with your real keys.

## 2. Local Testing
Since this app uses ES Modules (`type="module"` in `index.html`), opening `index.html` by double-clicking it may trigger browser CORS security blocks.
You must run a local web server to test it:
- **Using VS Code:** Install the "Live Server" extension, right-click `index.html`, and click "Open with Live Server".
- **Using Python:** Open terminal in your folder and run `python -m http.server 8000`, then browse to `http://localhost:8000`.

## 3. Host on Netlify
Netlify will host this static site in a few seconds.

1. Ensure your `firebase-config.js` has the correct API keys.
2. Go to [Netlify Drop](https://app.netlify.com/drop).
3. Drag and drop the folder containing these 5 files (`index.html`, `style.css`, `script.js`, `firebase-config.js`, `README.md`) into the target circle.
4. Your site will be deployed immediately! You'll get a public link to share for your hackathon presentation.

## Features Built
- **Rule-based Offline Logic:** Maps user keywords to a predefined illness matrix without hallucinating facts. Matches by substring for flexibility.
- **Firebase Lookup:** Simple filtering algorithm ensuring user's input city maps locally to your Firestore document structure seamlessly.
- **Responsive UI:** Custom CSS layout prioritizing clean margins, readable typography (Inter default fallback), and helpful UI feedback states (loaders, error styling). 
