import { eq } from 'drizzle-orm';
import { deliveries } from '../src/lib/server/db/schema.ts';
import { createShop, db, expect, open, ready, test } from './support/fixtures.ts';

test('une tournée de bout en bout : envoi, départ, livraison, suivi client', async ({ page, context }) => {
	const shop = await createShop({ drivers: [{ name: 'Alice Martin', phone: '06 00 00 00 01' }] });
	const alice = shop.drivers[0];
	const [first, second] = await shop.addStops(alice.id, [
		{ name: 'Café Zêta', phone: '06 11 11 11 11' },
		{ name: 'Atelier Delta', phone: '06 22 22 22 22', note: 'Code porte 4512' },
		{ name: 'Pharmacie Êta', phone: null }
	]);
	await shop.login(context);

	// Le commerçant envoie la tournée : le lien s'affiche pour pouvoir le copier.
	await open(page, '/app');
	await page.getByRole('button', { name: 'Envoyer à Alice Martin' }).click();
	await expect(page.getByText('Lien envoyé par SMS à Alice Martin.')).toBeVisible();
	const link = await page.getByRole('textbox', { name: 'Lien de la tournée' }).inputValue();
	expect(link).toMatch(/^http:\/\/localhost:5174\/l\/[\w-]{43}$/);

	// La livreuse ouvre son lien, sur son téléphone.
	const driver = await context.newPage();
	await driver.setViewportSize({ width: 390, height: 844 });
	await open(driver, link);
	await expect(driver.getByText('3 arrêts aujourd’hui')).toBeVisible();
	await driver.getByRole('button', { name: 'Je pars' }).click();
	await expect(driver.getByRole('heading', { name: 'Café Zêta' })).toBeVisible();

	// Les clients qui ont un numéro sont prévenus, avec une heure d'arrivée.
	await expect
		.poll(async () => (await db.select().from(deliveries).where(eq(deliveries.id, second.id)))[0].notifiedAt)
		.not.toBeNull();

	// Le premier client suit sa livraison.
	const customer = await context.newPage();
	await open(customer, `/s/${first.trackingCode}`);
	await expect(customer.getByRole('heading', { level: 1 })).toHaveText(/Votre livraison arrive vers \d{1,2} h \d{2}/);
	await expect(customer.getByText('Vous êtes son prochain arrêt.')).toBeVisible();
	// Ni son nom ni son adresse ne sont sur la page publique.
	await expect(customer.getByText('Café Zêta')).toHaveCount(0);

	// Livré : le livreur passe à l'arrêt suivant.
	await driver.getByRole('button', { name: /C.est livré/ }).click();
	await expect(driver.getByRole('heading', { name: 'Livré chez Café Zêta' })).toBeVisible();
	await driver.getByRole('link', { name: /Arrêt suivant/ }).click();
	await ready(driver);
	await expect(driver.getByRole('heading', { name: 'Atelier Delta' })).toBeVisible();
	await expect(driver.getByText('Code porte 4512')).toBeVisible();

	await customer.reload();
	await ready(customer);
	await expect(customer.getByRole('heading', { level: 1 })).toHaveText(/Livrée à \d{1,2} h \d{2}/);

	// Le commerçant voit l'avancement.
	await page.reload();
	await ready(page);
	const round = page.getByRole('region', { name: 'Tournée de Alice Martin' });
	await expect(round.getByText(/1 sur 3 faites/)).toBeVisible();
	await expect(round.getByText('Livrée', { exact: true })).toBeVisible();
	await expect(round.getByText('En route', { exact: true })).toBeVisible();
});

test('le livreur signale une livraison impossible, puis annule son erreur', async ({ page, context }) => {
	const shop = await createShop({ drivers: [{ name: 'Alice Martin', phone: '06 00 00 00 01' }] });
	await shop.addStops(shop.drivers[0].id, [{ name: 'M. Absent' }, { name: 'Mme Présente' }]);
	await shop.login(context);

	await open(page, '/app');
	await page.getByRole('button', { name: 'Envoyer à Alice Martin' }).click();
	const link = await page.getByRole('textbox', { name: 'Lien de la tournée' }).inputValue();

	const driver = await context.newPage();
	await open(driver, link);
	await driver.getByRole('button', { name: 'Je pars' }).click();
	await driver.getByRole('button', { name: 'Je n’ai pas pu livrer' }).click();
	await driver.getByRole('button', { name: 'Personne sur place' }).click();
	await expect(driver.getByRole('heading', { name: 'Mme Présente' })).toBeVisible();

	await page.reload();
	await ready(page);
	const round = page.getByRole('region', { name: 'Tournée de Alice Martin' });
	await expect(round.getByText('Pas livrée', { exact: true })).toBeVisible();
	await expect(round.getByText('Personne sur place')).toBeVisible();
});
