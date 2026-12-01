// Firebase web app configuration is public application identification, not a
// service-account credential. Database rules and anonymous Auth protect writes.
// Leave empty to keep the static site's solo preview available until connected.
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
