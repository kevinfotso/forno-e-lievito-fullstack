import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Bike, Clock3, Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
	createPrenotazione,
	getOccupiedTables,
} from '../services/ristoranteService.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import FloorPlanSelector from '../components/FloorPlanSelector.jsx';
import PizzaBuilder from '../components/PizzaBuilder.jsx';

export const PREZZO_TAVOLO_PER_PERSONA = 2.5;

const initialForm = {
	nome: '',
	email: '',
	telefono: '',
	note: '',
};

function getTodayDate() {
	const today = new Date();
	const year = today.getFullYear();
	const month = String(today.getMonth() + 1).padStart(2, '0');
	const day = String(today.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

function createPickupSlots(startMinute, endMinute) {
	const slots = [];
	for (let minute = startMinute; minute <= endMinute; minute += 15) {
		const hours = String(Math.floor(minute / 60)).padStart(2, '0');
		const minutes = String(minute % 60).padStart(2, '0');
		slots.push(`${hours}:${minutes}`);
	}
	return slots;
}

const PICKUP_SLOTS = [
	...createPickupSlots(12 * 60, 14 * 60 + 30),
	...createPickupSlots(19 * 60, 23 * 60 + 30),
];

function getPickupSlotsForDate(date) {
	if (date !== getTodayDate()) {
		return PICKUP_SLOTS;
	}

	const now = new Date();
	const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
		now.getMinutes(),
	).padStart(2, '0')}`;
	return PICKUP_SLOTS.filter((slot) => slot > currentTime);
}

function formatDate(date, lang, t) {
	if (!date) {
		return t('reservation.chooseDate');
	}

	return new Date(`${date}T12:00:00`).toLocaleDateString(lang, {
		day: '2-digit',
		month: 'long',
		year: 'numeric',
	});
}

function getPizzaIngredients(pizza, t) {
	const selectedIds = pizza.ingredientiSelezionati ?? [];
	const includedIds = pizza.base.ingredientiInclusi ?? [];
	const namesForIds = (ids) => ids.map((id) => t(`ingredients.${id}`));

	return {
		all: namesForIds(selectedIds),
		extras: namesForIds(
			selectedIds.filter((id) => !includedIds.includes(id)),
		),
	};
}

function buildOrderDetails(pizzas, t, priceFormatter) {
	if (pizzas.length === 0) {
		return null;
	}

	return pizzas.map((pizza, index) => {
		const ingredients = getPizzaIngredients(pizza, t);
		const included = ingredients.all.filter(
			(name) => !ingredients.extras.includes(name),
		);
		const details = [
			included.length
				? t('reservation.ingredients', { items: included.join(', ') })
				: '',
			ingredients.extras.length
				? t('reservation.extras', { items: ingredients.extras.join(', ') })
				: '',
		]
			.filter(Boolean)
			.join(' · ');

		return `${index + 1}. ${t(`pizzas.${pizza.base.id}.name`)} — ${details || t('reservation.noIngredients')} — ${priceFormatter.format(pizza.prezzoTotale)}`;
	}).join('\n');
}

export default function PrenotazionePage({
	pizzeOrdine = [],
	onAddPizza,
	onRemovePizza,
	onClearOrder,
}) {
	const { lang, t } = useLanguage();
	const [mode, setMode] = useState('');
	const [form, setForm] = useState(initialForm);
	const [schedule, setSchedule] = useState({
		data: getTodayDate(),
		ora: '',
		persone: '2',
		tavolo: '',
	});
	const [formError, setFormError] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [confirmation, setConfirmation] = useState(null);
	const [tableAvailability, setTableAvailability] = useState({
		key: '',
		status: 'idle',
		tableIds: [],
	});
	const prefersReducedMotion = useReducedMotion();
	const priceFormatter = useMemo(
		() => new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR' }),
		[lang],
	);

	const totalePizze = useMemo(
		() => pizzeOrdine.reduce((total, pizza) => total + pizza.prezzoTotale, 0),
		[pizzeOrdine],
	);
	const costoCoperto =
		mode === 'dine-in'
			? Number(schedule.persone) * PREZZO_TAVOLO_PER_PERSONA
			: 0;
	const totaleStimato = Number((totalePizze + costoCoperto).toFixed(2));
	const availabilityKey =
		mode === 'dine-in' && schedule.data && schedule.ora
			? `${schedule.data}|${schedule.ora}`
			: '';
	const currentTableAvailability =
		tableAvailability.key === availabilityKey ? tableAvailability : null;
	const availabilityLoading =
		Boolean(availabilityKey) &&
		(!currentTableAvailability ||
			currentTableAvailability.status === 'loading');
	const availabilityError =
		currentTableAvailability?.status === 'error';
	const occupiedTableIds =
		currentTableAvailability?.status === 'loaded'
			? currentTableAvailability.tableIds
			: [];
	const pickupSlots = useMemo(
		() => getPickupSlotsForDate(schedule.data),
		[schedule.data],
	);

	useEffect(() => {
		if (mode !== 'dine-in' || !schedule.data || !schedule.ora) {
			return undefined;
		}

		let isCurrentRequest = true;
		const key = `${schedule.data}|${schedule.ora}`;

		getOccupiedTables(schedule.data, schedule.ora)
			.then((tableIds) => {
				if (
					!Array.isArray(tableIds) ||
					tableIds.some((tableId) => typeof tableId !== 'string')
				) {
					throw new Error('Il server ha restituito disponibilità non valida.');
				}
				if (isCurrentRequest) {
					setTableAvailability({
						key,
						status: 'loaded',
						tableIds: [...new Set(tableIds)],
					});
				}
			})
			.catch((error) => {
				console.error('Lettura della disponibilità tavoli non riuscita.', error);
				if (isCurrentRequest) {
					setTableAvailability({
						key,
						status: 'error',
						tableIds: [],
					});
				}
			});

		return () => {
			isCurrentRequest = false;
		};
	}, [mode, schedule.data, schedule.ora]);

	function clearFeedback() {
		setFormError('');
		setConfirmation(null);
	}

	function chooseMode(nextMode) {
		setMode(nextMode);
		setSchedule((current) => ({ ...current, ora: '', tavolo: '' }));
		clearFeedback();
	}

	function updateSchedule(changes) {
		setSchedule((current) => ({ ...current, ...changes }));
		clearFeedback();
	}

	function updatePickupDate(value) {
		updateSchedule({ data: value, ora: '', tavolo: '' });
	}

	function updateField(event) {
		const { name, value } = event.target;
		setForm((current) => ({ ...current, [name]: value }));
		clearFeedback();
	}

	async function handleSubmit(event) {
		event.preventDefault();
		clearFeedback();

		if (!mode) {
			setFormError('reservation.errorChooseMode');
			return;
		}

		if (
			!schedule.data ||
			!schedule.ora ||
			new Date(`${schedule.data}T${schedule.ora}`) <= new Date()
		) {
			setFormError('reservation.errorFuture');
			return;
		}

		if (mode === 'dine-in') {
			if (availabilityLoading) {
				setFormError('reservation.errorLoadingTables');
				return;
			}
			if (availabilityError) {
				setFormError('reservation.errorAvailability');
				return;
			}
			if (!schedule.tavolo) {
				setFormError('reservation.errorChooseTable');
				return;
			}
			if (occupiedTableIds.includes(schedule.tavolo)) {
				setFormError('reservation.errorTableTaken');
				return;
			}
		}

		if (form.note.length > 1000) {
			setFormError('reservation.errorNotesLimit');
			return;
		}

		const dettaglioOrdine = buildOrderDetails(pizzeOrdine, t, priceFormatter);
		setIsSubmitting(true);

		try {
			const result = await createPrenotazione({
				nome: form.nome.trim(),
				email: form.email.trim(),
				telefono: form.telefono.trim(),
				dataOra: `${schedule.data}T${schedule.ora}:00`,
				persone: mode === 'pickup' ? 1 : Number(schedule.persone),
				note: form.note.trim() || null,
				tipoOrdine: mode === 'pickup' ? 'ASPORTO' : 'TAVOLO',
				numeroTavolo: mode === 'dine-in' ? schedule.tavolo : null,
				dettaglioOrdine,
				totaleStimato,
			});

			setConfirmation({
				id: result.id,
				stato: result.stato,
				modalita: mode,
				data: schedule.data,
				ora: schedule.ora,
				tavolo: schedule.tavolo,
				persone: mode === 'pickup' ? 1 : Number(schedule.persone),
				pizze: pizzeOrdine,
				totalePizze,
				costoCoperto,
				totaleStimato,
			});
			setForm(initialForm);
			onClearOrder?.();
		} catch (error) {
			console.error(t('reservation.submitLog'), error);
			setFormError(
				error.response?.status === 409
					? 'reservation.errorTableTaken'
					: 'reservation.errorSubmit',
			);
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<main className="reservation-page">
			<div className="reservation-intro">
				<div className="container">
					<span className="section-eyebrow">{t('reservation.eyebrow')}</span>
					<h1>{t('reservation.title')}</h1>
					<p>{t('reservation.intro')}</p>
				</div>
			</div>

			<section className="reservation-mode-section" aria-labelledby="mode-title">
				<div className="container">
					<div className="reservation-mode-heading">
						<span className="section-eyebrow">{t('reservation.modeEyebrow')}</span>
						<h2 id="mode-title">{t('reservation.modeTitle')}</h2>
					</div>
					<div
						className="reservation-mode-options"
						role="radiogroup"
						aria-label={t('reservation.modeAria')}
					>
						<motion.button
							aria-checked={mode === 'pickup'}
							className={`reservation-mode-card${mode === 'pickup' ? ' is-selected' : ''}`}
							onClick={() => chooseMode('pickup')}
							role="radio"
							type="button"
							whileHover={prefersReducedMotion ? undefined : { y: -3 }}
							whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
						>
							<span className="reservation-mode-icon" aria-hidden="true">
								<Bike size={22} />
							</span>
							<span className="reservation-mode-copy">
								<strong>🛵 {t('reservation.pickupTitle')}</strong>
								<small>{t('reservation.pickupSubtitle')}</small>
							</span>
							<span className="reservation-mode-check" aria-hidden="true">
								{mode === 'pickup' ? '✓' : ''}
							</span>
						</motion.button>
						<motion.button
							aria-checked={mode === 'dine-in'}
							className={`reservation-mode-card${mode === 'dine-in' ? ' is-selected' : ''}`}
							onClick={() => chooseMode('dine-in')}
							role="radio"
							type="button"
							whileHover={prefersReducedMotion ? undefined : { y: -3 }}
							whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
						>
							<span className="reservation-mode-icon" aria-hidden="true">
								<Utensils size={22} />
							</span>
							<span className="reservation-mode-copy">
								<strong>🍷 {t('reservation.dineInTitle')}</strong>
								<small>{t('reservation.dineInSubtitle')}</small>
								<small className="reservation-mode-fee">
									{t('reservation.tableFeePerPerson', {
										amount: priceFormatter.format(PREZZO_TAVOLO_PER_PERSONA),
									})}
								</small>
							</span>
							<span className="reservation-mode-check" aria-hidden="true">
								{mode === 'dine-in' ? '✓' : ''}
							</span>
						</motion.button>
					</div>

					{!mode && (
						<p className="reservation-mode-hint" role="status">
							{t('reservation.modeHint')}
						</p>
					)}

					{mode === 'pickup' && (
						<section className="pickup-schedule" aria-labelledby="pickup-title">
							<div className="pickup-schedule-heading">
								<span className="pickup-schedule-icon" aria-hidden="true">
									<Clock3 size={20} />
								</span>
								<div>
									<h3 id="pickup-title">{t('reservation.pickupScheduleTitle')}</h3>
									<p>{t('reservation.pickupScheduleIntro')}</p>
								</div>
							</div>
							<div className="pickup-schedule-fields">
								<label className="floor-plan-field">
									{t('reservation.pickupDate')}
									<input
										min={getTodayDate()}
										onChange={(event) => updatePickupDate(event.target.value)}
										required
										type="date"
										value={schedule.data}
									/>
								</label>
								<label className="floor-plan-field">
									{t('reservation.pickupTime')}
									<select
										onChange={(event) => updateSchedule({ ora: event.target.value })}
										required
										value={schedule.ora}
									>
										<option value="">{t('reservation.chooseTime')}</option>
										{pickupSlots.map((slot) => (
											<option key={slot} value={slot}>
												{slot}
											</option>
										))}
									</select>
								</label>
							</div>
							<p className="pickup-schedule-note">
								{t('reservation.pickupInterval')}
							</p>
							{pickupSlots.length === 0 && (
								<p className="reservation-error" role="status">
									{t('reservation.noPickupSlots')}
								</p>
							)}
						</section>
					)}

					{mode === 'dine-in' && (
						<FloorPlanSelector
							date={schedule.data}
							guests={schedule.persone}
							minDate={getTodayDate()}
							occupiedTableIds={occupiedTableIds}
							availabilityLoading={availabilityLoading}
							availabilityError={availabilityError}
							onChange={(changes) =>
								updateSchedule({
									...(changes.date !== undefined ? { data: changes.date } : {}),
									...(changes.time !== undefined ? { ora: changes.time } : {}),
									...(changes.guests !== undefined
										? { persone: changes.guests }
										: {}),
									...(changes.selectedTable !== undefined
										? { tavolo: changes.selectedTable }
										: {}),
								})
							}
							selectedTable={schedule.tavolo}
							time={schedule.ora}
						/>
					)}
				</div>
			</section>

			<PizzaBuilder onAddToReservation={onAddPizza} />

			{mode ? (
				<section className="reservation-details-section" id="prenotazione-form">
					<div className="container reservation-details-layout">
						<div className="reservation-form-column">
							<div className="reservation-section-heading">
								<span className="section-eyebrow">{t('reservation.lastStep')}</span>
								<h2>{t('reservation.yourDetails')}</h2>
								<p>{t('reservation.contactIntro')}</p>
							</div>

							{confirmation && (
								<AnimatePresence>
									<motion.section
										className={`reservation-confirmation${confirmation.stato === 'CONFERMATA' ? ' is-confirmed' : ' is-pending'}`}
										role="status"
										initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
										animate={{ opacity: 1, y: 0 }}
										exit={{ opacity: 0, y: -8 }}
										transition={{ duration: 0.35, ease: 'easeOut' }}
									>
										<span
											className="reservation-confirmation-icon"
											aria-hidden="true"
										>
											✓
										</span>
										<div>
											<h3>{t('reservation.requestSent')}</h3>
											<span
												className={`reservation-status-badge${confirmation.stato === 'CONFERMATA' ? ' is-confirmed' : ' is-pending'}`}
											>
												{t(
													confirmation.stato === 'CONFERMATA'
														? 'reservation.orderConfirmed'
														: 'reservation.pendingTableStatus',
												)}
											</span>
											<p>
												{confirmation.id
													? t('reservation.reservationNumber', { id: confirmation.id })
													: ''}
												{t('reservation.weWillContact')}
											</p>
											<p className="reservation-confirmation-order">
												{confirmation.modalita === 'pickup'
													? t('reservation.takeoutSummary', {
															date: formatDate(confirmation.data, lang, t),
															time: confirmation.ora,
														})
													: t('reservation.tableSummary', {
															table: confirmation.tavolo,
															date: formatDate(confirmation.data, lang, t),
															time: confirmation.ora,
														})}
											</p>
											{confirmation.modalita === 'dine-in' && (
												<p className="reservation-confirmation-order">
													{t('reservation.tableFeeBreakdown', {
														count: confirmation.persone,
														rate: priceFormatter.format(PREZZO_TAVOLO_PER_PERSONA),
													})}
													{`: ${priceFormatter.format(confirmation.costoCoperto)}`}
												</p>
											)}
											{confirmation.pizze.length > 0 && (
												<p className="reservation-confirmation-order">
													{t(
														confirmation.pizze.length === 1
															? 'reservation.pizzaCountOne'
															: 'reservation.pizzaCountMany',
														{ count: confirmation.pizze.length },
													)}
													{` · ${t('reservation.estimatedPizzaTotal')}: ${priceFormatter.format(confirmation.totalePizze)}`}
												</p>
											)}
											<p className="reservation-confirmation-order">
												{t('reservation.estimatedTotal')}: {priceFormatter.format(confirmation.totaleStimato)}
											</p>
										</div>
									</motion.section>
								</AnimatePresence>
							)}

							<div className="reservation-api-note">
								{t('reservation.apiNote')}
							</div>

							<form className="reservation-form" onSubmit={handleSubmit}>
								<label className="form-field">
									{t('reservation.name')}
									<input
										autoComplete="name"
										maxLength={120}
										name="nome"
										onChange={updateField}
										required
										value={form.nome}
									/>
								</label>

								<div className="reservation-contact-fields">
									<label className="form-field">
										{t('reservation.email')}
										<input
											autoComplete="email"
											maxLength={254}
											name="email"
											onChange={updateField}
											required
											type="email"
											value={form.email}
										/>
									</label>
									<label className="form-field">
										{t('reservation.phone')}
										<input
											autoComplete="tel"
											maxLength={30}
											name="telefono"
											onChange={updateField}
											pattern="[+0-9][0-9 ()-]{6,29}"
											placeholder={t('reservation.phonePlaceholder')}
											required
											type="tel"
											value={form.telefono}
										/>
									</label>
								</div>

								<label className="form-field">
									{t('reservation.customerNotes')}
									<textarea
										maxLength={1000}
										name="note"
										onChange={updateField}
										placeholder={t('reservation.notesPlaceholder')}
										rows={4}
										value={form.note}
									/>
									<span className="reservation-note-counter">
										{t('reservation.notesCount', { count: form.note.length })}
									</span>
								</label>

								{formError && (
									<p className="reservation-error" role="alert">
										{t(formError)}
									</p>
								)}

								<button
									className="btn-primary reservation-submit"
									disabled={isSubmitting}
									type="submit"
								>
									{isSubmitting
										? t('reservation.submitting')
										: t('reservation.submit')}
								</button>
							</form>
						</div>

						<aside
							className="reservation-summary"
							aria-labelledby="reservation-summary-title"
						>
							<div className="reservation-summary-heading">
								<span className="section-eyebrow">{t('reservation.summaryEyebrow')}</span>
								<h2 id="reservation-summary-title">{t('reservation.summaryTitle')}</h2>
							</div>
							<dl className="reservation-mode-summary">
								<div>
									<dt>{t('reservation.mode')}</dt>
									<dd>{mode === 'pickup' ? t('reservation.pickup') : t('reservation.dineIn')}</dd>
								</div>
								<div>
									<dt>{mode === 'pickup' ? t('reservation.pickupSummaryLabel') : t('reservation.appointment')}</dt>
									<dd>
										{formatDate(schedule.data, lang, t)}
										{schedule.ora
											? ` · ${schedule.ora}`
											: ` · ${t('reservation.chooseTimeSummary')}`}
									</dd>
								</div>
								{mode === 'dine-in' && (
									<div>
										<dt>{t('reservation.seatsAndTable')}</dt>
										<dd>
											{schedule.persone}{' '}
											{schedule.persone === '1'
												? t('reservation.personOne')
												: t('reservation.personMany')}
											{' · '}
											{schedule.tavolo || t('reservation.chooseTable')}
										</dd>
									</div>
								)}
							</dl>

							<div className="reservation-order-heading">
								<h3>{t('reservation.pizzasAndExtras')}</h3>
								<p>
									{pizzeOrdine.length === 0
										? t('reservation.noPizzas')
										: `${pizzeOrdine.length} ${t(
												pizzeOrdine.length === 1
													? 'reservation.customPizzaOne'
													: 'reservation.customPizzaMany',
											)}`}
								</p>
							</div>

							{pizzeOrdine.length > 0 ? (
								<ul className="reservation-pizza-list">
									{pizzeOrdine.map((pizza) => {
										const ingredients = getPizzaIngredients(pizza, t);
										return (
											<li className="reservation-pizza-item" key={pizza.id}>
												<div>
													<strong>{t(`pizzas.${pizza.base.id}.name`)}</strong>
													<span>
														{t('reservation.ingredients', {
															items: ingredients.all.join(', ') || t('reservation.noIngredients'),
														})}
													</span>
													{ingredients.extras.length > 0 && (
														<span className="reservation-pizza-extras">
															{t('reservation.extras', {
																items: ingredients.extras.join(', '),
															})}
														</span>
													)}
													<span>{priceFormatter.format(pizza.prezzoTotale)}</span>
												</div>
												<button
													aria-label={t('reservation.removePizza', {
														name: t(`pizzas.${pizza.base.id}.name`),
													})}
													className="reservation-remove-pizza"
													onClick={() => onRemovePizza?.(pizza.id)}
													type="button"
												>
													{t('reservation.remove')}
												</button>
											</li>
										);
									})}
								</ul>
							) : (
								<p className="reservation-empty-order">
									{t('reservation.emptyOrder')}
								</p>
							)}

							<div className="reservation-summary-total">
								<span>{t('reservation.estimatedPizzaTotal')}</span>
								<strong>{priceFormatter.format(totalePizze)}</strong>
							</div>
							<div className="reservation-summary-total">
								<span>
									{mode === 'dine-in'
										? t('reservation.tableFeeBreakdown', {
												count: schedule.persone,
												rate: priceFormatter.format(PREZZO_TAVOLO_PER_PERSONA),
											})
										: t('reservation.noTableFee')}
								</span>
								<strong>{priceFormatter.format(costoCoperto)}</strong>
							</div>
							<div className="reservation-summary-total is-grand-total">
								<span>{t('reservation.estimatedTotal')}</span>
								<strong>{priceFormatter.format(totaleStimato)}</strong>
							</div>
							<Link className="reservation-back-link" to="/#menu">
								{t('reservation.backToMenu')}
							</Link>
						</aside>
					</div>
				</section>
			) : (
				<section className="reservation-mode-required">
					<div className="container">
						<p>{t('reservation.modeRequired')}</p>
					</div>
				</section>
			)}
		</main>
	);
}
