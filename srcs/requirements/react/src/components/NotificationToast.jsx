import React, { useEffect, useState } from 'react'
import { useGamification } from '../gamification'
import { useGameSettings } from '../gameSettings'

export default function NotificationToast() {
	const { notifications, removeNotification } = useGamification()
	const { settings } = useGameSettings()

	if (!settings.notifications) return null

	return (
		<div className="gamification-toast-container">
			{notifications.map(notification => (
				<ToastItem
					key={notification.id}
					notification={notification}
					onClose={() => removeNotification(notification.id)}
				/>
			))}
		</div>
	)
}

function ToastItem({ notification, onClose }) {
	const [visible, setVisible] = useState(false)

	useEffect(() => {
		setTimeout(() => setVisible(true), 10)

		const timer = setTimeout(() => {
			setVisible(false)
			setTimeout(onClose, 300)
		}, 3700)

		return () => clearTimeout(timer)
	}, [onClose])

	const getTypeClass = () => {
		switch (notification.type) {
			case 'levelup': return 'toast-levelup'
			case 'achievement': return 'toast-achievement'
			case 'best': return 'toast-best'
			case 'xp': return 'toast-xp'
			default: return ''
		}
	}

	return (
		<div
			className={`gamification-toast ${getTypeClass()} ${visible ? 'visible' : ''}`}
			onClick={onClose}
		>
			<span className="toast-icon">{notification.icon}</span>
			<div className="toast-content">
				<span className="toast-message">{notification.message}</span>
				{notification.description && (
					<span className="toast-description">{notification.description}</span>
				)}
			</div>
		</div>
	)
}
