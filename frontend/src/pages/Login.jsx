import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWebAppData } from '../context/useWebAppData.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { setAdminSessionHint } from '../api/adminSessionHint.js';
import { loginAdmin } from '../services/ristoranteService.js';

export default function Login() {
	const { t } = useLanguage();
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const [error, setError] = useState('');
	const [submitting, setSubmitting] = useState(false);
	const navigate = useNavigate();
	const { downloadAllAppData } = useWebAppData();

	async function handleSubmit(event) {
		event.preventDefault();
		setError('');
		setSubmitting(true);

		try {
			const session = await loginAdmin({ username, password });
			setAdminSessionHint(session.expiresIn);
			await downloadAllAppData(true);
			navigate('/admin', { replace: true });
		} catch (requestError) {
			if (requestError?.response?.status === 401) {
				setError('auth.loginInvalid');
			} else {
				setError('auth.loginError');
			}
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<main className="auth-page">
			<section className="auth-card" aria-labelledby="login-title">
				<span className="section-eyebrow">{t('auth.staffArea')}</span>
				<h1 id="login-title">{t('auth.loginTitle')}</h1>
				<p>{t('auth.loginIntro')}</p>

				<form className="auth-form" onSubmit={handleSubmit}>
					<label className="form-field">
						<span>{t('auth.username')}</span>
						<input
							type="text"
							name="username"
							autoComplete="username"
							required
							value={username}
							onChange={(event) => setUsername(event.target.value)}
						/>
					</label>

					<label className="form-field">
						<span>{t('auth.password')}</span>
						<input
							type="password"
							name="password"
							autoComplete="current-password"
							required
							value={password}
							onChange={(event) => setPassword(event.target.value)}
						/>
					</label>

					{error && (
						<p className="form-error" role="alert">
							{t(error)}
						</p>
					)}

					<button className="btn-primary auth-submit" type="submit" disabled={submitting}>
						{submitting ? t('auth.loginLoading') : t('auth.login')}
					</button>
				</form>

				<p className="auth-alternative">
					{t('auth.noCredentials')}{' '}
					<Link to="/registrati">{t('auth.registerInfo')}</Link>
				</p>
			</section>
		</main>
	);
}
