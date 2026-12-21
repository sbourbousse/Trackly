import { createShop, expect, open, ready, test } from './support/fixtures.ts';

test('ajouter une livraison avec une adresse suggérée', async ({ page, context }) => {
	const shop = await createShop();
	await shop.login(context);

	await open(page, '/app');
	await page.getByRole('link', { name: 'Ajouter une livraison' }).first().click();
	await ready(page);
	await page.getByLabel('Pour qui ?').fill('Mme Dupuis');
	await page.getByRole('combobox', { name: 'À quelle adresse ?' }).fill('10 rue de la Loge, Montpellier');
	await page.getByRole('option', { name: '10 rue de la Loge 34000 Montpellier' }).click();
	await page.getByLabel(/Son numéro/).fill('06 12 34 56 78');
	await page.getByLabel(/Un mot pour le livreur/).fill('Sonner deux fois');
	await page.getByRole('button', { name: 'Ajouter', exact: true }).click();

	await expect(page).toHaveURL(/\/app\?jour=/);
	const round = page.getByRole('region', { name: 'Tournée de Romy' });
	await expect(round.getByRole('link', { name: /Mme Dupuis/ })).toBeVisible();
	await expect(round.getByText('10 rue de la Loge 34000 Montpellier')).toBeVisible();
	await expect(round.getByText('Sonner deux fois')).toBeVisible();
	await expect(round.getByText('Pas encore envoyée')).toBeVisible();
});

test('« Ajouter et en saisir une autre » vide le formulaire mais garde le jour', async ({ page, context }) => {
	const shop = await createShop();
	await shop.login(context);

	await open(page, '/app/ajouter');
	await page.getByRole('button', { name: 'Demain' }).click();
	await page.getByLabel('Pour qui ?').fill('M. Premier');
	await page.getByRole('combobox', { name: 'À quelle adresse ?' }).fill('3 rue Foch');
	await page.getByRole('option').first().click();
	await page.getByRole('button', { name: 'Ajouter et en saisir une autre' }).click();

	await expect(page.getByRole('status')).toContainText('M. Premier est ajouté');
	await expect(page.getByLabel('Pour qui ?')).toHaveValue('');
	await expect(page.getByRole('button', { name: 'Demain' })).toHaveAttribute('aria-pressed', 'true');
});

test('un numéro fixe est refusé : il ne reçoit pas de SMS', async ({ page, context }) => {
	const shop = await createShop();
	await shop.login(context);

	await open(page, '/app/ajouter');
	await page.getByLabel('Pour qui ?').fill('Cabinet Durand');
	await page.getByRole('combobox', { name: 'À quelle adresse ?' }).fill('5 rue de Verdun');
	await page.getByRole('option').first().click();
	await page.getByLabel(/Son numéro/).fill('04 67 12 34 56');
	await page.getByRole('button', { name: 'Ajouter', exact: true }).click();

	await expect(page.getByRole('alert')).toContainText('Ce numéro ne peut pas recevoir de SMS');
	// Ce qui a été tapé est conservé.
	await expect(page.getByLabel('Pour qui ?')).toHaveValue('Cabinet Durand');
});

test('modifier une livraison pour la confier à un autre livreur', async ({ page, context }) => {
	const shop = await createShop({ drivers: [{ name: 'Alice Martin', phone: '06 00 00 00 01' }] });
	await shop.addStops(shop.owner.id, [{ name: 'Hôtel Alpha' }, { name: 'M. Lefèvre' }]);
	await shop.login(context);

	await open(page, '/app');
	await page.getByRole('link', { name: /M\. Lefèvre/ }).click();
	await expect(page.getByRole('heading', { name: 'Modifier la livraison' })).toBeVisible();
	await expect(page.getByLabel('Pour qui ?')).toHaveValue('M. Lefèvre');
	await page.getByRole('button', { name: 'Alice Martin' }).click();
	await page.getByRole('button', { name: 'Enregistrer' }).click();

	await expect(page.getByRole('region', { name: 'Tournée de Alice Martin' }).getByRole('link', { name: /M\. Lefèvre/ })).toBeVisible();
	await expect(page.getByRole('region', { name: 'Tournée de Romy' }).getByRole('link', { name: /M\. Lefèvre/ })).toHaveCount(0);
});

test('remettre une tournée dans le bon ordre', async ({ page, context }) => {
	const shop = await createShop();
	// Quatre arrêts sur une ligne qui part du dépôt, saisis dans le désordre.
	const at = (k: number) => ({ lat: 43.6115, lng: 3.88 + k * 0.004 });
	await shop.addStops(shop.owner.id, [
		{ name: 'Arrêt C', ...at(3) },
		{ name: 'Arrêt A', ...at(1) },
		{ name: 'Arrêt D', ...at(4) },
		{ name: 'Arrêt B', ...at(2) }
	]);
	await shop.login(context);

	await open(page, '/app');
	await page.getByRole('button', { name: 'Remettre dans le bon ordre' }).click();
	await expect(page.getByRole('status')).toContainText('km de moins');

	const names = page.getByRole('region', { name: 'Tournée de Romy' }).getByRole('link', { name: /Arrêt/ });
	await expect(names).toHaveText(['Arrêt A', 'Arrêt B', 'Arrêt C', 'Arrêt D']);
});

test('un commerçant ne voit jamais les livraisons d’un autre', async ({ page, context }) => {
	const other = await createShop({ name: 'Concurrent' });
	const [secret] = await other.addStops(other.owner.id, [{ name: 'Client secret' }]);
	const shop = await createShop();
	await shop.login(context);

	await open(page, '/app');
	await expect(page.getByText('Client secret')).toHaveCount(0);

	const res = await open(page, `/app/livraison/${secret.id}`);
	expect(res?.status()).toBe(404);
	await expect(page.getByText('Client secret')).toHaveCount(0);
});
