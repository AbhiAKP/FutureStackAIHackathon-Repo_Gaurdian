import React, { useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { health, listReports, startScan, getReportHtml, getReportJson, getReportPdf, getExportZip, downloadFile } from './lib/api'
import ActionsPage from './pages/ActionsPage'
import ResultsPage from './pages/ResultsPage'
import FixPage from './pages/FixPage'
import ExportPushPage from './pages/ExportPushPage'

function useConnectivity() {
  const [state, setState] = useState({ checking: true, ok: false, error: null })
  useEffect(() => {
    let on = true
    ;(async () => {
      const res = await health()
      if (!on) return
      setState({ checking: false, ok: res.ok, error: res.ok ? null : res.error })
    })()
    return () => { on = false }
  }, [])
  return state
}

function Nav() {
  const loc = useLocation()
  const is = (path) => loc.pathname === path
  const linkCls = (active) =>
    'px-3 py-2 rounded-md text-sm font-medium ' + (active ? 'bg-gray-900 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white')
  return (
    <nav className="bg-gray-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <div className="text-white font-semibold">Repo Guardian</div>
<div className="ml-10 flex items-baseline space-x-4">
  <Link to="/" className={linkCls(is('/'))}>Dashboard</Link>
  <Link to="/scan" className={linkCls(is('/scan'))}>Scan</Link>
  <Link to="/reports" className={linkCls(is('/reports'))}>Reports</Link>
  <Link to="/settings" className={linkCls(is('/settings'))}>Settings</Link>
  <Link to="/actions" className={linkCls(is('/actions'))}>Actions</Link>
  <Link to="/results" className={linkCls(is('/results'))}>Results</Link>
  <Link to="/fix" className={linkCls(is('/fix'))}>Fix</Link>
  <Link to="/export" className={linkCls(is('/export'))}>Export</Link>
</div>
          </div>
        </div>
      </div>
    </nav>
  )
}

function Pill({ ok }) {
  return (
    <span className={'inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ' + (ok ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}>
      <span className={'h-2 w-2 rounded-full ' + (ok ? 'bg-green-500' : 'bg-red-500')}></span>
      {ok ? 'Healthy' : 'Down'}
    </span>
  )
}

function Dashboard() {
  const conn = useConnectivity()
  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <div className="text-sm">
          Backend: <Pill ok={conn.ok} /> {conn.error && <span className="ml-2 text-red-600">{conn.error}</span>}
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title="Quick Scan">
          <QuickScan />
        </Card>
        <Card title="Recent Reports">
          <ReportsList limit={5} />
        </Card>
      </div>
    </div>
  )
}

function Card({ title, children }) {
  return (
    <div className="rounded-2xl border bg-white p-4 shadow-sm">
      <div className="mb-3 text-lg font-medium">{title}</div>
      {children}
    </div>
  )
}

function QuickScan() {
  const [repoUrl, setRepoUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const navigate = useNavigate()

  async function go() {
    setBusy(true); setMsg(null)
    try {
      const res = await startScan({ repoUrl })
      const scanId = res.data?.scan_id
      setMsg('Scan started')
      // Navigate to results page with scanId as query param
      if (scanId) {
        navigate(`/results?scanId=${scanId}`)
      }
    } catch (e) {
      setMsg('Failed: ' + (e?.message || 'unknown'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <input
        className="w-full rounded-lg border px-3 py-2"
        placeholder="https://github.com/owner/repo"
        value={repoUrl}
        onChange={(e) => setRepoUrl(e.target.value)}
      />
      <button
        onClick={go}
        disabled={busy || !repoUrl}
        className="rounded-lg bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
      >
        {busy ? 'Starting...' : 'Start Scan'}
      </button>
      {msg && <div className="text-sm text-slate-600">{msg}</div>}
    </div>
  )
}

function ReportsList({ limit }) {
  const [items, setItems] = useState(null)
  useEffect(() => {
    let on = true
    ;(async () => {
      const data = await listReports()
      if (!on) return
      setItems(Array.isArray(data) ? data : [])
    })()
    return () => { on = false }
  }, [])
  
  const downloadReport = async (scanId, type) => {
    try {
      let blob, filename;
      if (type === 'html') {
        const html = await getReportHtml(scanId);
        blob = new Blob([html], { type: 'text/html' });
        filename = `report_${scanId}.html`;
      } else if (type === 'json') {
        const json = await getReportJson(scanId);
        blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
        filename = `report_${scanId}.json`;
      } else if (type === 'pdf') {
        blob = await getReportPdf(scanId);
        filename = `report_${scanId}.pdf`;
      } else if (type === 'zip') {
        blob = await getExportZip(scanId);
        filename = `export_${scanId}.zip`;
      }
      downloadFile(blob, filename);
    } catch (e) {
      console.error(`Failed to download ${type} report`, e);
    }
  };

  if (!items) return <div className="text-sm text-slate-500">Loading…</div>
  const list = typeof limit === 'number' ? items.slice(0, limit) : items
  if (!list.length) return <div className="text-sm text-slate-500">No reports yet.</div>
  return (
    <ul className="divide-y">
      {list.map((r, i) => (
        <li key={i} className="py-2 text-sm">
          <div className="font-medium">{r.name || r.id || 'Report ' + (i+1)}</div>
          <div className="text-slate-500">{r.summary || r.status || ''}</div>
          <div className="flex space-x-2 mt-2">
            <button onClick={() => downloadReport(r.id, 'html')} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">HTML</button>
            <button onClick={() => downloadReport(r.id, 'json')} className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">JSON</button>
            <button onClick={() => downloadReport(r.id, 'pdf')} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">PDF</button>
            <button onClick={() => downloadReport(r.id, 'zip')} className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">ZIP</button>
          </div>
        </li>
      ))}
    </ul>
  )
}

function ScanPage() {
  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Scan</h1>
      <QuickScan />
    </div>
  )
}

function ReportsPage() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Reports</h1>
      <ReportsList />
    </div>
  )
}

function SettingsPage() {
  const backend = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000'
  return (
    <div className="p-6 max-w-3xl mx-auto space-y-4">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <div className="rounded-xl border bg-white p-4">
        <div className="font-medium mb-2">Environment</div>
        <div className="text-sm text-slate-600">Backend URL: <code>{backend}</code></div>
        <div className="text-sm text-slate-600">Version: <code>{__APP_VERSION__}</code></div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <div className="min-h-screen">
      <Nav />
<Routes>
  <Route path="/" element={<Dashboard />} />
  <Route path="/scan" element={<ScanPage />} />
  <Route path="/reports" element={<ReportsPage />} />
  <Route path="/settings" element={<SettingsPage />} />
  <Route path="/actions" element={<ActionsPage />} />
  <Route path="/results" element={<ResultsPage />} />
  <Route path="/fix" element={<FixPage />} />
  <Route path="/export" element={<ExportPushPage />} />
</Routes>
    </div>
  )
}
