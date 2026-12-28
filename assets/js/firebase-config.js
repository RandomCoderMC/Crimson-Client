/* ==========================================================================
   Crimson Client — Firebase web config for the reviews sign-in backend
   ==========================================================================

   This is the ONLY file that needs editing to turn on GitHub sign-in
   for reviews. See FIREBASE-SETUP.md in the repo root for the full
   console walkthrough.

   Until a real config is pasted in below, CRIMSON_FIREBASE_CONFIG stays
   null and the reviews section behaves exactly as before: reviews are
   submitted and displayed through GitHub Issues, and the sign-in panel
   stays hidden. Nothing breaks with the config missing.

   The values below are NOT secrets — a Firebase web apiKey is a public
   project identifier, and access is controlled by the Firestore security
   rules (see FIREBASE-SETUP.md), not by hiding this object. Never put a
   private key / service-account JSON here.

   To enable sign-in, replace `null` with the config object from
   Firebase console → Project settings → General → Your apps → Web app:

   window.CRIMSON_FIREBASE_CONFIG = {
     apiKey: "AIza...",
     authDomain: "<project-id>.firebaseapp.com",
     projectId: "<project-id>",
     appId: "1:...:web:..."
     // storageBucket / messagingSenderId are optional for reviews.
   };
   ========================================================================== */
window.CRIMSON_FIREBASE_CONFIG = {
  apiKey: "AIzaSyBSPK7cbIHHLeTLMKjuMX1B0HDxElXhnDU",
  authDomain: "crimson-client.firebaseapp.com",
  projectId: "crimson-client",
  storageBucket: "crimson-client.firebasestorage.app",
  messagingSenderId: "480800860204",
  appId: "1:480800860204:web:21455bf67cbcd57b728989",
  measurementId: "G-W3PHXK7E6V"
};
