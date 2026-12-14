const ADMIN_SESSION_HINT_KEY = 'forno_lievito_admin_session_expires_at';

export function hasAdminSessionHint() {
	if (typeof window === 'undefined') {
		return false;
	}

	const expiresAt = Number(window.localStorage.getItem(ADMIN_SESSION_HINT_KEY));
	if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
		window.localStorage.removeItem(ADMIN_SESSION_HINT_KEY);
		return false;
	}

	return true;
}

export function setAdminSessionHint(expiresInSeconds) {
	if (!Number.isFinite(expiresInSeconds) || expiresInSeconds <= 0) {
		throw new RangeError('A positive session duration is required.');
	}

	if (typeof window !== 'undefined') {
		const expiresAt = Date.now() + expiresInSeconds * 1000;
		window.localStorage.setItem(ADMIN_SESSION_HINT_KEY, String(expiresAt));
	}
}

export function clearAdminSessionHint() {
	if (typeof window !== 'undefined') {
		window.localStorage.removeItem(ADMIN_SESSION_HINT_KEY);
	}
}
