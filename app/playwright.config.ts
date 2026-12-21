import { defineConfig } from '@playwright/test';
import { TEST_DATABASE_URL } from './e2e/support/env.ts';

/**
 * Parcours complets dans un vrai navigateur, sur une base à part (arrivo_test).
 * Le serveur de test tourne sur le port 5174, sans clé Brevo :
 * aucun SMS ni email ne part pendant les tests.
 * Navigateur : Chrome installé sur la machine (PW_CHANNEL=msedge pour Edge).
 */
const PORT = 5174;

export default defineConfig({
	testDir: 'e2e',
	globalSetup: './e2e/support/global-setup.ts',
	fullyParallel: true,
	workers: 2,
	retries: process.env.CI ? 1 : 0,
	// Le serveur de développement compile chaque page à sa première visite : on lui laisse le temps.
	expect: { timeout: 10_000 },
	timeout: 60_000,
	reporter: [['list'], ['html', { open: 'never', outputFolder: 'test-results/rapport' }]],
	outputDir: 'test-results/traces',
	use: {
		baseURL: `http://localhost:${PORT}`,
		channel: process.env.PW_CHANNEL ?? 'chrome',
		locale: 'fr-FR',
		timezoneId: 'Europe/Paris',
		trace: 'retain-on-failure'
	},
	webServer: {
		// --bypass-lock : permet de lancer les tests pendant que le serveur de développement tourne.
		command: `npx vite dev --port ${PORT} --strictPort --bypass-lock`,
		url: `http://localhost:${PORT}/connexion`,
		reuseExistingServer: false,
		timeout: 60_000,
		env: {
			DATABASE_URL: TEST_DATABASE_URL,
			APP_URL: `http://localhost:${PORT}`,
			BREVO_API_KEY: '',
			// Tous les tests viennent de la même adresse IP : sans ça, les limites anti-abus les bloquent.
			RATE_LIMIT: 'off'
		}
	}
});
