import React from 'react'
import { useI18n } from '../i18n'
import { Link } from 'react-router-dom'

export default function TermsOfService() {
	const { t } = useI18n()

	return (
		<div style={{ maxWidth: 780, margin: '0 auto', padding: '2rem 1rem' }}>
			<h2>{t('terms', 'title')}</h2>
			<p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: '2rem' }}>
				{t('terms', 'lastUpdated')}: 2026-02-22
			</p>

			<div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
				<section>
					<h3>{t('terms', 'acceptanceTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'acceptanceText')}
					</p>
				</section>

				<section>
					<h3>{t('terms', 'descriptionTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'descriptionText')}
					</p>
				</section>

				<section>
					<h3>{t('terms', 'accountTitle')}</h3>
					<ul style={{ color: 'var(--muted)', lineHeight: 2, fontSize: '0.88rem', paddingLeft: '1.5rem' }}>
						<li>{t('terms', 'account1')}</li>
						<li>{t('terms', 'account2')}</li>
						<li>{t('terms', 'account3')}</li>
						<li>{t('terms', 'account4')}</li>
					</ul>
				</section>

				<section>
					<h3>{t('terms', 'conductTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
						{t('terms', 'conductIntro')}
					</p>
					<ul style={{ color: 'var(--muted)', lineHeight: 2, fontSize: '0.88rem', paddingLeft: '1.5rem' }}>
						<li>{t('terms', 'conduct1')}</li>
						<li>{t('terms', 'conduct2')}</li>
						<li>{t('terms', 'conduct3')}</li>
						<li>{t('terms', 'conduct4')}</li>
						<li>{t('terms', 'conduct5')}</li>
					</ul>
				</section>

				<section>
					<h3>{t('terms', 'gameTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'gameText')}
					</p>
				</section>

				<section>
					<h3>{t('terms', 'aiTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'aiText')}
					</p>
				</section>

				<section>
					<h3>{t('terms', 'ipTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'ipText')}
					</p>
				</section>

				<section>
					<h3>{t('terms', 'terminationTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'terminationText')}
					</p>
				</section>

				<section>
					<h3>{t('terms', 'disclaimerTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'disclaimerText')}
					</p>
				</section>

				<section>
					<h3>{t('terms', 'liabilityTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'liabilityText')}
					</p>
				</section>

				<section>
					<h3>{t('terms', 'changesTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'changesText')}
					</p>
				</section>

				<section>
					<h3>{t('terms', 'contactTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('terms', 'contactText')} <Link to="/privacy" style={{ color: 'var(--primary)' }}>{t('terms', 'privacyLink')}</Link>.
					</p>
				</section>
			</div>
		</div>
	)
}
