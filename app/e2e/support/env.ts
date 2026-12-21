/** Base de test, dans le même conteneur que la base de développement (npm run db:start). */
export const TEST_DATABASE_URL =
	process.env.TEST_DATABASE_URL ?? 'postgres://arrivo:arrivo@localhost:5433/arrivo_test';
