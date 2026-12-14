import axios from 'axios';
import { clearAdminSessionHint } from './adminSessionHint.js';

const client = axios.create({
	baseURL: '/api',
	withCredentials: true,
});

let csrfToken = null;
const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export async function getCsrfToken() {
	if (!csrfToken) {
		const response = await client.get('/auth/csrf');
		csrfToken = response.data.token;
	}

	return csrfToken;
}

client.interceptors.request.use(async (config) => {
	if (unsafeMethods.has(config.method.toUpperCase())) {
		config.headers['X-XSRF-TOKEN'] = await getCsrfToken();
	}

	return config;
});

client.interceptors.response.use(
	(response) => response,
	(error) => {
		const requestUrl = error.config?.url ?? '';
		const isAuthEndpoint = /\/auth\/(token|logout|csrf)$/.test(requestUrl);
		const isSessionProbe = /\/admin\/session$/.test(requestUrl);

		if (error.response?.status === 401 && isSessionProbe) {
			clearAdminSessionHint();
		}

		if (error.response?.status === 401 && !isAuthEndpoint && !isSessionProbe) {
			csrfToken = null;
			clearAdminSessionHint();
			if (typeof window !== 'undefined') {
				window.dispatchEvent(new Event('auth:expired'));
			}
		}

		if (error.response?.status === 403) {
			csrfToken = null;
		}

		return Promise.reject(error);
	},
);

export default client;
