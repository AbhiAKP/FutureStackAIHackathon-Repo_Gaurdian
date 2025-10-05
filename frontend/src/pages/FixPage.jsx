import { useState } from "react";
import { pushChanges } from "../lib/api";

export default function FixPage() {
  const [repoId, setRepoId] = useState("");
  const [remoteUrl, setRemoteUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const handlePush = async () => {
    if (!repoId || !remoteUrl) {
      setMsg("Repository ID and remote URL are required.");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await pushChanges(repoId, remoteUrl);
      setMsg(`Push result: ${JSON.stringify(res)}`);
    } catch (e) {
      setMsg(`Error: ${e.message || "Failed to push changes"}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Fix Vulnerabilities</h1>
      <p>Enter the repository identifier (as shown in scan results) and the remote URL to push fixes.</p>
      <input
        type="text"
        placeholder="Repository ID (e.g., repo_12345)"
        value={repoId}
        onChange={(e) => setRepoId(e.target.value)}
        className="w-full p-2 border rounded mb-2"
        disabled={busy}
      />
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
        disabled={busy || !repoId || !remoteUrl}
        className="bg-green-600 text-white px-4 py-2 rounded disabled:opacity-50"
      >
        {busy ? "Pushing…" : "Push Fixes"}
      </button>
      {msg && <p className="mt-2 text-sm">{msg}</p>}
    </div>
  );
}
