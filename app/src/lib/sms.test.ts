import { describe, expect, it } from 'vitest';
import { gsmText, mobileNumber, smsParts } from './sms.ts';

describe('mobileNumber', () => {
	it.each([
		['06 12 34 56 78', '33612345678'],
		['07.12.34.56.78', '33712345678'],
		['0612345678', '33612345678'],
		['+33 6 12 34 56 78', '33612345678'],
		['+33 (0)6 12 34 56 78', '33612345678'],
		['0033612345678', '33612345678'],
		['+32 470 12 34 56', '32470123456']
	])('accepte %s', (input, expected) => {
		expect(mobileNumber(input)).toBe(expected);
	});

	it.each(['', '04 67 12 34 56', '01 23 45 67 89', '06 12 34 56', 'pas un numéro', '612345678', '+33 4 67 12 34 56'])(
		'refuse « %s » (vide, fixe, trop court ou mal écrit)',
		(input) => {
			expect(mobileNumber(input)).toBeNull();
		}
	);
});

describe('gsmText', () => {
	it('garde les accents de l’alphabet GSM', () => {
		expect(gsmText('Livrée à 9 h, où ? é è ù à')).toBe('Livrée à 9 h, où ? é è ù à');
	});

	it('retire les caractères qui feraient passer le SMS en Unicode', () => {
		expect(gsmText('Fenêtre ç’est « l’œuvre » — fin…')).toBe('Fenetre c\'est "l\'oeuvre" - fin...');
	});

	it('remplace par ? ce qui ne peut pas être converti', () => {
		expect(gsmText('Café 🚚')).toBe('Café ?');
	});
});

describe('smsParts', () => {
	it('compte 1 SMS jusqu’à 160 caractères, puis des morceaux de 153', () => {
		expect(smsParts('a'.repeat(160))).toBe(1);
		expect(smsParts('a'.repeat(161))).toBe(2);
		expect(smsParts('a'.repeat(306))).toBe(2);
		expect(smsParts('a'.repeat(307))).toBe(3);
	});

	it('tient en un SMS pour le message type au client', () => {
		const text = gsmText(
			'Boulangerie Saint-Honoré : votre livraison arrive vers 10 h 45. Suivez-la : https://arrivo.pro/s/ABCDEFGH23'
		);
		expect(smsParts(text)).toBe(1);
	});
});
