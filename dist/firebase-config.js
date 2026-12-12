// Firebase web app configuration is public application identification, not a
// service-account credential. Database rules and anonymous Auth protect writes.
// Leave empty to keep the static site's solo preview available until connected.
export const PUBLIC_APP_URL = 'https://yeomt.github.io/christmas-town/';
export const BUILD_ID = '3.1.0';
export const PROTOCOL_VERSION = 4;
// auto selects the LAN API for local addresses even if the hosted build has keys.
export const BACKEND = 'auto'; // auto | solo | firebase | server
export const firebaseConfig = Object.freeze({
  apiKey: '',
  authDomain: '',
  databaseURL: '',
  projectId: '',
  appId: '',
});

export function firebaseConfigured() {
  return ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'appId'].every(
    (field) => typeof firebaseConfig[field] === 'string' && firebaseConfig[field].trim(),
  );
}
