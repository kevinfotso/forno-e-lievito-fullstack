import { useEffect, useRef, useState } from 'react';
import Footer from './components/Footer.jsx';
import Header from './components/Header.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import HomePage from './pages/HomePage.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import PrenotazionePage from './pages/PrenotazionePage.jsx';
import { useWebAppData } from './context/useWebAppData.js';
import LegalPage from './pages/LegalPage.jsx';
import PizzaChatWidget from './components/PizzaChatWidget.jsx';

export default function App() {
	const { downloadAllAppData } = useWebAppData();
	const { pathname } = useLocation();
	const [pizzeOrdine, setPizzeOrdine] = useState([]);
	const nextPizzaId = useRef(1);
	const showPizzaChat = !pathname.startsWith('/admin') && pathname !== '/login';

	useEffect(() => {
		void downloadAllAppData();
	}, [downloadAllAppData]);

	function addPizza(pizza) {
		setPizzeOrdine((current) => [
			...current,
			{ ...pizza, id: nextPizzaId.current++ },
		]);
	}

	function removePizza(pizzaId) {
		setPizzeOrdine((current) => current.filter((pizza) => pizza.id !== pizzaId));
	}

	return (
		<>
			<Header cartCount={pizzeOrdine.length} />
			<Routes>
				<Route path="/" element={<HomePage onAddPizza={addPizza} />} />
				<Route
					path="/prenota"
					element={
						<PrenotazionePage
							pizzeOrdine={pizzeOrdine}
							onAddPizza={addPizza}
							onRemovePizza={removePizza}
							onClearOrder={() => setPizzeOrdine([])}
						/>
					}
				/>
				<Route
					path="/admin"
					element={
						<ProtectedRoute>
							<AdminDashboard />
						</ProtectedRoute>
					}
				/>
				<Route path="/login" element={<Login />} />
				<Route path="/registrati" element={<Register />} />
				<Route
					path="/privacy-policy"
					element={<LegalPage document="privacy" />}
				/>
				<Route path="/privacy" element={<LegalPage document="privacy" />} />
				<Route
					path="/cookie-policy"
					element={<LegalPage document="cookies" />}
				/>
				<Route path="/cookie" element={<LegalPage document="cookies" />} />
				<Route path="*" element={<Navigate to="/" replace />} />
			</Routes>
			<Footer />
			{showPizzaChat && <PizzaChatWidget />}
		</>
	);
}
