import { defineEnvVars } from '@sveltejs/kit/env';

const optional = (value: string | undefined) => (value ? value : undefined);

export const variables = defineEnvVars({
	DATABASE_URL: { description: 'Chaîne de connexion Postgres.' },
	APP_URL: {
		description: "Adresse publique de l'application, utilisée dans les liens envoyés par email et SMS.",
		schema: (value) => (value || 'http://localhost:5173').replace(/\/$/, '')
	},
	BREVO_API_KEY: {
		description: 'Clé API Brevo (SMS et emails). Sans clé, SMS et emails sont écrits dans la console du serveur.',
		schema: optional
	},
	SMS_SENDER: {
		description: 'Nom d’expéditeur des SMS (11 caractères au plus, lettres et chiffres).',
		schema: (value) => (value || 'Arrivo').slice(0, 11)
	},
	RATE_LIMIT: {
		description: "« off » coupe les limites de débit. Uniquement pour le serveur des tests automatisés.",
		schema: (value) => (value === 'off' ? 'off' : 'on')
	},
	EMAIL_FROM: {
		description: 'Expéditeur des emails, « Nom <adresse> ». L’adresse doit être validée dans Brevo.',
		schema: (value) => value || 'Arrivo <connexion@arrivo.pro>'
	}
});
