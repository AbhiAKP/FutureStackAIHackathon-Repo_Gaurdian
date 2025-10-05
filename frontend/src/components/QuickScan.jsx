import { useState } from "react";
import { startScan } from "../lib/api";
import { useNavigate } from "react-router-dom";

export default function QuickScan() {
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const handleStart = async () => {
    if (!repoUrl) {
      setError("Please enter a repository URL.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await startScan({ repoUrl });
      if (result && result.data && result.data.scan_id) {
        // Navigate to results page with scanId as query param
        navigate(`/results?scanId=${result.data.scan_id}`);
      } else {
        setError("Unexpected response from backend.");
      }
    } catch (e) {
      setError(e.message || "Failed to start scan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-blue-50 p-4 rounded-lg mb-6">
      <h2 className="text-xl font-semibold mb-2">Quick Security Scan</h2>
      <p>Enter a repository URL to initiate a fast vulnerability scan.</p>
      <input
        type="text"
        placeholder="https://github.com/owner/repo"
        value={repoUrl}
        onChange={(e) => setRepoUrl(e.target.value)}
        className="w-full p-2 border rounded mt-2"
        disabled={loading}
      />
      <button
        className="mt-2 bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 disabled:opacity-50"
        onClick={handleStart}
        disabled={loading}
      >
        {loading ? "Scanning…" : "Start Scan"}
      </button>
      {error && <p className="text-red-600 mt-2">{error}</p>}
    </div>
  );
}
