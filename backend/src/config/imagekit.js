import ImageKit from '@imagekit/nodejs';

let cachedClient = null;
let cachedPrivateKey = '';

export function getImageKitConfig() {
  const publicKey = String(process.env.IMAGEKIT_PUBLIC_KEY || '').trim();
  const privateKey = String(process.env.IMAGEKIT_PRIVATE_KEY || '').trim();
  const urlEndpoint = String(process.env.IMAGEKIT_URL_ENDPOINT || '').trim().replace(/\/$/, '');

  return {
    publicKey,
    privateKey,
    urlEndpoint,
    configured: Boolean(publicKey && privateKey && urlEndpoint),
  };
}

export function isImageKitConfigured() {
  return getImageKitConfig().configured;
}

export function getImageKitClient() {
  const { privateKey, configured } = getImageKitConfig();
  if (!configured) {
    return null;
  }
  if (!cachedClient || cachedPrivateKey !== privateKey) {
    cachedClient = new ImageKit({ privateKey });
    cachedPrivateKey = privateKey;
  }
  return cachedClient;
}
