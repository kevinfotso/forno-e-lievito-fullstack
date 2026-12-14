import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Globe, Menu, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';

const navigationItems = [
	{ id: 'home', key: 'nav.home', to: '/' },
	{ id: 'menu', key: 'nav.menu', to: '/#menu' },
	{ id: 'pizza', key: 'nav.pizza', to: '/prenota#pizza-builder' },
	{ id: 'contacts', key: 'nav.contacts', to: '/#contatti' },
];

function LanguageSelector({ className = '' }) {
	const { lang, setLang, t } = useLanguage();

	return (
		<label className={`language-switcher ${className}`.trim()}>
			<Globe size={16} aria-hidden="true" />
			<span className="sr-only">{t('language.label')}</span>
			<select
				aria-label={t('language.label')}
				onChange={(event) => setLang(event.target.value)}
				value={lang}
			>
				<option value="it">IT</option>
				<option value="fr">FR</option>
				<option value="en">EN</option>
			</select>
		</label>
	);
}

function BookingCta({ cartCount, onNavigate, className = '', active = false }) {
	const prefersReducedMotion = useReducedMotion();
	const { t } = useLanguage();
	const pizzaWord = cartCount === 1 ? t('nav.pizzaOne') : t('nav.pizzaMany');

	return (
		<motion.div
			className={`nav-cta-wrap ${className}`.trim()}
			whileHover={prefersReducedMotion ? undefined : { y: -1, scale: 1.025 }}
			whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
			transition={{ duration: 0.16, ease: 'easeOut' }}
		>
			<Link
				className={`nav-booking-cta${active ? ' is-active' : ''}`}
				to="/prenota#prenotazione-form"
				onClick={onNavigate}
				aria-label={`${t('nav.bookTable')}${cartCount > 0 ? `, ${t('nav.orderCount', { count: cartCount, item: pizzaWord })}` : ''}`}
			>
				<span>{t('nav.bookTable')}</span>
				{cartCount > 0 && (
					<span className="nav-cart-badge" aria-hidden="true">
						{cartCount}
					</span>
				)}
			</Link>
		</motion.div>
	);
}

export default function Header({ cartCount = 0 }) {
	const [menuOpen, setMenuOpen] = useState(false);
	const { pathname, hash } = useLocation();
	const prefersReducedMotion = useReducedMotion();
	const { t } = useLanguage();
	const bookingActive =
		pathname === '/prenota' && hash === '#prenotazione-form';

	function isActive(itemId) {
		if (itemId === 'home') {
			return pathname === '/' && (hash === '' || hash === '#home');
		}

		if (itemId === 'menu') {
			return pathname === '/' && hash === '#menu';
		}

		if (itemId === 'contacts') {
			return pathname === '/' && hash === '#contatti';
		}

		return pathname === '/prenota' && hash !== '#prenotazione-form';
	}

	function closeMenu() {
		setMenuOpen(false);
	}

	function renderNavigation(className) {
		return (
			<ul className={className}>
				{navigationItems.map((item) => {
					const active = isActive(item.id);

					return (
						<li key={item.id}>
							<Link
								to={item.to}
								className={`nav-main-link${active ? ' is-active' : ''}`}
								aria-current={active ? 'page' : undefined}
								onClick={closeMenu}
							>
								{t(item.key)}
							</Link>
						</li>
					);
				})}
			</ul>
		);
	}

	return (
		<header className="site-header site-header-modern">
			<nav
				className="navbar navbar-modern container"
				aria-label={t('nav.aria')}
			>
				<Link to="/" className="nav-brand" onClick={closeMenu}>
					<span className="nav-brand-mark" aria-hidden="true">
						<span />
					</span>
					<span className="nav-brand-copy">
						<strong>
							Forno <span>&amp; Lievito</span>
						</strong>
						<small>{t('site.tagline')}</small>
					</span>
				</Link>

				{renderNavigation('nav-main-links')}

				<div className="nav-actions">
					<LanguageSelector className="language-switcher-desktop" />
					<BookingCta
						className="nav-cta-desktop"
						cartCount={cartCount}
						onNavigate={closeMenu}
						active={bookingActive}
					/>
					<button
						className="nav-mobile-toggle"
						type="button"
						aria-expanded={menuOpen}
						aria-controls="mobile-primary-nav"
						aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
						onClick={() => setMenuOpen((isOpen) => !isOpen)}
					>
						{menuOpen ? <X size={22} /> : <Menu size={22} />}
					</button>
				</div>
			</nav>

			<AnimatePresence initial={false}>
				{menuOpen && (
					<motion.div
						className="nav-mobile-panel"
						id="mobile-primary-nav"
						initial={
							prefersReducedMotion
								? false
								: { opacity: 0, height: 0, y: -8 }
						}
						animate={{ opacity: 1, height: 'auto', y: 0 }}
						exit={
							prefersReducedMotion
								? { opacity: 0 }
								: { opacity: 0, height: 0, y: -8 }
						}
						transition={{
							duration: prefersReducedMotion ? 0.01 : 0.22,
							ease: 'easeOut',
						}}
					>
						<div className="container nav-mobile-panel-inner">
							{renderNavigation('nav-mobile-links')}
							<BookingCta
								className="nav-cta-mobile"
								cartCount={cartCount}
								onNavigate={closeMenu}
								active={bookingActive}
							/>
							<LanguageSelector className="language-switcher-mobile" />
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</header>
	);
}
