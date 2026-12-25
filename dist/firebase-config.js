// Firebase web app configuration is public application identification, not a
// service-account credential. Database rules and anonymous Auth protect writes.
// Set ?via=peer explicitly to use the separate WebRTC room transport.
export const PUBLIC_APP_URL = 'https://yeomt.github.io/christmas-town/';
export const BUILD_ID = '4.0.10';
export const PROTOCOL_VERSION = 4;
// Allow an initial SDK download and anonymous sign-in on congested mobile networks.
export const FIREBASE_JOIN_TIMEOUT_MS = 20_000;
// auto selects the LAN API for local addresses even if the hosted build has keys.
export const BACKEND = 'auto'; // auto | solo | firebase | server
export const firebaseConfig = Object.freeze({
  apiKey: 'AIzaSyCYBxBhAnGYo0SmfKPzroJP_uezzcNG1yA',
  authDomain: 'dsclimb100.firebaseapp.com',
  databaseURL: 'https://dsclimb100-default-rtdb.firebaseio.com',
  projectId: 'dsclimb100',
  storageBucket: 'dsclimb100.firebasestorage.app',
  messagingSenderId: '486789868942',
  appId: '1:486789868942:web:ba941c8f99f60fad7108df',
});

export function firebaseConfigured() {
  return ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'appId'].every(
    (field) => typeof firebaseConfig[field] === 'string' && firebaseConfig[field].trim(),
  );
}
