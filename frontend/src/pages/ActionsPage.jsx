import React from 'react'
import QuickScan from '../components/QuickScan' // Reuse existing QuickScan component

export default function ActionsPage() {
  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Actions</h1>
      <p className="mb-4 text-sm text-gray-600">
        Initiate a new scan and view its status.
      </p>
      <QuickScan />
    </div>
  )
}
