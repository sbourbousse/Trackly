import {
	date,
	doublePrecision,
	index,
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	uuid
} from 'drizzle-orm/pg-core';

/*
 * Vocabulaire (le même dans l'interface et dans le code) :
 * - entreprise (business) : le commerçant qui utilise Arrivo. Toutes les données lui appartiennent.
 * - livreur (driver) : la personne qui livre. Le commerçant peut être son propre livreur.
 * - tournée (round) : les livraisons d'un livreur pour un jour donné. Une par livreur et par jour.
 * - livraison (delivery) : un arrêt chez un client. Elle appartient toujours à une tournée.
 * Il n'y a pas de « commande » distincte de la livraison, ni de créneau horaire :
 * l'heure d'arrivée est estimée à partir de l'ordre de la tournée.
 */

const id = () => uuid('id').primaryKey().defaultRandom();
const at = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => at('created_at').notNull().defaultNow();

export const businesses = pgTable('businesses', {
	id: id(),
	name: text('name').notNull(),
	phone: text('phone'),
	/** Point de départ des tournées. */
	address: text('address'),
	lat: doublePrecision('lat'),
	lng: doublePrecision('lng'),
	createdAt: createdAt()
});

export const users = pgTable('users', {
	id: id(),
	businessId: uuid('business_id')
		.notNull()
		.references(() => businesses.id, { onDelete: 'cascade' }),
	/** Toujours en minuscules. */
	email: text('email').notNull().unique(),
	name: text('name').notNull(),
	createdAt: createdAt()
});

/** Liens de connexion envoyés par email. On ne garde que l'empreinte du jeton. */
export const loginTokens = pgTable('login_tokens', {
	tokenHash: text('token_hash').primaryKey(),
	userId: uuid('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	expiresAt: at('expires_at').notNull(),
	usedAt: at('used_at'),
	createdAt: createdAt()
});

/** Sessions du commerçant. `id` est l'empreinte du jeton stocké dans le cookie. */
export const sessions = pgTable('sessions', {
	id: text('id').primaryKey(),
	userId: uuid('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	expiresAt: at('expires_at').notNull()
});

export const drivers = pgTable(
	'drivers',
	{
		id: id(),
		businessId: uuid('business_id')
			.notNull()
			.references(() => businesses.id, { onDelete: 'cascade' }),
		name: text('name').notNull(),
		phone: text('phone'),
		/** Renseigné quand le livreur est le commerçant lui-même. */
		userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
		archivedAt: at('archived_at'),
		createdAt: createdAt()
	},
	(t) => [index('drivers_business_idx').on(t.businessId)]
);

export const roundStatus = pgEnum('round_status', ['draft', 'sent', 'started', 'finished']);

export const rounds = pgTable(
	'rounds',
	{
		id: id(),
		businessId: uuid('business_id')
			.notNull()
			.references(() => businesses.id, { onDelete: 'cascade' }),
		day: date('day', { mode: 'string' }).notNull(),
		driverId: uuid('driver_id')
			.notNull()
			.references(() => drivers.id),
		status: roundStatus('status').notNull().default('draft'),
		/** Empreinte du jeton du lien envoyé au livreur (/l/<jeton>). Un nouveau lien invalide l'ancien. */
		driverTokenHash: text('driver_token_hash').unique(),
		sentAt: at('sent_at'),
		startedAt: at('started_at'),
		finishedAt: at('finished_at'),
		createdAt: createdAt()
	},
	(t) => [uniqueIndex('rounds_business_day_driver_uq').on(t.businessId, t.day, t.driverId)]
);

export const deliveryStatus = pgEnum('delivery_status', ['todo', 'delivered', 'failed']);

export const deliveries = pgTable(
	'deliveries',
	{
		id: id(),
		businessId: uuid('business_id')
			.notNull()
			.references(() => businesses.id, { onDelete: 'cascade' }),
		roundId: uuid('round_id')
			.notNull()
			.references(() => rounds.id, { onDelete: 'cascade' }),
		/** Ordre de passage dans la tournée, à partir de 1. */
		position: integer('position').notNull(),
		customerName: text('customer_name').notNull(),
		address: text('address').notNull(),
		lat: doublePrecision('lat'),
		lng: doublePrecision('lng'),
		phone: text('phone'),
		/** Un mot pour le livreur (code porte, « avant 13 h si possible »…). */
		note: text('note'),
		status: deliveryStatus('status').notNull().default('todo'),
		/** Code de la page de suivi publique (/s/<code>). Non devinable. */
		trackingCode: text('tracking_code').notNull().unique(),
		/** Heure d'arrivée estimée, calculée au départ puis après chaque arrêt. */
		etaAt: at('eta_at'),
		/** Quand le client a reçu son SMS. */
		notifiedAt: at('notified_at'),
		doneAt: at('done_at'),
		proofNote: text('proof_note'),
		proofPhotoKey: text('proof_photo_key'),
		failureReason: text('failure_reason'),
		createdAt: createdAt(),
		updatedAt: at('updated_at')
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date())
	},
	(t) => [
		index('deliveries_round_idx').on(t.roundId, t.position),
		index('deliveries_business_idx').on(t.businessId)
	]
);
