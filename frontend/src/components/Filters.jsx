import React from 'react'

/**
 * Filters – placeholder component for filtering findings by severity,
 * category, or custom tags. In a full implementation this would expose
 * UI controls (selects, checkboxes) and call a callback with the
 * selected filter values.
 */
export default function Filters({ onChange }) {
  return (
    <div className="flex space-x-2 mb-4">
      {/* Example filter controls – replace with real options as needed */}
      <select
        className="border rounded p-1"
        onChange={(e) => onChange?.({ severity: e.target.value })}
        defaultValue=""
      >
        <option value="" disabled>
          Severity
        </option>
        <option value="critical">Critical</option>
        <option value="high">High</option>
        <option value="medium">Medium</option>
        <option value="low">Low</option>
      </select>

      <select
        className="border rounded p-1"
        onChange={(e) => onChange?.({ category: e.target.value })}
        defaultValue=""
      >
        <option value="" disabled>
          Category
        </option>
        <option value="vulnerability">Vulnerability</option>
        <option value="license">License</option>
        <option value="configuration">Configuration</option>
      </select>
    </div>
  )
}
