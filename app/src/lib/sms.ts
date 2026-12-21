/**
 * Numéros et texte des SMS. Sans dépendance : utilisé côté serveur et dans les formulaires.
 */

/**
 * Numéro de portable au format international sans « + » (« 33612345678 »), ou null.
 * Les numéros français sont acceptés sous toutes leurs formes courantes ; un numéro
 * étranger doit commencer par + ou 00. Les fixes français (01 à 05, 09) sont refusés :
 * ils ne reçoivent pas de SMS.
 */
export function mobileNumber(input: string): string | null {
	const raw = input.trim();
	if (!raw) return null;
	let digits = raw.replace(/[\s.\-()]/g, '');
	if (!/^\+?\d+$/.test(digits)) return null;
	if (digits.startsWith('+')) digits = digits.slice(1);
	else if (digits.startsWith('00')) digits = digits.slice(2);
	else if (/^0[1-9]\d{8}$/.test(digits)) digits = `33${digits.slice(1)}`;
	else return null;

	if (digits.startsWith('33')) {
		// 33 0 6… : le 0 national laissé par erreur après l'indicatif.
		if (/^330[67]\d{8}$/.test(digits)) digits = `33${digits.slice(3)}`;
		return /^33[67]\d{8}$/.test(digits) ? digits : null;
	}
	return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

// Alphabet GSM 03.38 (table de base) : un SMS qui n'utilise que ces caractères tient en
// 160 caractères ; un seul caractère hors de cette table le fait passer à 70.
const GSM7 = new Set(
	'@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà'
);
const REPLACEMENTS: Record<string, string> = {
	'’': "'", '‘': "'", '“': '"', '”': '"', '«': '"', '»': '"', '–': '-', '—': '-', '…': '...',
	'\u00a0': ' ', '\u202f': ' ', 'œ': 'oe', 'Œ': 'OE'
};

/** Texte ramené à l'alphabet GSM (accents retirés si besoin), pour rester à 160 caractères par SMS. */
export function gsmText(text: string): string {
	let out = '';
	// « guillemets français » : les espaces intérieures disparaissent avec eux.
	text = text.replace(/«[\s\u00a0\u202f]*/g, '"').replace(/[\s\u00a0\u202f]*»/g, '"');
	for (const ch of text) {
		if (GSM7.has(ch)) out += ch;
		else if (ch in REPLACEMENTS) out += REPLACEMENTS[ch];
		else {
			const plain = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
			out += [...plain].every((c) => GSM7.has(c)) ? plain : '?';
		}
	}
	return out;
}

/** Nombre de SMS facturés pour un texte déjà passé par gsmText (160, puis 153 par morceau). */
export function smsParts(text: string): number {
	return text.length <= 160 ? 1 : Math.ceil(text.length / 153);
}
