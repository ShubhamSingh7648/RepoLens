import { useEffect, useMemo, useState } from 'react';
import { deleteWorkspace, loadWorkspace, saveWorkspace } from '../utils/storage';

/**
 * Workspace panel for storing repo-specific developer context.
 * @param {{repoKey: string}} props
 * @returns {JSX.Element}
 */
export default function Workspace({ repoKey }) {
  const [form, setForm] = useState({
    devCommand: '',
    localUrl: '',
    docsUrl: '',
    notes: '',
  });
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError('');
      setStatus('');

      try {
        const profile = await loadWorkspace(repoKey);
        if (!active) {
          return;
        }

        setForm({
          devCommand: profile?.devCommand || '',
          localUrl: profile?.localUrl || '',
          docsUrl: profile?.docsUrl || '',
          notes: profile?.notes || '',
        });
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load workspace.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [repoKey]);

  const profilePreview = useMemo(
    () => ({
      repoKey,
      devCommand: form.devCommand.trim(),
      localUrl: form.localUrl.trim(),
      docsUrl: form.docsUrl.trim(),
      notes: form.notes,
      savedAt: Date.now(),
    }),
    [form, repoKey]
  );

  /**
   * Updates a specific form field.
   * @param {'devCommand'|'localUrl'|'docsUrl'|'notes'} key
   * @param {string} value
   */
  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  /**
   * Persists the workspace form values to Chrome storage.
   */
  async function handleSave() {
    setError('');
    setStatus('');
    try {
      await saveWorkspace(repoKey, profilePreview);
      setStatus('Workspace saved.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Failed to save workspace.');
    }
  }

  /**
   * Removes the workspace profile from Chrome storage.
   */
  async function handleDelete() {
    setError('');
    setStatus('');
    try {
      await deleteWorkspace(repoKey);
      setForm({ devCommand: '', localUrl: '', docsUrl: '', notes: '' });
      setStatus('Workspace deleted.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Failed to delete workspace.');
    }
  }

  /**
   * Opens a URL in a new browser tab.
   * @param {string} url
   */
  function openLink(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  if (loading) {
    return <p className="rounded-md border border-slate-200 bg-white p-4 text-sm text-slate-600">Loading workspace...</p>;
  }

  return (
    <section className="rounded-md border border-slate-200 bg-white p-4">
      <h3 className="text-base font-semibold text-slate-900">Workspace Profile</h3>
      <p className="mt-1 text-xs text-slate-500">{repoKey}</p>

      <div className="mt-4 grid gap-3">
        <Field
          label="Dev Command"
          onChange={(value) => updateField('devCommand', value)}
          placeholder="npm run dev"
          value={form.devCommand}
        />
        <Field
          label="Local URL"
          onChange={(value) => updateField('localUrl', value)}
          placeholder="http://localhost:3000"
          value={form.localUrl}
        />
        <Field
          label="Docs URL"
          onChange={(value) => updateField('docsUrl', value)}
          placeholder="https://docs.example.com"
          value={form.docsUrl}
        />

        <label className="block">
          <span className="text-xs font-medium text-slate-700">Notes</span>
          <textarea
            className="mt-1 min-h-24 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none ring-slate-400 placeholder:text-slate-400 focus:ring"
            onChange={(event) => updateField('notes', event.target.value)}
            placeholder="Important setup notes, scripts, and caveats."
            value={form.notes}
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
          onClick={handleSave}
          type="button"
        >
          Save
        </button>
        <button
          className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
          onClick={handleDelete}
          type="button"
        >
          Delete
        </button>
        {form.localUrl ? (
          <button
            className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
            onClick={() => openLink(form.localUrl)}
            type="button"
          >
            Open Local
          </button>
        ) : null}
        {form.docsUrl ? (
          <button
            className="rounded-md border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-100"
            onClick={() => openLink(form.docsUrl)}
            type="button"
          >
            Open Docs
          </button>
        ) : null}
      </div>

      {status ? <p className="mt-3 text-xs text-emerald-700">{status}</p> : null}
      {error ? <p className="mt-3 text-xs text-red-700">{error}</p> : null}
    </section>
  );
}

/**
 * Shared text input field.
 * @param {{label: string, value: string, placeholder: string, onChange: (value: string) => void}} props
 * @returns {JSX.Element}
 */
function Field({ label, value, placeholder, onChange }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-slate-700">{label}</span>
      <input
        className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none ring-slate-400 placeholder:text-slate-400 focus:ring"
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type="text"
        value={value}
      />
    </label>
  );
}
