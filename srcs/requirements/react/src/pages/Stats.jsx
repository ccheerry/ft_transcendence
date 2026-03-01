import React, { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'

export default function Stats(){
	const { isAuthenticated, authFetch } = useAuth()
	const { t } = useI18n();
	const [rows, setRows] = useState([])

	const placeholderRows = useMemo(() => (
		Array.from({ length: 10 }).map((_, i) => ({
			pos: i + 1,
			user: '-',
			score: 0,
		}))
	), [])

	useEffect(() => {
		let cancelled = false

		async function loadLeaderboard(){
			try {
				const res = isAuthenticated
					? await authFetch('/api/stats')
					: await fetch('/api/stats')
				if (!res) {
					if (!cancelled) setRows(placeholderRows)
					return
				}
				if (!res.ok) {
					if (res.status === 404) {
					}
					throw new Error(`HTTP ${res.status}`)
				}
				const data = await res.json()
				if (!Array.isArray(data)) {
					if (!cancelled) setRows(placeholderRows)
					return
				}

				const normalized = data.map((r, i) => ({
					pos: i + 1,
					user: r?.username ?? '-',
					score: Number.isFinite(r?.total_score) ? r.total_score : 0,
				}))

				if (!cancelled) setRows(normalized)
			} catch (e) {
				if (!cancelled) setRows(placeholderRows)
			}
		}

		loadLeaderboard()
		return () => { cancelled = true }
	}, [isAuthenticated, authFetch, placeholderRows])

	const displayRows = rows.length ? rows : placeholderRows

	return (
		<div className="card">
			<h2>{t('stats','title')}</h2>
			<div className="table-wrap">
								<table className="leaderboard">
									<colgroup>
										<col style={{width: '20%'}} />
										<col style={{width: '40%'}} />
										<col style={{width: '40%'}} />
									</colgroup>
					<thead>
						<tr>
							<th>{t('stats','position')}</th>
							<th>{t('stats','user')}</th>
							<th>{t('stats','score')}</th>
						</tr>
					</thead>
					<tbody>
						{displayRows.map(r=> (
							<tr key={r.pos}>
								<td>{r.pos}</td>
								<td>{r.user}</td>
								<td>{r.score}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	)
}
