import React from 'react'
import { Link } from 'react-router-dom'
import { useI18n } from '../i18n'
import { useAuth } from '../auth'

export default function Footer() {
	const { t } = useI18n()
	const { isAuthenticated } = useAuth()

	return (
		<footer className="site-footer">
			<div className="footer-links">
				<Link to="/privacy">{t('footer', 'privacy')}</Link>
				<span className="footer-sep">|</span>
				<Link to="/terms">{t('footer', 'terms')}</Link>
				{isAuthenticated && (
					<>
						<span className="footer-sep">|</span>
						<Link to="/gdpr">{t('footer', 'gdpr')}</Link>
					</>
				)}
			</div>
			<p className="footer-copy">&copy; 2026 ft_transcendence &mdash; 42 Madrid</p>
		</footer>
	)
}
