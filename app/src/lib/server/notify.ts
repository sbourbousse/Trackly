import { BREVO_API_KEY, EMAIL_FROM, SMS_SENDER } from '$app/env/private';
import { gsmText, mobileNumber } from '#lib/sms.ts';

/** « Arrivo <connexion@arrivo.pro> » → { name, email } */
function parseSender(from: string) {
	const match = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
	return match ? { name: match[1] || 'Arrivo', email: match[2] } : { name: 'Arrivo', email: from.trim() };
}

/** Envoie un email texte via Brevo, ou l'écrit dans la console s'il n'y a pas de clé. */
export async function sendEmail(to: string, subject: string, text: string): Promise<void> {
	if (!BREVO_API_KEY) {
		console.info(`\n[email simulé] à ${to}\n${subject}\n${text}\n`);
		return;
	}
	const res = await fetch('https://api.brevo.com/v3/smtp/email', {
		method: 'POST',
		headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
		body: JSON.stringify({ sender: parseSender(EMAIL_FROM), to: [{ email: to }], subject, textContent: text }),
		signal: AbortSignal.timeout(8000)
	});
	if (res.status !== 201) throw new Error(`Brevo a refusé l'email (${res.status}) : ${await res.text()}`);
}

/**
 * Envoie un SMS transactionnel via Brevo (ou l'écrit dans la console sans clé).
 * Ne lève jamais d'erreur : un SMS raté ne doit pas bloquer une tournée. Renvoie true si
 * le SMS est parti (ou simulé), false sinon ; l'appelant peut réessayer plus tard.
 */
export async function sendSms(to: string, text: string): Promise<boolean> {
	const recipient = mobileNumber(to);
	if (!recipient) {
		console.warn(`[SMS] numéro inutilisable, SMS non envoyé : ${to}`);
		return false;
	}
	const content = gsmText(text);
	if (!BREVO_API_KEY) {
		console.info(`\n[SMS simulé] à ${recipient}\n${content}\n`);
		return true;
	}
	try {
		const res = await fetch('https://api.brevo.com/v3/transactionalSMS/send', {
			method: 'POST',
			headers: { 'api-key': BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
			// Pas de mention STOP : Brevo la ferait passer en SMS marketing.
			body: JSON.stringify({ sender: SMS_SENDER, recipient, content, type: 'transactional', unicodeEnabled: false }),
			signal: AbortSignal.timeout(8000)
		});
		if (res.status === 201) return true;
		console.error(`[SMS] Brevo a refusé le SMS (${res.status}) : ${await res.text()}`);
	} catch (err) {
		console.error('[SMS] Brevo injoignable :', err);
	}
	return false;
}
