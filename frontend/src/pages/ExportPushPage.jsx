import { useState } from "react";
import { getExportZip, downloadFile, pushChanges } from "../lib/api";

export default function ExportPushPage() {
  const [scanId, setScanId] = useState("");
  const [remoteUrl, setRemoteUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const handleExport = async () => {
    if (!scanId) {
      setMsg("Scan ID is required.");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const blob = await getExportZip(scanId);
      downloadFile(blob, `scan-${scanId}.zip`);
      setMsg("Export successful!");
    } catch (e) {
      setMsg(`Error: ${e.message || "Failed to export"}`);
    } finally {
      setBusy(false);
    }
  };

  const handlePush = async () => {
    if (!scanId || !remoteUrl) {
      setMsg("Scan ID and remote URL are required.");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await pushChanges(scanId, remoteUrl);
      setMsg(`Push result: ${JSON.stringify(res)}`);
    } catch (e) {
      setMsg(`Error: ${e.message || "Failed to push changes"}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Export & Push</h1>
      
      <div className="mb-6">
        <label className="block text-sm font-medium mb-2">
          Scan ID
        </label>
        <input
          type="text"
          placeholder="Enter scan ID (e.g., scan_12345)"
          value={scanId}
          onChange={(e) => setScanId(e.target.value)}
          className="w-full p-2 border rounded"
          disabled={busy}
        />
      </div>

      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-2">Export Results</h2>
        <button
          onClick={handleExport}
          disabled={busy || !scanId}
          className="bg-blue-600 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {busy ? "Exporting…" : "Export as ZIP"}
        </button>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-2">Push to Repository</h2>
        <input
          type="text"
          placeholder="Remote repository URL (e.g., https://github.com/owner/repo.git)"
          value={remoteUrl}
          onChange={(e) => setRemoteUrl(e.target.value)}
          className="w-full p-2 border rounded mb-2"
          disabled={busy}
        />
        <button
          onClick={handlePush}
          disabled={busy || !scanId || !remoteUrl}
          className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50"
        >
          {busy ? "Pushing…" : "Push to Remote"}
        </button>
      </div>

      {msg && (
        <div className="mt-4 p-3 bg-gray-100 rounded">
          <p className="text-sm">{msg}</p>
        </div>
      )}
    </div>
  );
}
