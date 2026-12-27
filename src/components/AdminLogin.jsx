import React, { useState } from 'react';
import { Lock, Mail, AlertCircle, ArrowRight, Eye, EyeOff, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import trueslotLogo from '../assets/TRUESLOT.png';
import backgroundImage from '../assets/Background.jpg';

export default function AdminLogin({ onLoginSuccess }) {
  const navigate = useNavigate();
  const { loginAdmin } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    setTimeout(() => {
      // Validate credentials
      const validEmail = import.meta.env.VITE_ADMIN_DEFAULT_EMAIL || 'admin@trueslot.in';
      const validPassword = import.meta.env.VITE_ADMIN_DEFAULT_PASSWORD || 'Admin@Vemulawada2026!';

      if (email.trim().toLowerCase() === validEmail.toLowerCase() && password === validPassword) {
        loginAdmin({
          email,
          role: 'platform_admin',
          name: 'SuperAdmin Operator',
          token: 'mq_sec_admin_' + Date.now(),
        });
        if (onLoginSuccess) {
          onLoginSuccess();
        } else {
          navigate('/admin');
        }
      } else {
        setError('Invalid admin credentials. Please check email and password.');
      }
      setIsLoading(false);
    }, 600);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 relative font-sans">
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 pointer-events-none bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${backgroundImage})` }}
      />
      <div className="relative z-10 w-full max-w-md">
        {/* Header Icon & Brand */}
        <div className="text-center mb-8">
          <img
            src={trueslotLogo}
            alt="TRUESLOT Logo"
            className="w-16 h-16 object-contain rounded-2xl mx-auto drop-shadow-md mb-3"
          />
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">TRUESLOT Admin Portal</h1>
          <p className="text-xs text-slate-500 mt-1">
            Restricted Operator Access • Vemulawada Healthcare Network
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-3xl bg-white border border-slate-200/90 p-8 shadow-xl shadow-slate-200/50">
          <form onSubmit={handleSubmit} className="space-y-5">

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Admin Email ID
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-indigo-600 focus:bg-white font-mono transition"
                  placeholder="admin@trueslot.in"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Master Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-xs focus:outline-none focus:border-indigo-600 focus:bg-white font-mono transition"
                  placeholder="••••••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 text-xs"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{isLoading ? 'Verifying Credentials...' : 'Authenticate & Enter Admin Panel'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Footer Back Link */}
          <div className="mt-6 pt-4 border-t border-slate-200 text-center">
            <button
              onClick={() => navigate('/')}
              className="text-xs text-slate-500 hover:text-slate-800 transition flex items-center justify-center gap-1.5 mx-auto"
            >
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
              <span>← Return to Public Website</span>
            </button>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-500 mt-6">
          Access is restricted to authorized platform operators. All access attempts are logged.
        </p>
      </div>
    </div>
  );
}

