// Host and portable builds share the exact same image keys.
export const asset = (key) => globalThis.townAssets?.[key] ?? key;
