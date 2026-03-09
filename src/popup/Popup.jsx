import { useEffect, useState } from 'react';
import { loadGithubToken, saveGithubToken } from '../utils/storage';

/**
 * Popup settings panel for configuring GitHub API token.
 * @returns {JSX.Element}
 */
export default function Popup() {
  const [token, setToken] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadToken = async () => {
      try {
        const value = await loadGithubToken();
        if (active) {
          setToken(value);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load token.');
        }
      }
    };

    loadToken();
    return () => {
      active = false;
    };
  }, []);

  /**
   * Persists GitHub token in chrome storage.
   */
  async function handleSave() {
    setError('');
    setStatus('');
    try {
      await saveGithubToken(token.trim());
      setStatus('Token saved. RepoLens will use it for API requests.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Failed to save token.');
    }
  }

  return (
    <main className="min-h-56 w-80 bg-slate-950 p-4 text-white">
      <h1 className="text-lg font-semibold">RepoLens Settings</h1>
      <p className="mt-2 text-xs text-slate-300">
        Add a GitHub personal access token to reduce public rate-limit issues.
      </p>

      <label className="mt-3 block">
        <span className="text-xs text-slate-200">GitHub Token</span>
        <input
          className="mt-1 w-full rounded border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none ring-blue-400 placeholder:text-slate-500 focus:ring"
          onChange={(event) => setToken(event.target.value)}
          placeholder="ghp_..."
          type="password"
          value={token}
        />
      </label>

      <button
        aria-label="Save GitHub API token"
        className="mt-3 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
        onClick={handleSave}
        type="button"
      >
        Save Token
      </button>

      {status ? <p className="mt-2 text-xs text-emerald-300">{status}</p> : null}
      {error ? <p className="mt-2 text-xs text-red-300">{error}</p> : null}
    </main>
  );
}
