import { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Check, Plus } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { INGREDIENTI_EXTRA, PIZZE_BASE } from '../data/mockData.js';
import Pizza3DViewer from './Pizza3DViewer.jsx';

export default function PizzaBuilder({ onAddToReservation }) {
	const { lang, t } = useLanguage();
	const priceFormatter = useMemo(
		() => new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR' }),
		[lang],
	);
	const [baseId, setBaseId] = useState(PIZZE_BASE[0].id);
	const [ingredientiSelezionati, setIngredientiSelezionati] = useState(
		PIZZE_BASE[0].ingredientiInclusi,
	);
	const [feedback, setFeedback] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);
	const prefersReducedMotion = useReducedMotion();
	const base = PIZZE_BASE.find((pizza) => pizza.id === baseId) ?? PIZZE_BASE[0];
	const ingredientiBase = base.ingredientiInclusi;

	const prezzoTotale = useMemo(() => {
		const extra = INGREDIENTI_EXTRA.filter(
			(ingrediente) =>
				ingredientiSelezionati.includes(ingrediente.id) &&
				!ingredientiBase.includes(ingrediente.id),
		).reduce((totale, ingrediente) => totale + ingrediente.prezzoExtra, 0);

		return base.prezzoBase + extra;
	}, [base, ingredientiBase, ingredientiSelezionati]);

	function selectBase(pizza) {
		setBaseId(pizza.id);
		setIngredientiSelezionati(pizza.ingredientiInclusi);
		setFeedback('');
	}

	function toggleIngredient(id) {
		setIngredientiSelezionati((current) =>
			current.includes(id)
				? current.filter((ingredient) => ingredient !== id)
				: [...current, id],
		);
		setFeedback('');
	}

	async function handleAddToReservation() {
		setFeedback('');
		setIsSubmitting(true);

		const pizza = {
			base,
			ingredientiSelezionati: [...ingredientiSelezionati],
			prezzoTotale,
		};

		try {
			if (onAddToReservation) {
				await onAddToReservation(pizza);
				setFeedback('pizza.added');
			} else {
				setFeedback('pizza.notConnected');
			}
		} catch (error) {
			console.error('Impossibile aggiungere la pizza alla prenotazione.', error);
			setFeedback('pizza.addFailed');
		} finally {
			setIsSubmitting(false);
		}
	}

	return (
		<section className="pizza-builder-section" id="pizza-builder">
			<div className="container">
				<div className="section-heading">
					<span className="section-eyebrow">{t('pizza.eyebrow')}</span>
					<h2>{t('pizza.title')}</h2>
					<p>{t('pizza.intro')}</p>
				</div>

				<div className="pizza-builder-layout">
					<motion.div
						className="pizza-builder-preview"
						initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
						whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
						viewport={{ once: true, amount: 0.15 }}
						transition={{ duration: 0.55, ease: 'easeOut' }}
					>
						<Pizza3DViewer
							ingredientiSelezionati={ingredientiSelezionati}
						/>
					</motion.div>

					<div className="pizza-builder-controls">
						<div className="pizza-builder-group">
							<div className="pizza-builder-group-heading">
								<div>
									<span className="pizza-builder-step">01</span>
									<h3>{t('pizza.chooseBase')}</h3>
								</div>
								<span className="pizza-builder-caption">{t('pizza.baseCaption')}</span>
							</div>
							<div className="pizza-base-options">
								{PIZZE_BASE.map((pizza, index) => {
									const isSelected = pizza.id === base.id;

									return (
										<motion.button
											key={pizza.id}
											className={`pizza-base-option${isSelected ? ' is-selected' : ''}`}
											type="button"
											aria-pressed={isSelected}
											onClick={() => selectBase(pizza)}
											whileHover={prefersReducedMotion ? undefined : { y: -2 }}
											whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
											transition={{ duration: 0.16 }}
											aria-label={t('pizza.selectBase', {
												name: t(`pizzas.${pizza.id}.name`),
												price: priceFormatter.format(pizza.prezzoBase),
											})}
											data-testid={`pizza-base-${pizza.id}`}
										>
											<span
												className="pizza-base-swatch"
												style={{ backgroundColor: pizza.coloreHex }}
												aria-hidden="true"
											/>
											<span className="pizza-base-copy">
												<strong>{t(`pizzas.${pizza.id}.name`)}</strong>
												<span>{t(`pizzas.${pizza.id}.category`)}</span>
											</span>
											<span className="pizza-base-price">
												{priceFormatter.format(pizza.prezzoBase)}
											</span>
											<span className="pizza-base-check" aria-hidden="true">
												{isSelected ? <Check size={15} /> : index + 1}
											</span>
										</motion.button>
									);
								})}
							</div>
						</div>

						<div className="pizza-builder-group">
							<div className="pizza-builder-group-heading">
								<div>
									<span className="pizza-builder-step">02</span>
									<h3>{t('pizza.addIngredients')}</h3>
								</div>
							</div>
							<div className="pizza-ingredient-options">
								{INGREDIENTI_EXTRA.map((ingrediente) => {
									const isSelected = ingredientiSelezionati.includes(
										ingrediente.id,
									);
									const isIncluded = ingredientiBase.includes(ingrediente.id);

									return (
										<motion.button
											key={ingrediente.id}
											className={`pizza-ingredient-chip${isSelected ? ' is-selected' : ''}`}
											type="button"
											aria-pressed={isSelected}
											onClick={() => toggleIngredient(ingrediente.id)}
											whileHover={prefersReducedMotion ? undefined : { scale: 1.035 }}
											whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
											transition={{ duration: 0.14 }}
											data-testid={`pizza-ingredient-${ingrediente.id}`}
										>
											<span
												className="pizza-ingredient-dot"
												style={{ backgroundColor: ingrediente.coloreHex }}
												aria-hidden="true"
											/>
											<span>{t(`ingredients.${ingrediente.id}`)}</span>
											<span className="pizza-ingredient-price">
												{isIncluded
													? t('pizza.included')
													: t('pizza.extraPrice', {
															price: priceFormatter.format(ingrediente.prezzoExtra),
														})}
											</span>
											{isSelected ? (
												<Check size={15} aria-hidden="true" />
											) : (
												<Plus size={15} aria-hidden="true" />
											)}
										</motion.button>
									);
								})}
							</div>
						</div>

						<div className="pizza-builder-total">
							<div>
								<span>{t('pizza.total')}</span>
								<strong aria-live="polite" data-testid="pizza-total">
									{priceFormatter.format(prezzoTotale)}
								</strong>
							</div>
							<button
								className="btn-primary pizza-builder-submit"
								type="button"
								onClick={handleAddToReservation}
								disabled={isSubmitting}
							>
								{isSubmitting
									? t('pizza.adding')
									: t('pizza.addToOrder')}
							</button>
							{feedback && (
								<p
									className="pizza-builder-feedback"
									role="status"
									data-testid="pizza-builder-feedback"
								>
									{t(feedback)}
								</p>
							)}
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
