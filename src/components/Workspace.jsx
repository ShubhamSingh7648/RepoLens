import { useEffect, useMemo, useState } from 'react';
import { deleteWorkspace, loadWorkspace, saveWorkspace } from '../utils/storage';

const FIELD_CONFIGS = [
  {
    key:    'devCommand',
    label:  'Dev Command',
    placeholder: 'npm run dev',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
      </svg>
    ),
  },
  {
    key:    'localUrl',
    label:  'Local URL',
    placeholder: 'http://localhost:3000',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"/><path d="M12 8l4 4-4 4M8 12h8"/>
      </svg>
    ),
    action: true,
  },
  {
    key:    'docsUrl',
    label:  'Docs URL',
    placeholder: 'https://docs.example.com',
    icon: (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
      </svg>
    ),
    action: true,
  },
];

/**
 * Workspace panel for storing repo-specific developer context.
 * @param {{repoKey: string}} props
 * @returns {JSX.Element}
 */
export default function Workspace({ repoKey }) {
  const [form, setForm]     = useState({ devCommand: '', localUrl: '', docsUrl: '', notes: '' });
  const [loading, setLoading] = useState(true);
  const [status, setStatus]   = useState('');
  const [error, setError]     = useState('');
  const [saving, setSaving]   = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true); setError(''); setStatus('');
      try {
        const profile = await loadWorkspace(repoKey);
        if (!active) return;
        setForm({
          devCommand: profile?.devCommand || '',
          localUrl:   profile?.localUrl   || '',
          docsUrl:    profile?.docsUrl    || '',
          notes:      profile?.notes      || '',
        });
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Failed to load workspace.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [repoKey]);

  const profilePreview = useMemo(() => ({
    repoKey,
    devCommand: form.devCommand.trim(),
    localUrl:   form.localUrl.trim(),
    docsUrl:    form.docsUrl.trim(),
    notes:      form.notes,
    savedAt:    Date.now(),
  }), [form, repoKey]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    setError(''); setStatus(''); setSaving(true);
    try {
      await saveWorkspace(repoKey, profilePreview);
      setStatus('saved');
      setTimeout(() => setStatus(''), 3000);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Failed to save workspace.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setError(''); setStatus('');
    try {
      await deleteWorkspace(repoKey);
      setForm({ devCommand: '', localUrl: '', docsUrl: '', notes: '' });
      setStatus('deleted');
      setTimeout(() => setStatus(''), 3000);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Failed to delete workspace.');
    }
  }

  function openLink(url) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  const panelStyle = {
    background: 'rgba(255,255,255,0.02)',
    border: '1px solid rgba(255,255,255,0.06)',
    borderRadius: '14px',
    padding: '16px',
    fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
  };

  const inputStyle = {
    width: '100%',
    padding: '8px 12px',
    borderRadius: '10px',
    border: '1px solid rgba(255,255,255,0.08)',
    background: 'rgba(255,255,255,0.04)',
    color: '#f1f5f9',
    fontSize: '12px',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s, box-shadow 0.15s',
    fontFamily: "'JetBrains Mono', monospace",
  };

  const labelStyle = {
    fontSize: '11px', fontWeight: '600', color: '#94a3b8',
    textTransform: 'uppercase', letterSpacing: '0.06em',
    display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '5px',
  };

  if (loading) {
    return (
      <div style={panelStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#64748b' }}>
          <span className="rl-spinner" />
          <span style={{ fontSize: '13px' }}>Loading workspace…</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '16px' }}>
          {[60, 80, 70].map((w, i) => (
            <div key={i} className="rl-skeleton" style={{ height: '38px', width: `${w}%` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <section style={panelStyle}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
        <div style={{
          width: '32px', height: '32px', borderRadius: '10px',
          background: 'linear-gradient(135deg,rgba(99,102,241,0.25),rgba(139,92,246,0.2))',
          border: '1px solid rgba(99,102,241,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#818cf8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>
          </svg>
        </div>
        <div>
          <h3 style={{ fontSize: '13px', fontWeight: '700', color: '#f1f5f9', lineHeight: '1.2' }}>Workspace Profile</h3>
          <p style={{ fontSize: '10px', color: '#475569', fontFamily: "'JetBrains Mono', monospace", lineHeight: '1.2' }}>
            {repoKey}
          </p>
        </div>
      </div>

      {/* Fields */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {FIELD_CONFIGS.map(({ key, label, placeholder, icon, action }) => (
          <div key={key}>
            <label style={labelStyle}>
              <span style={{ color: '#6366f1' }}>{icon}</span>
              {label}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={form[key]}
                onChange={(e) => updateField(key, e.target.value)}
                placeholder={placeholder}
                style={inputStyle}
                onFocus={(e) => {
                  e.target.style.borderColor = 'rgba(99,102,241,0.5)';
                  e.target.style.boxShadow   = '0 0 0 3px rgba(99,102,241,0.1)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(255,255,255,0.08)';
                  e.target.style.boxShadow   = 'none';
                }}
              />
              {action && form[key] && (
                <button
                  type="button"
                  onClick={() => openLink(form[key])}
                  title={`Open ${label}`}
                  style={{
                    position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)',
                    background: 'rgba(99,102,241,0.18)', border: '1px solid rgba(99,102,241,0.2)',
                    borderRadius: '6px', padding: '3px 7px',
                    color: '#a5b4fc', fontSize: '10px', cursor: 'pointer', fontWeight: '500',
                    display: 'flex', alignItems: 'center', gap: '3px',
                  }}
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
                  </svg>
                  Open
                </button>
              )}
            </div>
          </div>
        ))}

        {/* Notes textarea */}
        <div>
          <label style={labelStyle}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
            </svg>
            Notes
          </label>
          <textarea
            value={form.notes}
            onChange={(e) => updateField('notes', e.target.value)}
            placeholder="Important setup notes, scripts, caveats, and reminders…"
            rows={4}
            style={{
              ...inputStyle,
              resize:     'vertical',
              lineHeight: '1.5',
              minHeight:  '90px',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = 'rgba(99,102,241,0.5)';
              e.target.style.boxShadow   = '0 0 0 3px rgba(99,102,241,0.1)';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = 'rgba(255,255,255,0.08)';
              e.target.style.boxShadow   = 'none';
            }}
          />
        </div>
      </div>

      {/* Action row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
        {/* Save */}
        <button
          onClick={handleSave}
          disabled={saving}
          type="button"
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: '8px 16px', borderRadius: '10px', border: 'none',
            cursor:  saving ? 'not-allowed' : 'pointer',
            fontSize: '12px', fontWeight: '600', color: 'white',
            background: saving
              ? 'rgba(99,102,241,0.4)'
              : status === 'saved'
                ? 'rgba(16,185,129,0.8)'
                : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            transition: 'all 0.15s',
          }}
        >
          {saving ? (
            <span className="rl-spinner" style={{ width: '12px', height: '12px' }} />
          ) : status === 'saved' ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/>
            </svg>
          )}
          {saving ? 'Saving…' : status === 'saved' ? 'Saved!' : 'Save'}
        </button>

        {/* Delete */}
        <button
          onClick={handleDelete}
          type="button"
          style={{
            display: 'flex', alignItems: 'center', gap: '6px',
            padding: '8px 14px', borderRadius: '10px',
            border: '1px solid rgba(244,63,94,0.2)',
            background: 'rgba(244,63,94,0.07)',
            color: '#fca5a5', fontSize: '12px', fontWeight: '500', cursor: 'pointer',
            transition: 'all 0.15s',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background   = 'rgba(244,63,94,0.14)';
            e.currentTarget.style.borderColor  = 'rgba(244,63,94,0.35)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background   = 'rgba(244,63,94,0.07)';
            e.currentTarget.style.borderColor  = 'rgba(244,63,94,0.2)';
          }}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
          {status === 'deleted' ? 'Deleted!' : 'Delete'}
        </button>
      </div>

      {error && (
        <div style={{
          marginTop: '12px', padding: '10px 12px', borderRadius: '10px',
          background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.15)',
          color: '#fca5a5', fontSize: '12px',
        }}>
          {error}
        </div>
      )}
    </section>
  );
}
