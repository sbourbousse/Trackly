/** Les commerçants sont en France : toutes les heures s'affichent à l'heure de Paris. */
export const TIME_ZONE = 'Europe/Paris';

/** « 9 h 50 » */
export function formatTime(date: Date | string | null | undefined): string {
	if (!date) return '';
	const d = typeof date === 'string' ? new Date(date) : date;
	const parts = new Intl.DateTimeFormat('fr-FR', {
		hour: 'numeric',
		minute: '2-digit',
		timeZone: TIME_ZONE
	}).formatToParts(d);
	const hour = parts.find((p) => p.type === 'hour')?.value ?? '';
	const minute = parts.find((p) => p.type === 'minute')?.value ?? '';
	return minute === '00' ? `${Number(hour)} h` : `${Number(hour)} h ${minute}`;
}

/** Jour au format AAAA-MM-JJ, à l'heure de Paris. */
export function dayOf(date: Date = new Date()): string {
	return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(date);
}

export function addDays(day: string, n: number): string {
	const d = new Date(`${day}T12:00:00Z`);
	d.setUTCDate(d.getUTCDate() + n);
	return d.toISOString().slice(0, 10);
}

export function isDay(value: string | null | undefined): value is string {
	return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)));
}

/** « mardi 22 décembre » */
export function formatDay(day: string): string {
	return new Intl.DateTimeFormat('fr-FR', {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
		timeZone: 'UTC'
	}).format(new Date(`${day}T12:00:00Z`));
}

export function plural(n: number, one: string, many: string): string {
	return `${n} ${n > 1 ? many : one}`;
}
