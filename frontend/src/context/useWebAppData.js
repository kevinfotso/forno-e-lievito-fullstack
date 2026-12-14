import { useContext } from 'react';
import { WebAppDataContext } from './webAppDataContext.js';

export function useWebAppData() {
	const context = useContext(WebAppDataContext);

	if (context === null) {
		throw new Error('useWebAppData deve essere usato dentro WebAppDataProvider.');
	}

	return context;
}
