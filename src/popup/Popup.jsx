import { useEffect, useState } from 'react';
import {
  loadGeminiKey,
  loadGithubToken,
  saveGeminiKey,
  saveGithubToken,
} from '../utils/storage';

/**
 * Popup settings panel for configuring GitHub API token and Gemini key.
 * @returns {JSX.Element}
 */
export default function Popup() {
  const [token, setToken]       = useState('');
  const [geminiKey, setGeminiKey] = useState('');
  const [status, setStatus]     = useState('');
  const [error, setError]       = useState('');
  const [saving, setSaving]     = useState(false);
  const [showToken, setShowToken]   = useState(false);
  const [showGemini, setShowGemini] = useState(false);

  useEffect(() => {
    let active = true;
    const loadToken = async () => {
      try {
        const value  = await loadGithubToken();
        const gemini = await loadGeminiKey();
        if (active) { setToken(value); setGeminiKey(gemini); }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Failed to load token.');
      }
    };
    loadToken();
    return () => { active = false; };
  }, []);

  async function handleSave() {
    setError('');
    setStatus('');
    setSaving(true);
    try {
      await saveGithubToken(token.trim());
      await saveGeminiKey(geminiKey.trim());
      setStatus('saved');
      setTimeout(() => setStatus(''), 3000);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Failed to save.');
    } finally {
      setSaving(false);
    }
  }

  const EyeIcon = ({ open }) => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {open
        ? <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>
        : <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>
      }
    </svg>
  );

  return (
    <main
      style={{
        width:      '320px',
        minHeight:  '240px',
        background: 'linear-gradient(160deg, #0a0b14 0%, #0f1120 100%)',
        fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif",
        color:      '#f1f5f9',
        padding:    '0',
        overflow:   'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(139,92,246,0.2))',
          borderBottom: '1px solid rgba(99,102,241,0.2)',
          padding: '14px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}
      >
        {/* Logo */}
        <div style={{
          width: '32px', height: '32px', borderRadius: '10px', flexShrink: 0,
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
        </div>
        <div>
          <h1 style={{ fontSize: '13px', fontWeight: '700', lineHeight: '1.2', color: '#f1f5f9' }}>RepoLens</h1>
          <p style={{ fontSize: '10px', color: '#94a3b8', lineHeight: '1.2' }}>Settings</p>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '16px' }}>
        <p style={{ fontSize: '11px', color: '#64748b', marginBottom: '14px', lineHeight: '1.5' }}>
          Configure your API tokens to unlock the full RepoLens experience.
        </p>

        {/* GitHub Token */}
        <FieldGroup
          label="GitHub Token"
          hint="Reduces public rate-limit issues"
          icon={
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z"/>
            </svg>
          }
          value={token}
          onChange={setToken}
          placeholder="ghp_..."
          show={showToken}
          onToggleShow={() => setShowToken((p) => !p)}
          EyeIcon={EyeIcon}
        />

        {/* Gemini Key */}
        <FieldGroup
          label="Gemini API Key"
          hint={
            <span>
              Free at{' '}
              <a href="https://aistudio.google.com" target="_blank" rel="noopener noreferrer" style={{ color: '#818cf8', textDecoration: 'underline' }}>
                aistudio.google.com
              </a>
            </span>
          }
          icon={
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a7 7 0 0 1 7 7c0 3.87-3.13 7-7 7s-7-3.13-7-7a7 7 0 0 1 7-7z"/><path d="M12 16v2M8 21h8"/>
            </svg>
          }
          value={geminiKey}
          onChange={setGeminiKey}
          placeholder="AIza..."
          show={showGemini}
          onToggleShow={() => setShowGemini((p) => !p)}
          EyeIcon={EyeIcon}
        />

        {/* Save button */}
        <button
          onClick={handleSave}
          disabled={saving}
          type="button"
          aria-label="Save API tokens"
          style={{
            width:         '100%',
            padding:       '9px 16px',
            borderRadius:  '10px',
            border:        'none',
            cursor:        saving ? 'not-allowed' : 'pointer',
            fontSize:      '12px',
            fontWeight:    '600',
            color:         'white',
            background:    saving
              ? 'rgba(99,102,241,0.4)'
              : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display:       'flex',
            alignItems:    'center',
            justifyContent: 'center',
            gap:           '6px',
            transition:    'opacity 0.15s',
            marginTop:     '4px',
          }}
        >
          {saving ? (
            <>
              <span style={{
                width: '12px', height: '12px',
                border: '2px solid rgba(255,255,255,0.3)',
                borderTop: '2px solid white',
                borderRadius: '50%',
                animation: 'rl-spin 0.7s linear infinite',
                display: 'inline-block',
              }} />
              Saving…
            </>
          ) : status === 'saved' ? (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
              Saved!
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>
              </svg>
              Save Settings
            </>
          )}
        </button>

        {error && (
          <p style={{ marginTop: '10px', fontSize: '11px', color: '#fca5a5', padding: '8px 10px', background: 'rgba(244,63,94,0.08)', borderRadius: '8px', border: '1px solid rgba(244,63,94,0.15)' }}>
            {error}
          </p>
        )}
      </div>
    </main>
  );
}

function FieldGroup({ label, hint, icon, value, onChange, placeholder, show, onToggleShow, EyeIcon }) {
  return (
    <div style={{ marginBottom: '14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '5px' }}>
        <span style={{ color: '#6366f1' }}>{icon}</span>
        <span style={{ fontSize: '11px', fontWeight: '600', color: '#cbd5e1' }}>{label}</span>
      </div>
      {hint && <p style={{ fontSize: '10px', color: '#475569', marginBottom: '5px', lineHeight: '1.4' }}>{hint}</p>}
      <div style={{ position: 'relative' }}>
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            width:          '100%',
            padding:        '8px 36px 8px 12px',
            borderRadius:   '10px',
            border:         '1px solid rgba(255,255,255,0.08)',
            background:     'rgba(255,255,255,0.04)',
            color:          '#f1f5f9',
            fontSize:       '12px',
            outline:        'none',
            boxSizing:      'border-box',
            fontFamily:     "'JetBrains Mono', monospace",
            transition:     'border-color 0.15s, box-shadow 0.15s',
          }}
          onFocus={(e) => {
            e.target.style.borderColor = 'rgba(99,102,241,0.5)';
            e.target.style.boxShadow   = '0 0 0 3px rgba(99,102,241,0.12)';
          }}
          onBlur={(e) => {
            e.target.style.borderColor = 'rgba(255,255,255,0.08)';
            e.target.style.boxShadow   = 'none';
          }}
        />
        <button
          type="button"
          onClick={onToggleShow}
          style={{
            position:   'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)',
            background: 'none', border: 'none', cursor: 'pointer',
            color:      '#475569', padding: '2px',
          }}
        >
          <EyeIcon open={show} />
        </button>
      </div>
    </div>
  );
}
