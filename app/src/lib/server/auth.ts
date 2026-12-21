import { and, eq, gt, isNull } from 'drizzle-orm';
import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/env';
import { APP_URL } from '$app/env/private';
import { db } from './db';
import { businesses, loginTokens, sessions, users } from './db/schema';
import { hashToken, newToken } from './tokens';

export const SESSION_COOKIE = 'arrivo_session';
const DAY = 24 * 60 * 60 * 1000;
const SESSION_LENGTH = 30 * DAY;
const LOGIN_LINK_LENGTH = 20 * 60 * 1000;

export type SessionUser = { id: string; email: string; name: string; businessId: string };
export type SessionBusiness = { id: string; name: string };

export async function createSession(userId: string) {
	const token = newToken();
	const expiresAt = new Date(Date.now() + SESSION_LENGTH);
	await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
	return { token, expiresAt };
}

export function setSessionCookie(cookies: Cookies, token: string, expiresAt: Date) {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		expires: expiresAt
	});
}

export function clearSessionCookie(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

/** Renvoie l'utilisateur de la session, ou null. Prolonge la session à mi-parcours. */
export async function validateSession(token: string) {
	const id = hashToken(token);
	const [row] = await db
		.select({
			expiresAt: sessions.expiresAt,
			user: { id: users.id, email: users.email, name: users.name, businessId: users.businessId },
			business: { id: businesses.id, name: businesses.name }
		})
		.from(sessions)
		.innerJoin(users, eq(users.id, sessions.userId))
		.innerJoin(businesses, eq(businesses.id, users.businessId))
		.where(eq(sessions.id, id));

	if (!row) return null;
	if (row.expiresAt.getTime() <= Date.now()) {
		await db.delete(sessions).where(eq(sessions.id, id));
		return null;
	}

	let expiresAt = row.expiresAt;
	if (expiresAt.getTime() - Date.now() < SESSION_LENGTH / 2) {
		expiresAt = new Date(Date.now() + SESSION_LENGTH);
		await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, id));
	}
	return { user: row.user as SessionUser, business: row.business as SessionBusiness, expiresAt };
}

export async function invalidateSession(token: string) {
	await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
}

/** Crée un lien de connexion à usage unique, valable 20 minutes. */
export async function createLoginLink(userId: string): Promise<string> {
	const token = newToken();
	await db.insert(loginTokens).values({
		tokenHash: hashToken(token),
		userId,
		expiresAt: new Date(Date.now() + LOGIN_LINK_LENGTH)
	});
	return `${APP_URL}/connexion/${token}`;
}

/** Le lien est-il encore utilisable ? (sans le consommer) */
export async function isLoginTokenValid(token: string): Promise<boolean> {
	const [row] = await db
		.select({ userId: loginTokens.userId })
		.from(loginTokens)
		.where(
			and(
				eq(loginTokens.tokenHash, hashToken(token)),
				isNull(loginTokens.usedAt),
				gt(loginTokens.expiresAt, new Date())
			)
		);
	return Boolean(row);
}

/** Consomme le lien de façon atomique. Renvoie l'utilisateur, ou null si le lien n'est plus valable. */
export async function consumeLoginToken(token: string): Promise<string | null> {
	const [row] = await db
		.update(loginTokens)
		.set({ usedAt: new Date() })
		.where(
			and(
				eq(loginTokens.tokenHash, hashToken(token)),
				isNull(loginTokens.usedAt),
				gt(loginTokens.expiresAt, new Date())
			)
		)
		.returning({ userId: loginTokens.userId });
	return row?.userId ?? null;
}

export function normalizeEmail(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const email = value.trim().toLowerCase();
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
