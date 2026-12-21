import { defineConfig } from 'vitest/config';

// Tests unitaires des fonctions sans base ni SvelteKit (calculs, formats).
// Les parcours complets sont testés par Playwright, dans e2e/.
export default defineConfig({
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node'
	}
});
