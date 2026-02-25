import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import './Login.css';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(username, password);

      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (user.role === 'manager') {
        navigate('/manager/inventory');
      } else if (user.role === 'cashier') {
        navigate('/cashier/sales');
      }
    } catch {
      setError(t('loginInvalidCredentials'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <main className="login-main">
        <section className="login-card" aria-label="Sina Sweets login">
          <img
            src="/images/sina logo.png"
            alt="Sina Sweets logo"
            className="login-logo"
            decoding="async"
          />
          <p className="login-subtitle">{t('staffPortal')}</p>

          <form onSubmit={handleSubmit} className="login-form">
            {error && (
              <div className="login-error" role="alert" aria-live="assertive">
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="label" htmlFor="username">
                {t('username')}
              </label>
              <input
                id="username"
                type="text"
                className="input login-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                autoFocus
              />
            </div>

            <div className="form-group">
              <label className="label" htmlFor="password">
                {t('password')}
              </label>
              <div className="login-password-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="input login-input login-password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="login-password-toggle login-eye-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="login-btn" disabled={loading} aria-busy={loading}>
              {loading ? t('signingIn') : t('signIn')}
            </button>

            {!import.meta.env.PROD && <p className="login-version">{t('staffEdition')}</p>}
          </form>
        </section>
      </main>
    </div>
  );
}
