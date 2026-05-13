import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

import { doc, getDocFromServer } from "firebase/firestore";

const app = initializeApp(firebaseConfig);
// Using default database as it is more reliable for rule deployments in this environment
export const db = getFirestore(app, (firebaseConfig as any).firestoreDatabaseId);
export const auth = getAuth(app);
