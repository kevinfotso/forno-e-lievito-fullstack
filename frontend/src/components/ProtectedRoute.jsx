import { Navigate } from 'react-router-dom';
import { useWebAppData } from '../context/useWebAppData.js';

export default function ProtectedRoute({ children }) {
	const { webAppData } = useWebAppData();

	if (webAppData.loading) {
		return <p role="status">Verifica della sessione…</p>;
	}

	if (!webAppData.sessionValid) {
		return <Navigate to="/login" replace />;
	}

	return children;
}
