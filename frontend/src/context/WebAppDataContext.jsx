import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { WebAppDataContext } from './webAppDataContext.js';
import {
	clearAdminSessionHint,
	hasAdminSessionHint,
} from '../api/adminSessionHint.js';
import {
	getAdminContatti,
	getAdminPrenotazioni,
	getAdminSession,
	getAllCategorie,
	getAllProdotti,
} from '../services/ristoranteService.js';

const initialWebAppData = {
	prodotti: [],
	categorie: [],
	prenotazioni: [],
	contatti: [],
	sessionValid: false,
	loading: true,
	error: null,
};

export function WebAppDataProvider({ children }) {
	const [webAppData, setWebAppData] = useState(initialWebAppData);
	const inFlightRequest = useRef(null);
	const requestVersion = useRef(0);

	const downloadAllAppData = useCallback((force = false) => {
		if (inFlightRequest.current && !force) {
			return inFlightRequest.current.promise;
		}

		const currentRequestVersion = ++requestVersion.current;
		setWebAppData((currentData) => ({
			...currentData,
			loading: true,
			error: null,
		}));

		const request = (async () => {
			try {
				const sessionCheck = hasAdminSessionHint()
					? getAdminSession()
						.then(() => true)
						.catch((error) => {
							if (error.response?.status === 401) {
								clearAdminSessionHint();
								return false;
							}
							throw error;
						})
					: Promise.resolve(false);
				const [prodotti, categorie, sessionValid] = await Promise.all([
					getAllProdotti({ sortBy: 'nome', sortDir: 'asc' }),
					getAllCategorie({ sortBy: 'nome', sortDir: 'asc' }),
					sessionCheck,
				]);
				const [prenotazioni, contatti] = sessionValid
					? await Promise.all([getAdminPrenotazioni(), getAdminContatti()])
					: [[], []];

				if (currentRequestVersion === requestVersion.current) {
					setWebAppData({
						prodotti,
						categorie,
						prenotazioni,
						contatti,
						sessionValid,
						loading: false,
						error: null,
					});
				}
			} catch (error) {
				if (currentRequestVersion === requestVersion.current) {
					setWebAppData((currentData) => ({
						...currentData,
						loading: false,
						error,
					}));
				}
			} finally {
				if (inFlightRequest.current?.version === currentRequestVersion) {
					inFlightRequest.current = null;
				}
			}
		})();

		inFlightRequest.current = {
			version: currentRequestVersion,
			promise: request,
		};
		return request;
	}, []);

	const clearPrivateAppData = useCallback(() => {
		requestVersion.current += 1;
		inFlightRequest.current = null;
		clearAdminSessionHint();
		setWebAppData((currentData) => ({
			...currentData,
			prenotazioni: [],
			contatti: [],
			sessionValid: false,
			loading: false,
			error: null,
		}));
	}, []);

	useEffect(() => {
		function handleAuthExpired() {
			clearPrivateAppData();
		}

		window.addEventListener('auth:expired', handleAuthExpired);
		return () => window.removeEventListener('auth:expired', handleAuthExpired);
	}, [clearPrivateAppData]);

	const value = useMemo(
		() => ({ webAppData, downloadAllAppData, clearPrivateAppData }),
		[webAppData, downloadAllAppData, clearPrivateAppData],
	);

	return (
		<WebAppDataContext.Provider value={value}>
			{children}
		</WebAppDataContext.Provider>
	);
}
