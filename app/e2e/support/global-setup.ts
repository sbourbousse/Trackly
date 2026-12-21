import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { TEST_DATABASE_URL } from './env.ts';

/** Crée la base de test si besoin, la met au dernier schéma et la vide. */
export default async function globalSetup() {
	const url = new URL(TEST_DATABASE_URL);
	const name = url.pathname.slice(1);
	if (!/^[a-z_]*test[a-z_]*$/.test(name)) throw new Error(`Refus de vider « ${name} » : le nom d'une base de test doit contenir « test ».`);

	const admin = postgres({ ...parse(url), database: 'postgres', max: 1, onnotice: () => {} });
	const [found] = await admin`select 1 from pg_database where datname = ${name}`;
	if (!found) await admin.unsafe(`create database "${name}"`);
	await admin.end();

	const client = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => {} });
	await migrate(drizzle(client), { migrationsFolder: './drizzle' });
	await client`truncate businesses, users, login_tokens, sessions, drivers, rounds, deliveries restart identity cascade`;
	await client.end();
}

function parse(url: URL) {
	return { host: url.hostname, port: Number(url.port || 5432), user: decodeURIComponent(url.username), password: decodeURIComponent(url.password) };
}
