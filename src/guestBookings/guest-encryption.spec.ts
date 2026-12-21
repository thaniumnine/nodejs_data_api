import { decryptGuestValue, encryptGuestValue } from "./guest-encryption.utils";

// npm test -- --runInBand guest-encryption

describe('Guest encryption', () => {
    const originalKey =
        process.env.GUEST_BOOKING_ENCRYPTION_KEY;

    beforeEach(() => {
        // Test key only.
        process.env.GUEST_BOOKING_ENCRYPTION_KEY =
            '11'.repeat(32);
    });

    afterEach(() => {
        if (originalKey === undefined) {
            delete process.env.GUEST_BOOKING_ENCRYPTION_KEY;
        } else {
            process.env.GUEST_BOOKING_ENCRYPTION_KEY =
                originalKey;
        }
    });

    it('encrypts and decrypts a guest name', () => {
        const name = 'James Smith';
        const encrypted = encryptGuestValue(name);

        expect(encrypted).not.toContain(name);
        expect(decryptGuestValue(encrypted)).toBe(name);
    });

    it('encrypts and decrypts an email address', () => {
        const email = 'james@example.com';

        expect(
            decryptGuestValue(encryptGuestValue(email))
        ).toBe(email);
    });

    it('supports international characters', () => {
        const name = 'Zoë García';

        expect(
            decryptGuestValue(encryptGuestValue(name))
        ).toBe(name);
    });

    it('produces different encrypted values', () => {
        const name = 'James Smith';

        expect(encryptGuestValue(name))
            .not.toBe(encryptGuestValue(name));
    });

    it('rejects an incorrect encryption key', () => {
        const encrypted = encryptGuestValue('James Smith');

        process.env.GUEST_BOOKING_ENCRYPTION_KEY =
            '22'.repeat(32);

        expect(() => decryptGuestValue(encrypted))
            .toThrow();
    });

    it('rejects modified encrypted information', () => {
        const encrypted = encryptGuestValue('James Smith');

        const modified = encrypted.slice(0, -1) +
            (encrypted.endsWith('0') ? '1' : '0');

        expect(() => decryptGuestValue(modified))
            .toThrow();
    });

    it('rejects a missing encryption key', () => {
        delete process.env.GUEST_BOOKING_ENCRYPTION_KEY;

        expect(() => encryptGuestValue('James Smith'))
            .toThrow();
    });
});