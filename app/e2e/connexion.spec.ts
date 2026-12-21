import { expect, open, ready, test } from './support/fixtures.ts';

test('l’espace commerçant renvoie vers la connexion sans session', async ({ page }) => {
	await open(page, '/app');
	await expect(page).toHaveURL(/\/connexion$/);
	await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
});

test('inscription, puis connexion par le lien reçu', async ({ page }) => {
	const email = `nouveau-${Date.now()}@test.local`;
	await open(page, '/inscription');
	await page.getByLabel('Le nom de votre commerce').fill('Fromagerie du Test');
	await page.getByLabel('Votre prénom').fill('Camille');
	await page.getByLabel('Votre adresse email').fill(email);
	await page.getByRole('button', { name: 'Créer mon espace' }).click();

	await expect(page.getByRole('heading', { name: 'Regardez vos emails' })).toBeVisible();
	// En développement, le lien du mail est aussi affiché sur la page.
	await page.getByRole('link', { name: 'ouvrir le lien' }).click();
	await page.getByRole('button', { name: 'Ouvrir Arrivo' }).click();

	await expect(page.getByRole('heading', { name: 'Aujourd’hui', level: 1 })).toBeVisible();
	await expect(page.getByText('Rien de prévu aujourd’hui')).toBeVisible();
	await expect(page.getByText('Fromagerie du Test')).toBeVisible();
});

test('un lien de connexion ne sert qu’une fois', async ({ page }) => {
	await open(page, '/inscription');
	await page.getByLabel('Le nom de votre commerce').fill('Épicerie du Test');
	await page.getByLabel('Votre prénom').fill('Sam');
	await page.getByLabel('Votre adresse email').fill(`unique-${Date.now()}@test.local`);
	await page.getByRole('button', { name: 'Créer mon espace' }).click();
	const link = await page.getByRole('link', { name: 'ouvrir le lien' }).getAttribute('href');

	await open(page, link!);
	await page.getByRole('button', { name: 'Ouvrir Arrivo' }).click();
	await expect(page).toHaveURL(/\/app/);

	await page.context().clearCookies();
	await open(page, link!);
	await expect(page.getByRole('heading', { name: 'Ce lien ne fonctionne plus' })).toBeVisible();
});
