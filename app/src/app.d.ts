import type { SessionBusiness, SessionUser } from '#lib/server/auth.ts';

declare global {
	namespace App {
		interface Locals {
			user: SessionUser | null;
			business: SessionBusiness | null;
		}
	}
}

export {};
