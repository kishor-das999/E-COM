import { useState } from 'react';
import { apiRequest } from '../api.js';

export default function AuthDialog({ onClose, onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const result = await apiRequest(`/api/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        body: {
          ...(mode === 'register' ? { name } : {}),
          email,
          password,
        },
      });
      onAuthenticated(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" role="presentation" onMouseDown={onClose}>
      <section
        className="dialog auth-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="dialog-close" type="button" onClick={onClose} aria-label="Close">
          ×
        </button>
        <span className="eyebrow">WELCOME TO E-COM</span>
        <h2 id="auth-title">{mode === 'login' ? 'Good to see you.' : 'Make it yours.'}</h2>
        <p className="dialog-copy">
          {mode === 'login'
            ? 'Sign in to see your cart and orders.'
            : 'Create an account to start your next good find.'}
        </p>
        <div className="auth-tabs" role="tablist" aria-label="Account action">
          <button
            className={mode === 'login' ? 'active' : ''}
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign in
          </button>
          <button
            className={mode === 'register' ? 'active' : ''}
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Create account
          </button>
        </div>
        <form className="form-stack" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label>
              Your name
              <input
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Alex Morgan"
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={mode === 'register' ? 12 : 1}
              maxLength={72}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={mode === 'register' ? 'At least 12 characters' : 'Your password'}
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-dark button-wide" disabled={busy} type="submit">
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>
        <p className="fine-print">Your account is protected by E-COM authentication.</p>
      </section>
    </div>
  );
}
