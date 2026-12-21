import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';
import { createHash, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../../src/lib/server/db/schema.ts';
import { TEST_DATABASE_URL } from './env.ts';

const { businesses, users, drivers, rounds, deliveries, sessions } = schema;

export const db = drizzle(postgres(TEST_DATABASE_URL, { max: 2, onnotice: () => {} }), { schema });

const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const code = () => Array.from(randomBytes(10), (b) => ALPHABET[b % ALPHABET.length]).join('');

/** Jour au format AAAA-MM-JJ, à l'heure de Paris. */
export const parisDay = (offset = 0) =>
	new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date(Date.now() + offset * 86_400_000));

/** Départ des tournées des commerces de test : centre de Montpellier. */
export const DEPOT = { lat: 43.6115, lng: 3.88 };

export type StopInput = { name: string; address?: string; lat?: number | null; lng?: number | null; phone?: string | null; note?: string };

/** Un commerce de test, isolé des autres tests, avec son gérant (aussi livreur). */
export async function createShop(opts: { name?: string; drivers?: Array<{ name: string; phone?: string }> } = {}) {
	const tag = randomBytes(4).toString('hex');
	const [business] = await db
		.insert(businesses)
		.values({ name: opts.name ?? `Boutique ${tag}`, phone: '04 67 00 00 00', address: 'Place de la Comédie, 34000 Montpellier', ...DEPOT })
		.returning();
	const [user] = await db.insert(users).values({ businessId: business.id, email: `gerant-${tag}@test.local`, name: 'Romy' }).returning();
	const [owner] = await db.insert(drivers).values({ businessId: business.id, name: 'Romy', userId: user.id }).returning();
	const others = opts.drivers?.length
		? await db.insert(drivers).values(opts.drivers.map((d) => ({ businessId: business.id, name: d.name, phone: d.phone ?? null }))).returning()
		: [];

	/** Ajoute des livraisons, dans cet ordre, à la tournée d'un livreur pour un jour donné. */
	async function addStops(driverId: string, stops: StopInput[], day = parisDay()) {
		await db.insert(rounds).values({ businessId: business.id, day, driverId }).onConflictDoNothing();
		const [round] = (await db.select().from(rounds).where(eq(rounds.driverId, driverId))).filter((r) => r.day === day);
		const existing = await db.select().from(deliveries).where(eq(deliveries.roundId, round.id));
		return db
			.insert(deliveries)
			.values(
				stops.map((s, i) => ({
					businessId: business.id,
					roundId: round.id,
					position: existing.length + i + 1,
					customerName: s.name,
					address: s.address ?? `${i + 1} rue de Test, 34000 Montpellier`,
					lat: s.lat === undefined ? DEPOT.lat + 0.002 * (i + 1) : s.lat,
					lng: s.lng === undefined ? DEPOT.lng : s.lng,
					phone: s.phone === undefined ? `06 00 00 0${(i % 10)} 0${(i % 10)}` : s.phone,
					note: s.note ?? null,
					trackingCode: code()
				}))
			)
			.returning();
	}

	/** Connecte le navigateur en tant que gérant (cookie de session, sans passer par l'email). */
	async function login(context: BrowserContext) {
		const token = randomBytes(32).toString('base64url');
		await db.insert(sessions).values({ id: hash(token), userId: user.id, expiresAt: new Date(Date.now() + 86_400_000) });
		await context.addCookies([{ name: 'arrivo_session', value: token, domain: 'localhost', path: '/', httpOnly: true, sameSite: 'Lax' }]);
	}

	return { business, user, owner, drivers: others, addStops, login };
}

/**
 * Les services de l'IGN sont remplacés par des réponses fixes : les tests ne dépendent
 * pas du réseau, et l'adresse choisie dans les suggestions a toujours les mêmes coordonnées.
 */
async function offlineMaps(context: BrowserContext) {
	await context.route('https://data.geopf.fr/geocodage/**', (route) => {
		const q = new URL(route.request().url()).searchParams.get('q') ?? '';
		const label = `${q.replace(/,?\s*montpellier/i, '').trim()} 34000 Montpellier`;
		return route.fulfill({
			headers: { 'access-control-allow-origin': '*' },
			json: { features: [{ geometry: { coordinates: [3.877, 43.609] }, properties: { label } }] }
		});
	});
	await context.route('https://data.geopf.fr/wmts**', (route) =>
		route.fulfill({
			headers: { 'access-control-allow-origin': '*' },
			contentType: 'image/png',
			body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')
		})
	);
}

/** Attend que la page soit interactive (voir src/routes/+layout.svelte). */
export async function ready(page: Page) {
	await page.locator('html[data-ready]').waitFor({ state: 'attached' });
}

/** Ouvre une adresse et attend que la page soit interactive. */
export async function open(page: Page, url: string) {
	const res = await page.goto(url);
	await ready(page);
	return res;
}

export const test = base.extend<{ ignOffline: void }>({
	ignOffline: [
		async ({ context }, use) => {
			await offlineMaps(context);
			await use();
		},
		{ auto: true }
	]
});

export { expect };
