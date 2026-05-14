import { initializeApp, getApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

function initializeFirebase() {
  try {
    if (getApps().length > 0) return getApp();
    return initializeApp(firebaseConfig);
  } catch (err) {
    console.error("Firebase initialization failed:", err);
    // Return a dummy app or let it fail, but we've logged it
    return initializeApp(firebaseConfig);
  }
}

const app = initializeFirebase();
// Using default database as it is more reliable for rule deployments in this environment
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);
export const auth = getAuth(app);
