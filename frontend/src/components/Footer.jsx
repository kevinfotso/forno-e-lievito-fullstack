import { Link } from 'react-router-dom';
import { Clock3, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

const currentYear = new Date().getFullYear();

export default function Footer() {
	const { t } = useLanguage();

	return (
		<footer className="site-footer" id="contatti">
			<div className="container footer-content">
				<div className="footer-main">
					<section className="footer-brand-block" aria-label={t('footer.brandAria')}>
						<Link to="/" className="footer-brand">
							<strong>Forno <span>&amp; Lievito</span></strong>
							<small>{t('site.tagline')}</small>
						</Link>
						<p>{t('footer.description')}</p>
					</section>

					<section className="footer-column" aria-labelledby="footer-hours">
						<h2 id="footer-hours" className="footer-heading">
							<Clock3 size={16} aria-hidden="true" />
							{t('footer.hours')}
						</h2>
						<p className="footer-hours-days">{t('footer.days')}</p>
						<p>12:00–14:30</p>
						<p>19:00–23:30</p>
						<p className="footer-muted">{t('footer.closed')}</p>
					</section>

					<section className="footer-column" aria-labelledby="footer-address">
						<h2 id="footer-address" className="footer-heading">
							<MapPin size={16} aria-hidden="true" />
							{t('footer.place')}
						</h2>
						<address>
							{t('footer.addressLine')}
							<br />
							{t('footer.addressCity')}
						</address>
						<a className="footer-contact-link" href="tel:+390332000000">
							<Phone size={15} aria-hidden="true" />
							+39 0332 000000
						</a>
					</section>

					<section className="footer-column footer-booking" aria-labelledby="footer-booking">
						<h2 id="footer-booking" className="footer-heading">
							{t('footer.yourEvening')}
						</h2>
						<p>{t('footer.bookingPrompt')}</p>
						<Link
							className="footer-booking-link"
							to="/prenota#prenotazione-form"
						>
							{t('footer.book')} <span aria-hidden="true">→</span>
						</Link>
					</section>
				</div>

				<div className="footer-bottom">
					<p className="footer-note">
						{t('footer.pendingNote')}
					</p>
					<nav className="footer-legal-links" aria-label={t('footer.legalAria')}>
						<Link to="/privacy">{t('footer.privacy')}</Link>
						<Link to="/cookie">{t('footer.cookies')}</Link>
					</nav>
					<p className="footer-copyright">
						© {currentYear} Forno &amp; Lievito
					</p>
				</div>
			</div>
		</footer>
	);
}
