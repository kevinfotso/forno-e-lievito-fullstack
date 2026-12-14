import { motion, useReducedMotion } from 'framer-motion';
import { Clock3, Flame, Leaf, Pizza, Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { useWebAppData } from '../context/useWebAppData.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import PizzaBuilder from '../components/PizzaBuilder.jsx';
import { INGREDIENTI_EXTRA, PIZZE_BASE } from '../data/mockData.js';

const HOW_IT_WORKS_STEPS = [
	{
		icon: Utensils,
		title: 'home.stepOneTitle',
		description: 'home.stepOneDescription',
	},
	{
		icon: Pizza,
		title: 'home.stepTwoTitle',
		description: 'home.stepTwoDescription',
	},
	{
		icon: Clock3,
		title: 'home.stepThreeTitle',
		description: 'home.stepThreeDescription',
	},
];

const WORKSHOP_CARDS = [
	{
		icon: Flame,
		illustration: 'oven',
		title: 'home.ovenTitle',
		description: 'home.ovenDescription',
	},
	{
		icon: Clock3,
		illustration: 'fermentation',
		title: 'home.fermentationTitle',
		description: 'home.fermentationDescription',
	},
	{
		icon: Leaf,
		illustration: 'ingredients',
		title: 'home.ingredientsTitle',
		description: 'home.ingredientsDescription',
	},
];

function translateIngredient(ingredient, t) {
	const name = typeof ingredient === 'string' ? ingredient : ingredient.nome;
	const knownIngredient = INGREDIENTI_EXTRA.find(
		(item) =>
			item.nome.toLocaleLowerCase('it-IT') === name.toLocaleLowerCase('it-IT'),
	);

	return knownIngredient ? t(`ingredients.${knownIngredient.id}`) : name;
}

export default function HomePage({ onAddPizza }) {
	const { webAppData } = useWebAppData();
	const { lang, t } = useLanguage();
	const prefersReducedMotion = useReducedMotion();
	const priceFormatter = useMemo(
		() => new Intl.NumberFormat(lang, { style: 'currency', currency: 'EUR' }),
		[lang],
	);
	const products = webAppData.prodotti.filter((product) => product.attivo);
	const backendNames = new Set(
		products.map((product) => product.nome.trim().toLocaleLowerCase('it-IT')),
	);
	const mockPizzasByName = new Map(
		PIZZE_BASE.map((pizza) => [
			pizza.nome.toLocaleLowerCase('it-IT'),
			pizza,
		]),
	);
	const menuItems = [
		...products.map((product) => {
			const mockPizza = mockPizzasByName.get(
				product.nome.trim().toLocaleLowerCase('it-IT'),
			);
			const ingredients = mockPizza
				? mockPizza.ingredientiInclusi
						.map((id) => t(`ingredients.${id}`))
				: Array.isArray(product.ingredienti)
					? product.ingredienti.map((ingredient) =>
							translateIngredient(ingredient, t),
						)
					: [];

			return {
				key: `backend-${product.id}`,
				nome: mockPizza ? t(`pizzas.${mockPizza.id}.name`) : product.nome,
				descrizione:
					mockPizza
						? t(`pizzas.${mockPizza.id}.description`)
						: product.descrizione || '',
				prezzo: Number(product.prezzo),
				categoria: mockPizza
					? t(`pizzas.${mockPizza.id}.category`)
					: product.categoriaNome || t('catalog.fromMenu'),
				coloreHex: mockPizza?.coloreHex || '#D97706',
				ingredienti: ingredients,
			};
		}),
		...PIZZE_BASE.filter(
			(pizza) => !backendNames.has(pizza.nome.toLocaleLowerCase('it-IT')),
		).map((pizza) => ({
			key: `mock-${pizza.id}`,
		nome: t(`pizzas.${pizza.id}.name`),
		descrizione: t(`pizzas.${pizza.id}.description`),
			prezzo: pizza.prezzoBase,
		categoria: t(`pizzas.${pizza.id}.category`),
			coloreHex: pizza.coloreHex,
		ingredienti: pizza.ingredientiInclusi.map((id) => t(`ingredients.${id}`)),
		})),
	];
	const loading = webAppData.loading;

	return (
		<>
			<main id="home" className="hero home-hero">
				<div className="container home-hero-layout">
					<motion.div
						className="hero-content home-hero-copy"
						initial={prefersReducedMotion ? false : { opacity: 0, y: 22 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.65, ease: 'easeOut' }}
					>
						<span className="badge-hero">{t('home.badge')}</span>
						<h1>{t('home.title')}</h1>
						<p>{t('home.intro')}</p>
						<div className="hero-actions">
							<Link to="/prenota" className="btn-primary">
								{t('home.createPizza')}
							</Link>
							<a href="#menu" className="btn-secondary">
								{t('home.exploreMenu')}
							</a>
						</div>
						<div className="home-hero-details">
							<span>{t('home.address')}</span>
							<span aria-hidden="true">·</span>
							<span>{t('home.meals')}</span>
						</div>
					</motion.div>

					<motion.div
						className="home-hero-art"
						initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92 }}
						animate={{ opacity: 1, scale: 1 }}
						transition={{ duration: 0.8, delay: 0.12, ease: 'easeOut' }}
						aria-hidden="true"
					>
						<div className="hero-pizza-orbit hero-pizza-orbit-one" />
						<div className="hero-pizza-orbit hero-pizza-orbit-two" />
						<div className="hero-pizza-illustration">
							<span className="hero-pizza-topping topping-one" />
							<span className="hero-pizza-topping topping-two" />
							<span className="hero-pizza-topping topping-three" />
							<span className="hero-pizza-topping topping-four" />
							<span className="hero-pizza-topping topping-five" />
							<span className="hero-pizza-leaf leaf-one" />
							<span className="hero-pizza-leaf leaf-two" />
						</div>
						<div className="hero-art-label">
							<span>{t('home.artEyebrow')}</span>
							<strong>{t('home.artTitle')}</strong>
						</div>
					</motion.div>
				</div>
			</main>

			<section className="home-process-section" aria-labelledby="home-process-title">
				<div className="container">
					<div className="section-heading">
						<span className="section-eyebrow">{t('home.howEyebrow')}</span>
						<h2 id="home-process-title">{t('home.howTitle')}</h2>
						<p>{t('home.howIntro')}</p>
					</div>
					<div className="home-process-grid">
						{HOW_IT_WORKS_STEPS.map((step, index) => {
							const Icon = step.icon;

							return (
								<motion.article
									className="home-process-card"
									key={step.title}
									initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
									whileInView={
										prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
									}
									viewport={{ once: true, amount: 0.2 }}
									whileHover={prefersReducedMotion ? undefined : { y: -5 }}
									transition={{
										duration: 0.4,
										delay: prefersReducedMotion ? 0 : index * 0.08,
										ease: 'easeOut',
									}}
								>
									<span className="home-process-number" aria-hidden="true">
										{String(index + 1).padStart(2, '0')}
									</span>
									<span className="home-process-icon" aria-hidden="true">
										<Icon size={28} strokeWidth={1.7} />
									</span>
									<h3>{t(step.title)}</h3>
									<p>{t(step.description)}</p>
								</motion.article>
							);
						})}
					</div>
				</div>
			</section>

			<PizzaBuilder onAddToReservation={onAddPizza} />

			<section id="menu" className="menu-section">
				<div className="container">
					<div className="section-heading">
						<span className="section-eyebrow">{t('home.menuEyebrow')}</span>
						<h2>{t('home.menuTitle')}</h2>
						<p>{t('home.menuIntro')}</p>
					</div>

					{loading && (
						<p className="home-menu-status" role="status">
							{t('home.menuLoading')}
						</p>
					)}

					<div className="home-menu-grid">
						{menuItems.map((item, index) => (
							<motion.article
								className="home-menu-card"
								key={item.key}
								initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
								whileInView={
									prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
								}
								viewport={{ once: true, amount: 0.15 }}
								whileHover={prefersReducedMotion ? undefined : { y: -8 }}
								transition={{
									duration: 0.35,
									delay: prefersReducedMotion ? 0 : (index % 4) * 0.05,
									ease: 'easeOut',
								}}
							>
								<div
									className="home-menu-card-art"
									style={{ '--pizza-accent': item.coloreHex }}
									aria-hidden="true"
								>
									<span>{item.categoria}</span>
									<div className="home-menu-card-plate" />
								</div>
								<div className="home-menu-card-content">
									<div className="home-menu-card-heading">
										<div>
											<p className="menu-card-category">{item.categoria}</p>
											<h3>{item.nome}</h3>
										</div>
										<strong className="home-menu-price">
											{priceFormatter.format(item.prezzo)}
										</strong>
									</div>
									{item.descrizione && <p>{item.descrizione}</p>}
									{item.ingredienti.length > 0 && (
										<div
											className="home-menu-ingredients"
											aria-label={t('home.ingredientsLabel')}
										>
											{item.ingredienti.map((ingredient) => (
												<span key={ingredient}>{ingredient}</span>
											))}
										</div>
									)}
								</div>
							</motion.article>
						))}
					</div>
				</div>
			</section>

			<section className="home-workshop-section" aria-labelledby="home-workshop-title">
				<div className="container">
					<div className="section-heading">
						<span className="section-eyebrow">{t('home.workshopEyebrow')}</span>
						<h2 id="home-workshop-title">{t('home.workshopTitle')}</h2>
						<p>{t('home.workshopIntro')}</p>
					</div>
					<div className="home-workshop-grid">
						{WORKSHOP_CARDS.map((card, index) => {
							const Icon = card.icon;

							return (
								<motion.article
									className="home-workshop-card"
									key={card.title}
									initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
									whileInView={
										prefersReducedMotion ? undefined : { opacity: 1, y: 0 }
									}
									viewport={{ once: true, amount: 0.2 }}
									whileHover={prefersReducedMotion ? undefined : { y: -6 }}
									transition={{
										duration: 0.4,
										delay: prefersReducedMotion ? 0 : index * 0.08,
										ease: 'easeOut',
									}}
								>
									<div
										className={`home-workshop-art home-workshop-art--${card.illustration}`}
										aria-hidden="true"
									>
										<span className="home-workshop-art-icon">
											<Icon size={58} strokeWidth={1.35} />
										</span>
									</div>
									<div className="home-workshop-card-copy">
										<h3>{t(card.title)}</h3>
										<p>{t(card.description)}</p>
									</div>
								</motion.article>
							);
						})}
					</div>
				</div>
			</section>
		</>
	);
}
