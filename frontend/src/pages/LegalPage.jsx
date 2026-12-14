import { useLanguage } from '../context/LanguageContext.jsx';

const legalDocuments = {
	privacy: {
		title: 'legal.privacy.title',
		intro: 'legal.privacy.intro',
		sections: [
			['legal.privacy.ownerTitle', 'legal.privacy.ownerBody'],
			['legal.privacy.dataTitle', 'legal.privacy.dataBody'],
			['legal.privacy.retentionTitle', 'legal.privacy.retentionBody'],
			['legal.privacy.rightsTitle', 'legal.privacy.rightsBody'],
		],
	},
	cookies: {
		title: 'legal.cookies.title',
		intro: 'legal.cookies.intro',
		sections: [
			['legal.cookies.technicalTitle', 'legal.cookies.technicalBody'],
			['legal.cookies.thirdPartyTitle', 'legal.cookies.thirdPartyBody'],
			['legal.cookies.preferencesTitle', 'legal.cookies.preferencesBody'],
		],
	},
};

export default function LegalPage({ document }) {
	const content = legalDocuments[document];
	const { t } = useLanguage();

	if (!content) {
		return null;
	}

	return (
		<main className="legal-page">
			<div className="container legal-content">
				<p className="legal-eyebrow">{t('legal.eyebrow')}</p>
				<h1>{t(content.title)}</h1>
				<p className="legal-draft-notice" role="note">
					{t('legal.draft')}
				</p>
				<p className="legal-intro">{t(content.intro)}</p>
				<div className="legal-sections">
					{content.sections.map(([title, body]) => (
						<section className="legal-section" key={title}>
							<h2>{t(title)}</h2>
							<p>{t(body)}</p>
						</section>
					))}
				</div>
			</div>
		</main>
	);
}
