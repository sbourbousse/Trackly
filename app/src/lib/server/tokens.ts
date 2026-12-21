import { createHash, randomBytes, randomInt } from 'node:crypto';

/** Jeton secret à mettre dans un lien ou un cookie. On n'enregistre que son empreinte. */
export function newToken(): string {
	return randomBytes(32).toString('base64url');
}

export function hashToken(token: string): string {
	return createHash('sha256').update(token).digest('hex');
}

// Sans 0/O, 1/I/L : lisible dans un SMS.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

/** Code court de la page de suivi publique : 10 caractères, environ 50 bits. */
export function newTrackingCode(length = 10): string {
	let code = '';
	for (let i = 0; i < length; i++) code += ALPHABET[randomInt(ALPHABET.length)];
	return code;
}
