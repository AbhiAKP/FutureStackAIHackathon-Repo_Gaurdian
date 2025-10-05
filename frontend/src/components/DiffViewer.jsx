import React from 'react'

/**
 * DiffViewer – placeholder component for displaying proposed code changes.
 * In a full implementation this would render a side‑by‑side diff view,
 * highlight additions/deletions, and allow the user to accept or reject changes.
 */
export default function DiffViewer({ diff }) {
  return (
    <div className="p-4 border rounded bg-gray-50">
      <h2 className="text-lg font-medium mb-2">Proposed Changes</h2>
      <pre className="whitespace-pre-wrap text-sm">{diff || 'No diff available.'}</pre>
    </div>
  )
}
