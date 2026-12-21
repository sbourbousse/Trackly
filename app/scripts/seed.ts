/**
 * Données de démonstration : une boulangerie à Montpellier, deux livreurs, sept livraisons aujourd'hui.
 * Usage : npm run db:seed (efface et recrée le compte SEED_EMAIL).
 */
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { drizzle } from 'drizzle-orm/postgres-js';
import { eq } from 'drizzle-orm';
import postgres from 'postgres';
import * as schema from '../src/lib/server/db/schema.ts';

const { businesses, users, drivers, rounds, deliveries, loginTokens } = schema;

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
const email = (process.env.SEED_EMAIL || 'demo@arrivo.local').toLowerCase();
const appUrl = (process.env.APP_URL || 'http://localhost:5173').replace(/\/$/, '');

const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema });

const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const code = () => Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date());

const [existing] = await db.select().from(users).where(eq(users.email, email));
if (existing) await db.delete(businesses).where(eq(businesses.id, existing.businessId));

const [business] = await db
	.insert(businesses)
	.values({
		name: 'Boulangerie Romy',
		phone: '04 67 00 00 00',
		address: "12 rue de l'Aiguillerie, 34000 Montpellier",
		lat: 43.6115,
		lng: 3.88
	})
	.returning();

const [user] = await db.insert(users).values({ businessId: business.id, email, name: 'Romy' }).returning();

const [me, alice] = await db
	.insert(drivers)
	.values([
		{ businessId: business.id, name: 'Romy', userId: user.id },
		{ businessId: business.id, name: 'Alice Martin', phone: '06 00 00 00 01' }
	])
	.returning();

const [aliceRound, myRound] = await db
	.insert(rounds)
	.values([
		{ businessId: business.id, day: today, driverId: alice.id },
		{ businessId: business.id, day: today, driverId: me.id }
	])
	.returning();

type Stop = [string, string, number, number, string | null, string | null];
const stops = (roundId: string, list: Stop[]) =>
	list.map(([customerName, address, lat, lng, phone, note], i) => ({
		businessId: business.id,
		roundId,
		position: i + 1,
		customerName,
		address,
		lat,
		lng,
		phone,
		note,
		trackingCode: code()
	}));

await db.insert(deliveries).values([
	...stops(aliceRound.id, [
		['Café Zêta', '3 rue de la Loge, 34000 Montpellier', 43.6098, 3.877, '06 00 00 00 11', null],
		["Atelier Delta", "42 rue de l'Université, 34000 Montpellier", 43.6137, 3.878, '06 00 00 00 12', null],
		['Mme Garcia', '25 rue Foch, 34000 Montpellier', 43.6105, 3.873, '06 00 00 00 13', 'Code porte 4512, 2e étage'],
		['Librairie Epsilon', '15 boulevard Louis Blanc, 34000 Montpellier', 43.616, 3.883, '06 00 00 00 14', null],
		['Pharmacie Êta', '67 avenue de Toulouse, 34070 Montpellier', 43.596, 3.864, '06 00 00 00 15', null]
	]),
	...stops(myRound.id, [
		['M. Lefèvre', '8 avenue de la Liberté, 34000 Montpellier', 43.604, 3.896, null, null],
		['Hôtel Alpha', '1 place de la Comédie, 34000 Montpellier', 43.60828, 3.878782, '06 00 00 00 17', 'Avant 13 h si possible']
	])
]);

const token = randomBytes(32).toString('base64url');
await db.insert(loginTokens).values({
	tokenHash: createHash('sha256').update(token).digest('hex'),
	userId: user.id,
	expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
});

console.log(`Démo prête pour ${email} (${today}).`);
console.log(`Lien de connexion, valable 24 h : ${appUrl}/connexion/${token}`);
await client.end();
