import React from 'react'

/**
 * ErrorToast – simple component to display an error message.
 * It appears as a red banner with a close button.
 */
export default function ErrorToast({ message, onClose }) {
  if (!message) return null
  return (
    <div className="flex items-center justify-between bg-red-100 border border-red-400 text-red-800 px-4 py-2 rounded mb-4">
      <span>{message}</span>
      {onClose && (
        <button
          className="text-red-800 hover:text-red-900 font-bold"
          onClick={onClose}
        >
          ×
        </button>
      )}
    </div>
  )
}
