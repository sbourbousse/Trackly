import { dayOf, isDay } from '#lib/format.ts';
import { mobileNumber } from '#lib/sms.ts';
import { geocode } from './geocode.ts';
import { activeDrivers } from './rounds.ts';

/** Champs saisis, renvoyés tels quels au formulaire en cas d'erreur. */
export type DeliveryValues = {
	customerName: string;
	address: string;
	phone: string;
	note: string;
	day: string;
	driverId: string;
};

const text = (form: FormData, name: string) => {
	const v = form.get(name);
	return typeof v === 'string' ? v.trim() : '';
};
const coord = (v: string) => (v && Number.isFinite(Number(v)) ? Number(v) : null);

/**
 * Lit et vérifie le formulaire de livraison (ajout ou modification).
 * `known` : adresse et coordonnées déjà connues, gardées si l'adresse n'a pas changé.
 */
export async function readDeliveryForm(
	form: FormData,
	businessId: string,
	known?: { address: string; lat: number | null; lng: number | null }
) {
	const values: DeliveryValues = {
		customerName: text(form, 'customerName'),
		address: text(form, 'address'),
		phone: text(form, 'phone'),
		note: text(form, 'note'),
		day: text(form, 'day'),
		driverId: text(form, 'driverId')
	};

	if (!values.customerName) return { values, error: 'Indiquez pour qui est la livraison.' } as const;
	if (!values.address) return { values, error: 'Indiquez l’adresse de livraison.' } as const;
	if (values.phone && !mobileNumber(values.phone))
		return { values, error: 'Ce numéro ne peut pas recevoir de SMS : indiquez un portable (06, 07 ou +…).' } as const;
	if (!isDay(values.day) || values.day < dayOf()) return { values, error: 'Choisissez un jour à venir.' } as const;

	const drivers = await activeDrivers(businessId);
	const driver = drivers.find((d) => d.id === values.driverId) ?? drivers[0];
	if (!driver) return { values, error: 'Ajoutez d’abord un livreur dans les réglages.' } as const;

	// Coordonnées : suggestion choisie, sinon celles déjà connues pour la même adresse, sinon géocodage.
	let lat = coord(text(form, 'lat'));
	let lng = coord(text(form, 'lng'));
	if ((lat == null || lng == null) && known && known.address === values.address) {
		lat = known.lat;
		lng = known.lng;
	}
	if (lat == null || lng == null) {
		const place = await geocode(values.address);
		lat = place?.lat ?? null;
		lng = place?.lng ?? null;
	}

	return {
		values,
		delivery: {
			customerName: values.customerName,
			address: values.address,
			lat,
			lng,
			phone: values.phone || null,
			note: values.note || null,
			day: values.day,
			driverId: driver.id
		}
	} as const;
}
