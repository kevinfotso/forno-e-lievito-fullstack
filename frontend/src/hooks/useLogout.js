import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWebAppData } from '../context/useWebAppData.js';
import { logoutAdmin } from '../services/ristoranteService.js';

export default function useLogout() {
	const navigate = useNavigate();
	const { clearPrivateAppData } = useWebAppData();

	return useCallback(async () => {
		if (window.confirm('Vuoi uscire dall’area staff?')) {
			try {
				await logoutAdmin();
				clearPrivateAppData();
				navigate('/login', { replace: true });
			} catch {
				window.alert('Non è stato possibile completare la disconnessione.');
			}
		}
	}, [clearPrivateAppData, navigate]);
}
