import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Play from './pages/Play'
import Stats from './pages/Stats'
import Settings from './pages/Settings'
import OAuthCallback from './pages/OAuthCallback'
import Gamification from './pages/Gamification'
import Analytics from './pages/Analytics'
import Gdpr from './pages/Gdpr'
import PrivacyPolicy from './pages/PrivacyPolicy'
import TermsOfService from './pages/TermsOfService'
import Friends from './pages/Friends'
import { I18nProvider } from './i18n'
import { AuthProvider, useAuth } from './auth'
import { GameSettingsProvider } from './gameSettings'
import { GamificationProvider } from './gamification'
import NotificationToast from './components/NotificationToast'
import Nav from './components/Nav'
import Footer from './components/Footer'
import Assistant from './components/Assistant'

// Guard: solo usuarios NO autenticados (login, register)
// Si ya está autenticado → lleva a /stats
function GuestRoute({ children }) {
	const { isAuthenticated, authLoading } = useAuth()
	if (authLoading) return null
	if (isAuthenticated) return <Navigate to="/stats" replace />
	return children
}

// Guard: solo usuarios autenticados (profile, play, friends, etc.)
// Si no está autenticado → lleva a /login
function PrivateRoute({ children }) {
	const { isAuthenticated, authLoading } = useAuth()
	if (authLoading) return null
	if (!isAuthenticated) return <Navigate to="/login" replace />
	return children
}

// redirect default en caso de error/logout
function LandingRedirect() {
	const { isAuthenticated, authLoading } = useAuth()
	if (authLoading) return null
	return <Navigate to={isAuthenticated ? "/stats" : "/register"} replace />
}

export default function App() {
	return (
		<I18nProvider>
			<AuthProvider>
				<GamificationProvider>
					<GameSettingsProvider>
						<Nav />
						<main className="container">
							<Routes>
								<Route path="/" element={<LandingRedirect />} />
								<Route path="/login" element={<GuestRoute><Login /></GuestRoute>} />
								<Route path="/register" element={<GuestRoute><Register /></GuestRoute>} />
								<Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
								<Route path="/play" element={<PrivateRoute><Play /></PrivateRoute>} />
								<Route path="/friends" element={<PrivateRoute><Friends /></PrivateRoute>} />
								<Route path="/achievements" element={<PrivateRoute><Gamification /></PrivateRoute>} />
								<Route path="/analytics" element={<PrivateRoute><Analytics /></PrivateRoute>} />
								<Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
								<Route path="/gdpr" element={<PrivateRoute><Gdpr /></PrivateRoute>} />
								<Route path="/stats" element={<PrivateRoute><Stats /></PrivateRoute>} />
								<Route path="/auth/callback" element={<OAuthCallback />} />
								<Route path="/privacy" element={<PrivacyPolicy />} />
								<Route path="/terms" element={<TermsOfService />} />
								<Route path="*" element={<LandingRedirect />} />
							</Routes>
						</main>
						<Footer />
						<NotificationToast />
						<Assistant />
					</GameSettingsProvider>
				</GamificationProvider>
			</AuthProvider>
		</I18nProvider>
	)
}
