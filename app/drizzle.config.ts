import { defineConfig } from 'drizzle-kit';

// En local, lit app/.env. En production, DATABASE_URL vient de l'environnement.
try {
	process.loadEnvFile('.env');
} catch {
	// pas de fichier .env : rien à charger
}

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	out: './drizzle',
	dialect: 'postgresql',
	dbCredentials: { url: process.env.DATABASE_URL },
	verbose: true,
	strict: true
});
