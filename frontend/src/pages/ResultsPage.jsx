import React from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getReportJson } from '../lib/api'
import Filters from '../components/Filters'
import SkeletonLoader from '../components/SkeletonLoader'
import DiffViewer from '../components/DiffViewer'
import ErrorToast from '../components/ErrorToast'

export default function ResultsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState(null)
  const [findings, setFindings] = React.useState([])
  const [summary, setSummary] = React.useState(null)

  // Extract scanId from query parameters
  const searchParams = new URLSearchParams(location.search)
  const scanId = searchParams.get('scanId')

  React.useEffect(() => {
    if (!scanId) {
      setError('No scan ID provided')
      return
    }

    const fetchResults = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await getReportJson(scanId)
        setFindings(data.findings || [])
        setSummary(data.summary)
      } catch (err) {
        setError(`Failed to fetch scan results: ${err.message}`)
      } finally {
        setLoading(false)
      }
    }

    fetchResults()
  }, [scanId])

  const handleFilterChange = (filters) => {
    // TODO: Apply filters to findings
    console.log('Filters changed:', filters)
  }

  if (!scanId) {
    // Redirect to dashboard if no scanId is provided
    setTimeout(() => navigate('/'), 3000)
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <h1 className="text-2xl font-semibold mb-4">Scan Results</h1>
        <p>No scan ID provided. Redirecting to dashboard...</p>
      </div>
    )
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Scan Results</h1>

      {error && <ErrorToast message={error} onClose={() => setError(null)} />}

      <Filters onChange={handleFilterChange} />

      {loading ? (
        <>
          <SkeletonLoader height="2rem" />
          <SkeletonLoader height="2rem" />
          <SkeletonLoader height="2rem" />
        </>
      ) : (
        <div>
          <h2 className="text-xl font-medium mb-4">Security Findings</h2>
          {findings.length === 0 ? (
            <p className="text-gray-500">No findings detected.</p>
          ) : (
            <div className="space-y-4">
              {findings.map((finding, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <h3 className="font-medium">{finding.tool}</h3>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      finding.severity === 'HIGH' ? 'bg-red-100 text-red-800' :
                      finding.severity === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {finding.severity}
                    </span>
                  </div>
                  <p className="mt-2 text-gray-700">{finding.description}</p>
                  <p className="mt-2 text-sm text-gray-600">{finding.recommendation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
