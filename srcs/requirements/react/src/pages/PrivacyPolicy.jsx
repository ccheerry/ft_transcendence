import React from 'react'
import { useI18n } from '../i18n'
import { Link } from 'react-router-dom'

export default function PrivacyPolicy() {
	const { t } = useI18n()

	return (
		<div style={{ maxWidth: 780, margin: '0 auto', padding: '2rem 1rem' }}>
			<h2>{t('privacy', 'title')}</h2>
			<p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: '2rem' }}>
				{t('privacy', 'lastUpdated')}: 2026-02-22
			</p>

			<div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
				<section>
					<h3>{t('privacy', 'introTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('privacy', 'introText')}
					</p>
				</section>

				<section>
					<h3>{t('privacy', 'dataCollectedTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
						{t('privacy', 'dataCollectedIntro')}
					</p>
					<ul style={{ color: 'var(--muted)', lineHeight: 2, fontSize: '0.88rem', paddingLeft: '1.5rem' }}>
						<li><strong>{t('privacy', 'dataAccount')}</strong>: {t('privacy', 'dataAccountDesc')}</li>
						<li><strong>{t('privacy', 'dataGame')}</strong>: {t('privacy', 'dataGameDesc')}</li>
						<li><strong>{t('privacy', 'dataFriends')}</strong>: {t('privacy', 'dataFriendsDesc')}</li>
						<li><strong>{t('privacy', 'dataTechnical')}</strong>: {t('privacy', 'dataTechnicalDesc')}</li>
					</ul>
				</section>

				<section>
					<h3>{t('privacy', 'purposeTitle')}</h3>
					<ul style={{ color: 'var(--muted)', lineHeight: 2, fontSize: '0.88rem', paddingLeft: '1.5rem' }}>
						<li>{t('privacy', 'purpose1')}</li>
						<li>{t('privacy', 'purpose2')}</li>
						<li>{t('privacy', 'purpose3')}</li>
						<li>{t('privacy', 'purpose4')}</li>
						<li>{t('privacy', 'purpose5')}</li>
					</ul>
				</section>

				<section>
					<h3>{t('privacy', 'storageTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('privacy', 'storageText')}
					</p>
				</section>

				<section>
					<h3>{t('privacy', 'securityTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('privacy', 'securityText')}
					</p>
				</section>

				<section>
					<h3>{t('privacy', 'rightsTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem', marginBottom: '0.5rem' }}>
						{t('privacy', 'rightsIntro')}
					</p>
					<ul style={{ color: 'var(--muted)', lineHeight: 2, fontSize: '0.88rem', paddingLeft: '1.5rem' }}>
						<li>{t('privacy', 'right1')}</li>
						<li>{t('privacy', 'right2')}</li>
						<li>{t('privacy', 'right3')}</li>
						<li>{t('privacy', 'right4')}</li>
					</ul>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem', marginTop: '0.5rem' }}>
						{t('privacy', 'rightsGdpr')} <Link to="/gdpr" style={{ color: 'var(--primary)' }}>{t('privacy', 'gdprLink')}</Link>.
					</p>
				</section>

				<section>
					<h3>{t('privacy', 'thirdPartyTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('privacy', 'thirdPartyText')}
					</p>
				</section>

				<section>
					<h3>{t('privacy', 'cookiesTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('privacy', 'cookiesText')}
					</p>
				</section>

				<section>
					<h3>{t('privacy', 'changesTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('privacy', 'changesText')}
					</p>
				</section>

				<section>
					<h3>{t('privacy', 'contactTitle')}</h3>
					<p style={{ color: 'var(--muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>
						{t('privacy', 'contactText')}
					</p>
				</section>
			</div>
		</div>
	)
}
