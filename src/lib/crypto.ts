function base64(bytes: ArrayBuffer | Uint8Array) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}
function bytes(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}
export async function createIdentity() {
  const pair = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    false,
    ["deriveBits"],
  );
  return {
    privateKey: pair.privateKey,
    pub: base64(await crypto.subtle.exportKey("raw", pair.publicKey)),
  };
}
export async function sharedKey(
  privateKey: CryptoKey,
  peer: string,
  room: string,
) {
  const publicKey = await crypto.subtle.importKey(
    "raw",
    bytes(peer),
    { name: "ECDH", namedCurve: "P-256" },
    false,
    [],
  );
  const secret = await crypto.subtle.deriveBits(
    { name: "ECDH", public: publicKey },
    privateKey,
    256,
  );
  const material = await crypto.subtle.importKey("raw", secret, "HKDF", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new TextEncoder().encode(room),
      info: new TextEncoder().encode("anonify-chat-v1"),
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function fingerprint(a: string, b: string, room: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode([a, b].sort().join(":") + ":" + room),
  );
  return Array.from(new Uint8Array(hash).slice(0, 12), (b) =>
    b.toString(16).padStart(2, "0"),
  )
    .join("")
    .match(/.{4}/g)!
    .join(" ");
}
export async function encrypt(key: CryptoKey, value: unknown, room: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(room) },
    key,
    new TextEncoder().encode(JSON.stringify(value)),
  );
  return { iv: base64(iv), data: base64(data) };
}
export async function decrypt(
  key: CryptoKey,
  value: { iv: string; data: string },
  room: string,
) {
  return JSON.parse(
    new TextDecoder().decode(
      await crypto.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: bytes(value.iv),
          additionalData: new TextEncoder().encode(room),
        },
        key,
        bytes(value.data),
      ),
    ),
  );
}
