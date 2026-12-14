import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Register() {
	const { t } = useLanguage();

	return (
		<main className="auth-page">
			<section className="auth-card" aria-labelledby="register-title">
				<span className="section-eyebrow">{t('auth.account')}</span>
				<h1 id="register-title">{t('auth.registerTitle')}</h1>
				<p>{t('auth.registerIntro')}</p>
				<p className="registration-note">{t('auth.registerNote')}</p>
				<Link className="btn-primary auth-submit auth-link-button" to="/login">
					{t('auth.backToLogin')}
				</Link>
			</section>
		</main>
	);
}
