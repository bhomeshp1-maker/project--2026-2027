/**
 * BeSecure Cryptographic Engine
 * Client-Side Zero-Knowledge AES-256-GCM with PBKDF2 Key Derivation
 */

const CryptoEngine = (() => {
  const ALGORITHM = 'AES-GCM';
  const PBKDF2_ITERATIONS = 100000;
  const HASH_ALG = 'SHA-256';

  /**
   * Generates a cryptographically secure random salt/IV
   */
  function getRandomBytes(length) {
    const array = new Uint8Array(length);
    window.crypto.getRandomValues(array);
    return array;
  }

  /**
   * Converts Uint8Array to Base64 string
   */
  function uint8ToBase64(bytes) {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  /**
   * Converts Base64 string to Uint8Array
   */
  function base64ToUint8(base64) {
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Derives an AES-GCM 256-bit key from a plaintext passphrase using PBKDF2
   */
  async function deriveKey(passphrase, salt) {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt,
        iterations: PBKDF2_ITERATIONS,
        hash: HASH_ALG
      },
      keyMaterial,
      { name: ALGORITHM, length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypts plaintext message with passphrase (or auto-generated key)
   */
  async function encrypt(plaintext, passphrase) {
    const enc = new TextEncoder();
    const salt = getRandomBytes(16);
    const iv = getRandomBytes(12); // 96-bit IV recommended for AES-GCM

    const key = await deriveKey(passphrase, salt);
    const encryptedBuffer = await window.crypto.subtle.encrypt(
      {
        name: ALGORITHM,
        iv: iv
      },
      key,
      enc.encode(plaintext)
    );

    const ciphertextBytes = new Uint8Array(encryptedBuffer);

    // Compute SHA-256 audit fingerprint of the ciphertext
    const hashBuffer = await window.crypto.subtle.digest(HASH_ALG, ciphertextBytes);
    const hashHex = Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .substring(0, 16);

    return {
      ciphertext: uint8ToBase64(ciphertextBytes),
      salt: uint8ToBase64(salt),
      iv: uint8ToBase64(iv),
      fingerprint: `0x${hashHex.toUpperCase()}`
    };
  }

  /**
   * Decrypts ciphertext using passphrase
   */
  async function decrypt(payload, passphrase) {
    try {
      const ciphertext = base64ToUint8(payload.ciphertext);
      const salt = base64ToUint8(payload.salt);
      const iv = base64ToUint8(payload.iv);

      const key = await deriveKey(passphrase, salt);
      const decryptedBuffer = await window.crypto.subtle.decrypt(
        {
          name: ALGORITHM,
          iv: iv
        },
        key,
        ciphertext
      );

      const dec = new TextDecoder();
      return {
        success: true,
        plaintext: dec.decode(decryptedBuffer)
      };
    } catch (err) {
      // Decryption failure indicates wrong password or tampered ciphertext
      return {
        success: false,
        error: 'DECRYPTION_FAILED_WRONG_PASSPHRASE'
      };
    }
  }

  /**
   * Securely overwrites a memory buffer with zeroes
   */
  function zeroWipe(target) {
    if (target instanceof Uint8Array) {
      target.fill(0);
    }
  }

  return {
    encrypt,
    decrypt,
    zeroWipe,
    getRandomBytes
  };
})();
