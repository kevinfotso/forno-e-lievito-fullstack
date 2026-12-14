import {
	useCallback,
	useEffect,
	useMemo,
	useState,
} from 'react';
import { LanguageContext } from './languageContext.js';
import {
	LANGUAGE_STORAGE_KEY,
	SUPPORTED_LANGUAGES,
	translations,
} from '../i18n/translations.js';

// This module intentionally exposes the context hook alongside its provider.
// oxlint-disable-next-line react/only-export-components
export { useLanguage } from './useLanguage.js';

function getInitialLanguage() {
	if (typeof window === 'undefined') {
		return 'it';
	}

	const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
	return SUPPORTED_LANGUAGES.includes(savedLanguage) ? savedLanguage : 'it';
}

function readTranslation(language, key) {
	return key.split('.').reduce((value, part) => value?.[part], translations[language]);
}

export function LanguageProvider({ children }) {
	const [lang, setLanguage] = useState(getInitialLanguage);

	const setLang = useCallback((nextLanguage) => {
		if (!SUPPORTED_LANGUAGES.includes(nextLanguage)) {
			throw new RangeError(`Unsupported language: ${nextLanguage}`);
		}

		setLanguage(nextLanguage);
	}, []);

	const t = useCallback(
		(key, params = {}) => {
			const value =
				readTranslation(lang, key) ??
				readTranslation('it', key) ??
				key;

			if (typeof value !== 'string') {
				return key;
			}

			return Object.entries(params).reduce(
				(text, [name, replacement]) =>
					text.replaceAll(`{${name}}`, String(replacement)),
				value,
			);
		},
		[lang],
	);

	useEffect(() => {
		window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
		document.documentElement.lang = lang;
		document.title = t('site.title');
		const description = document.querySelector('meta[name="description"]');
		if (description) {
			description.setAttribute('content', t('site.description'));
		}
	}, [lang, t]);

	const contextValue = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

	return (
		<LanguageContext.Provider value={contextValue}>
			{children}
		</LanguageContext.Provider>
	);
}
