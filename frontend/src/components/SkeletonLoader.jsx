import React from 'react'

/**
 * SkeletonLoader – simple placeholder UI shown while async data is loading.
 * Accepts an optional `height` prop to control the visual size.
 */
export default function SkeletonLoader({ height = '1rem' }) {
  return (
    <div
      className="animate-pulse bg-gray-200 rounded"
      style={{ height, marginBottom: '0.5rem' }}
    />
  )
}
