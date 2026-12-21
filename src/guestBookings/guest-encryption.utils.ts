import {
    createCipheriv,
    createDecipheriv,
    randomBytes,
} from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';

// Retrieve and validate the encryption key.
function getEncryptionKey(): Buffer {
    const key = process.env.GUEST_BOOKING_ENCRYPTION_KEY;

    if (!key || !/^[a-fA-F0-9]{64}$/.test(key) || key.length !== 64) {
        throw new Error('Missing or invalid guest encryption key.');
    }

    return Buffer.from(key, 'hex');
}

// Encrypt guest information before storing it.
export function encryptGuestValue(value: string): string {
    const key = getEncryptionKey();
    const iv = randomBytes(12);

    const cipher = createCipheriv(ALGORITHM, key, iv, {
        authTagLength: 16,
    });

    const encrypted = Buffer.concat([
        cipher.update(value, 'utf8'),
        cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    return [
        'v1',
        iv.toString('hex'),
        authTag.toString('hex'),
        encrypted.toString('hex'),
    ].join(':');
}

// Decrypt guest information when retrieving it.
export function decryptGuestValue(value: string): string {
    const parts = value.split(':');

    const [version, iv, authTag, encrypted] = parts;

    if (
        parts.length !== 4 ||
        version !== 'v1' ||
        !/^[a-f0-9]{24}$/.test(iv) ||
        !/^[a-f0-9]{32}$/.test(authTag) ||
        !/^(?:[a-f0-9]{2})*$/.test(encrypted)
    ) {
        throw new Error('Invalid encrypted guest information.');
    }

    const decipher = createDecipheriv(
        ALGORITHM,
        getEncryptionKey(),
        Buffer.from(iv, 'hex'),
        { authTagLength: 16 },
    );

    decipher.setAuthTag(Buffer.from(authTag, 'hex'));

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encrypted, 'hex')),
        decipher.final(),
    ]);

    return decrypted.toString('utf8');
}