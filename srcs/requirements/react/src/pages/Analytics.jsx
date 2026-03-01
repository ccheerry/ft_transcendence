import React, { useState, useEffect, useRef, useCallback } from 'react'
import {
	LineChart, Line,
	BarChart, Bar,
	PieChart, Pie, Cell,
	XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { useAuth } from '../auth'
import { useI18n } from '../i18n'

// ─── Constants ────────────────────────────────────────────────────────────────

const DIFF_COLORS = {
	Easy:   'rgba(75, 192, 192, 0.9)',
	Normal: 'rgba(54, 162, 235, 0.9)',
	Hard:   'rgba(255, 99, 132, 0.9)'
}

const DIFFICULTY_KEYS = {
	Easy: 'easy',
	Normal: 'normal',
	Hard: 'hard'
}

const CHART_TOOLTIP_STYLE = {
	background:   '#0b1220',
	border:       '1px solid rgba(255,255,255,0.1)',
	borderRadius: 8,
	color:        '#e2e8f0',
	fontSize:     13
}

const TICK_STYLE = { fill: '#94a3b8', fontSize: 11 }

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildQueryString({ range, difficulty, start_date, end_date }) {
	const p = new URLSearchParams()
	p.set('range', range)
	if (difficulty.length) p.set('difficulty', difficulty.join(','))
	if (range === 'custom') {
		if (start_date) p.set('start_date', start_date)
		if (end_date)   p.set('end_date',   end_date)
	}
	return p.toString()
}

function downloadBlob(content, filename, type) {
	const blob = new Blob([content], { type })
	const url  = URL.createObjectURL(blob)
	const a    = document.createElement('a')
	a.href     = url
	a.download = filename
	a.click()
	URL.revokeObjectURL(url)
}

function dataToCSV(data) {
	let csv = 'date,avg_score,games_count\n'
	for (const r of (data?.timeline || []))
		csv += `${r.date},${r.avg_score},${r.games_count}\n`

	csv += '\nposition,label,score\n'
	const { labels = [], scores = [] } = data?.top_games_chart || {}
	labels.forEach((l, i) => { csv += `${i + 1},"${l}",${scores[i]}\n` })

	csv += '\ndifficulty,count\n'
	for (const d of (data?.difficulty_stats || []))
		csv += `${d.difficulty},${d.count}\n`

	return csv
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function EmptyChart({ msg }) {
	return (
		<p style={{ color: 'var(--muted)', textAlign: 'center', padding: '2rem 1rem', fontSize: '0.88rem' }}>
			{msg}
		</p>
	)
}

function StatusMessage({ text, color = '#f87171' }) {
	return (
		<p style={{ color, marginTop: '0.75rem', fontSize: '0.85rem' }}>{text}</p>
	)
}

// ─── Main component ───────────────────────────────────────────────────────────

const INITIAL_FILTERS = { range: 'all', difficulty: ['Easy', 'Normal', 'Hard'], start_date: '', end_date: '' }

export default function Analytics() {
	const { t } = useI18n()
	const { isAuthenticated, authFetch } = useAuth()

	const [filters,        setFilters]        = useState(INITIAL_FILTERS)
	const [pending,        setPending]        = useState(INITIAL_FILTERS)
	const [data,           setData]           = useState(null)
	const [loading,        setLoading]        = useState(false)
	const [error,          setError]          = useState(null)
	const [autoRefresh,    setAutoRefresh]    = useState(false)
	const [exportWorking,  setExportWorking]  = useState(false)

	const chartsRef  = useRef(null)
	const intervalRef = useRef(null)
	const dataRef = useRef(null)

	// ── Fetch ──────────────────────────────────────────────────────────────────

	const fetchData = useCallback(async (f, { silent = false } = {}) => {
		if (!silent) {
			setLoading(true)
			setError(null)
		}
		try {
			const res = await authFetch(`/api/analytics/graphs?${buildQueryString(f)}`)
			if (!res) return
			if (!res.ok) throw new Error(`HTTP ${res.status}`)
			const newData = await res.json()
			// If silent polling, only update when data changed to avoid UI flicker
			if (silent) {
				try {
					const prev = dataRef.current
					if (JSON.stringify(prev) !== JSON.stringify(newData)) {
						setData(newData)
						dataRef.current = newData
					}
				} catch (e) {
					// Fallback: update if comparison fails
					setData(newData)
					dataRef.current = newData
				}
			} else {
				setData(newData)
				dataRef.current = newData
			}
		} catch (e) {
			if (!silent) setError(e.message)
		} finally {
			if (!silent) setLoading(false)
		}
	}, [authFetch])

	// Fetch on filter change
	useEffect(() => {
		if (isAuthenticated) fetchData(filters)
	}, [filters, isAuthenticated, fetchData])

	// Auto-refresh polling
	useEffect(() => {
		if (intervalRef.current) clearInterval(intervalRef.current)
		if (autoRefresh) intervalRef.current = setInterval(() => fetchData(filters, { silent: true }), 1_000)
		return () => clearInterval(intervalRef.current)
	}, [autoRefresh, filters, fetchData])

	// ── Filters ────────────────────────────────────────────────────────────────

	function toggleDifficulty(d) {
		setPending(prev => {
			const has  = prev.difficulty.includes(d)
			const next = has ? prev.difficulty.filter(x => x !== d) : [...prev.difficulty, d]
			return { ...prev, difficulty: next.length ? next : prev.difficulty }
		})
	}

	function applyFilters() {
		if (pending.range === 'custom' && (!pending.start_date || !pending.end_date)) {
			setError(t('analytics', 'customRangeError'))
			return
		}
		setFilters(pending)
	}

	// ── Export ─────────────────────────────────────────────────────────────────

	function exportJSON() { downloadBlob(JSON.stringify(data, null, 2), 'analytics.json', 'application/json') }
	function exportCSV()  { downloadBlob(dataToCSV(data), 'analytics.csv', 'text/csv') }

	async function exportImage() {
		if (!chartsRef.current) return
		setExportWorking(true)
		try {
			const { default: html2canvas } = await import('html2canvas')
			const canvas = await html2canvas(chartsRef.current, { backgroundColor: '#080d18', scale: 2 })
			canvas.toBlob(blob => {
				const url = URL.createObjectURL(blob)
				const a   = document.createElement('a')
				a.href     = url
				a.download = `analytics_${new Date().toISOString().slice(0, 10)}.png`
				a.click()
				URL.revokeObjectURL(url)
			})
		} catch (e) { setError('Image export failed: ' + e.message) }
		finally { setExportWorking(false) }
	}

	// PDF export removed

	// ── Derived chart data ─────────────────────────────────────────────────────

	const timelineData = data?.timeline || []

	const barData = (data?.top_games_chart?.labels || []).map((label, i) => {
		// If label contains difficulty like "Game #6 (Hard)", translate the difficulty part
		let displayLabel = label
		const m = typeof label === 'string' && label.match(/^(.*)\s*\((Easy|Normal|Hard)\)\s*$/)
		if (m) {
			const diff = m[2]
			const displayDiff = t('settings', DIFFICULTY_KEYS[diff] || diff.toLowerCase())
			displayLabel = displayDiff
		}
		return {
			label: displayLabel,
			score: data.top_games_chart.scores[i],
			fill: data.top_games_chart.colors[i] || 'rgba(79,70,229,0.85)'
		}
	})

	const pieData = (data?.difficulty_stats || []).map(d => ({
		key: d.difficulty,
		name: d.difficulty,
		value: d.count,
		fill: DIFF_COLORS[d.difficulty] || d.color
	}))

	// ── Guard ──────────────────────────────────────────────────────────────────

	if (!isAuthenticated) {
		return (
			<div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
				<p>{t('analytics', 'loginRequired')}</p>
			</div>
		)
	}

	// ── Render ─────────────────────────────────────────────────────────────────

	return (
		<div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

			{/* ── FILTER PANEL ─────────────────────────────────────────────────── */}
			<div className="card">
				<h2 style={{ marginBottom: '1rem' }}>{t('analytics', 'title')}</h2>

				<div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'flex-end' }}>

					{/* Range selector */}
					<div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
						<label style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{t('analytics', 'range')}</label>
						<select
							value={pending.range}
							onChange={e => setPending(p => ({ ...p, range: e.target.value }))}
							style={{ width: 'auto', minWidth: 140 }}
						>
							<option value="all">{t('analytics', 'rangeAll')}</option>
							<option value="7days">{t('analytics', 'range7days')}</option>
							<option value="30days">{t('analytics', 'range30days')}</option>
							<option value="custom">{t('analytics', 'rangeCustom')}</option>
						</select>
					</div>

					{/* Difficulty toggles */}
					<div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
						<label style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{t('analytics', 'difficulty')}</label>
						<div style={{ display: 'flex', gap: '0.5rem' }}>
							{['Easy', 'Normal', 'Hard'].map(d => {
								const active = pending.difficulty.includes(d)
								const col    = DIFF_COLORS[d]
								return (
									<button
										key={d}
										onClick={() => toggleDifficulty(d)}
										style={{
											padding:     '0.35rem 0.75rem',
											borderRadius: 6,
											border:      `1px solid ${active ? col : 'rgba(255,255,255,0.08)'}`,
											background:  active ? col.replace('0.9', '0.18') : 'transparent',
											color:       active ? '#fff' : 'var(--muted)',
											cursor:      'pointer',
											fontSize:    '0.8rem',
											transition:  'all 0.15s ease'
										}}
									>
										{t('settings', DIFFICULTY_KEYS[d] || d.toLowerCase())}
									</button>
								)
							})}
						</div>
					</div>

					{/* Custom date range */}
					{pending.range === 'custom' && (
						<>
							<div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
								<label style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{t('analytics', 'startDate')}</label>
								<input
									type="date"
									className="date-input"
									value={pending.start_date}
									onChange={e => setPending(p => ({ ...p, start_date: e.target.value }))}
									style={{ width: 'auto' }}
								/>
							</div>
							<div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
								<label style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>{t('analytics', 'endDate')}</label>
								<input
									type="date"
									className="date-input"
									value={pending.end_date}
									onChange={e => setPending(p => ({ ...p, end_date: e.target.value }))}
									style={{ width: 'auto' }}
								/>
							</div>
						</>
					)}

					<button className="btn-primary" onClick={applyFilters}>
						{t('analytics', 'apply')}
					</button>

					{/* Auto-refresh */}
					<label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--muted)', cursor: 'pointer' }}>
						<input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
						{t('analytics', 'autoRefresh')}
					</label>
				</div>

				{error && <StatusMessage text={`⚠ ${error}`} />}
			</div>

			{/* ── EXPORT BAR ───────────────────────────────────────────────────── */}
			{data && (
				<div className="card" style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', alignItems: 'center' }}>
					<span style={{ fontSize: '0.8rem', color: 'var(--muted)', marginRight: '0.15rem' }}>
						{t('analytics', 'export')}:
					</span>
					{[
										{ label: 'JSON',           fn: exportJSON  },
										{ label: 'CSV',            fn: exportCSV   },
										{ label: t('analytics','exportImg'), fn: exportImage }
					].map(({ label, fn }) => (
						<button
							key={label}
							className="btn-primary"
							style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}
							onClick={fn}
							disabled={exportWorking}
						>
							{label}
						</button>
					))}
					{exportWorking && <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>⏳</span>}
				</div>
			)}

			{/* ── LOADING ──────────────────────────────────────────────────────── */}
			{loading && (
				<div className="card" style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted)' }}>
					⏳ {t('analytics', 'loading')}
				</div>
			)}

			{/* ── CHARTS ───────────────────────────────────────────────────────── */}
			{!loading && data && (
				<div ref={chartsRef} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

					{/* Line chart – Timeline avg score */}
					<div className="card">
						<h3 style={{ marginBottom: '1rem' }}>{t('analytics', 'chartTimeline')}</h3>
						{timelineData.length === 0
							? <EmptyChart msg={t('analytics', 'noData')} />
							: (
								<ResponsiveContainer width="100%" height={280}>
									<LineChart data={timelineData} margin={{ top: 5, right: 30, left: 10, bottom: 5 }}>
										<CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
										<XAxis dataKey="date" tick={TICK_STYLE} tickLine={false} />
										<YAxis tick={TICK_STYLE} tickLine={false} axisLine={false} />
										<Tooltip
											contentStyle={CHART_TOOLTIP_STYLE}
											wrapperStyle={{ background: 'transparent' }}
											labelStyle={{ color: '#94a3b8', fontSize: 12 }}
											itemStyle={{ color: '#e2e8f0', fontSize: 13 }}
										/>
										<Legend wrapperStyle={{ fontSize: 12 }} />
										<Line
											type="monotone"
											dataKey="avg_score"
											name={t('analytics', 'avgScore')}
											stroke="rgba(79,70,229,0.9)"
											strokeWidth={2}
											dot={{ r: 3, fill: 'rgba(79,70,229,0.9)' }}
											activeDot={{ r: 5 }}
										/>
										<Line
											type="monotone"
											dataKey="games_count"
											name={t('analytics', 'gamesCount')}
											stroke="rgba(54,162,235,0.8)"
											strokeWidth={2}
											dot={{ r: 3 }}
											activeDot={{ r: 5 }}
										/>
									</LineChart>
								</ResponsiveContainer>
							)
						}
					</div>

					{/* Bar chart – Top 10 games (horizontal) */}
					<div className="card">
						<h3 style={{ marginBottom: '1rem' }}>{t('analytics', 'chartTopGames')}</h3>
						{barData.length === 0
							? <EmptyChart msg={t('analytics', 'noData')} />
							: (
								<ResponsiveContainer width="100%" height={Math.max(240, barData.length * 36 + 60)}>
									<BarChart
										data={barData}
										layout="vertical"
										margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
									>
										<CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
										<XAxis
											type="number"
											tick={TICK_STYLE}
											tickLine={false}
											axisLine={false}
										/>
										<YAxis
											type="category"
											dataKey="label"
											tick={TICK_STYLE}
											tickLine={false}
											width={140}
										/>
										<Tooltip
											contentStyle={CHART_TOOLTIP_STYLE}
											wrapperStyle={{ background: 'transparent' }}
											labelStyle={{ color: '#94a3b8', fontSize: 12 }}
											itemStyle={{ color: '#e2e8f0', fontSize: 13 }}
										/>
										<Bar dataKey="score" name={t('analytics', 'score')} radius={[0, 4, 4, 0]}>
											{barData.map((entry, i) => (
												<Cell key={i} fill={entry.fill} />
											))}
										</Bar>
									</BarChart>
								</ResponsiveContainer>
							)
						}
					</div>

					{/* Pie chart – Difficulty distribution */}
					<div className="card">
						<h3 style={{ marginBottom: '1rem' }}>{t('analytics', 'chartDifficulty')}</h3>
						{(pieData.length === 0 || pieData.every(d => d.value === 0))
							? <EmptyChart msg={t('analytics', 'noData')} />
							: (
								<ResponsiveContainer width="100%" height={280}>
									<PieChart>
												<Pie
													data={pieData}
													cx="50%"
													cy="50%"
													outerRadius={100}
													dataKey="value"
													nameKey="name"
													label={({ name, percent }) => {
														const display = t('settings', DIFFICULTY_KEYS[name] || name.toLowerCase())
														return `${display} (${(percent * 100).toFixed(0)}%)`
													}}
													labelLine={{ stroke: 'rgba(255,255,255,0.18)' }}
												>
											{pieData.map((entry, i) => (
												<Cell key={i} fill={entry.fill} />
											))}
										</Pie>
										<Tooltip
											contentStyle={CHART_TOOLTIP_STYLE}
											wrapperStyle={{ background: 'transparent' }}
											labelStyle={{ color: '#94a3b8', fontSize: 12 }}
											itemStyle={{ color: '#e2e8f0', fontSize: 13 }}
											formatter={(val, name) => {
												const display = t('settings', DIFFICULTY_KEYS[name] || name.toLowerCase())
												return [val, display]
											}}
										/>
										<Legend
											formatter={value => {
												const display = t('settings', DIFFICULTY_KEYS[value] || value.toLowerCase())
												return (<span style={{ color: '#94a3b8', fontSize: 12 }}>{display}</span>)
											}}
										/>
									</PieChart>
								</ResponsiveContainer>
							)
						}
					</div>
				</div>
			)}

			{/* ── EMPTY STATE ───────────────────────────────────────────────────── */}
			{!loading && !data && !error && (
				<div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--muted)', fontSize: '0.9rem' }}>
					{t('analytics', 'noData')}
				</div>
			)}
		</div>
	)
}
