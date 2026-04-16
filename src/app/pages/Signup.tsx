import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

export function Signup() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    user_name: '',
    email: '',
    phone: '',
    password: '',
    role: 'mother'
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const validateForm = () => {
    if (!formData.user_name.trim()) {
      setError('Username is required');
      return false;
    }
    if (!formData.email.trim()) {
      setError('Email is required');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Please enter a valid email address');
      return false;
    }
    if (!formData.phone.trim()) {
      setError('Phone number is required');
      return false;
    }
    if (!formData.password.trim()) {
      setError('Password is required');
      return false;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('https://childcarewallet.attoexasolutions.net/api/user/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_name: formData.user_name,
          email: formData.email,
          phone: formData.phone,
          password: formData.password,
          role: formData.role
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Registration failed. Please try again.');
      }

      setSuccess(true);
      // Reset form and redirect to dashboard after successful registration
      setTimeout(() => {
        setFormData({
          user_name: '',
          email: '',
          phone: '',
          password: '',
          role: 'mother'
        });
        setSuccess(false);
        // Redirect to dashboard after successful signup
        navigate('/dashboard');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'An error occurred during registration. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0f172a] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo and Title */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-[#2563eb] rounded-xl mb-4">
            <span className="material-symbols-outlined text-[32px]">account_balance_wallet</span>
          </div>
          <h1 className="text-3xl font-display text-slate-900 dark:text-white tracking-tight mb-2" style={{ fontWeight: 700 }}>
            My Childcare Wallet
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            Create your account to get started
          </p>
        </div>

        {/* Signup Form Card */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
          <div className="p-6 md:p-8">
            <h2 className="text-2xl text-slate-900 dark:text-white mb-6" style={{ fontWeight: 700 }}>
              Sign Up
            </h2>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
                <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                  {error}
                </p>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-900/30 rounded-lg flex items-start gap-3">
                <span className="material-symbols-outlined text-green-600 dark:text-green-400 text-[20px] flex-shrink-0">check_circle</span>
                <p className="text-sm text-green-600 dark:text-green-400" style={{ fontWeight: 500 }}>
                  Registration successful! Redirecting...
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {/* Username */}
              <label className="flex flex-col gap-2">
                <span className="text-sm text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                  Username <span className="text-red-500">*</span>
                </span>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">person</span>
                  <input
                    name="user_name"
                    type="text"
                    value={formData.user_name}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] placeholder:text-slate-400 transition-all"
                    placeholder="Enter your username"
                    required
                  />
                </div>
              </label>

              {/* Email */}
              <label className="flex flex-col gap-2">
                <span className="text-sm text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                  Email Address <span className="text-red-500">*</span>
                </span>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">mail</span>
                  <input
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] placeholder:text-slate-400 transition-all"
                    placeholder="Enter your email"
                    required
                  />
                </div>
              </label>

              {/* Phone */}
              <label className="flex flex-col gap-2">
                <span className="text-sm text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                  Phone Number <span className="text-red-500">*</span>
                </span>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">phone</span>
                  <input
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] placeholder:text-slate-400 transition-all"
                    placeholder="Enter your phone number"
                    required
                  />
                </div>
              </label>

              {/* Password */}
              <label className="flex flex-col gap-2">
                <span className="text-sm text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                  Password <span className="text-red-500">*</span>
                </span>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">lock</span>
                  <input
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] placeholder:text-slate-400 transition-all"
                    placeholder="Enter your password"
                    required
                  />
                </div>
              </label>

              {/* Role */}
              <label className="flex flex-col gap-2">
                <span className="text-sm text-slate-700 dark:text-slate-300" style={{ fontWeight: 500 }}>
                  Role <span className="text-red-500">*</span>
                </span>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px] pointer-events-none">badge</span>
                  <select
                    name="role"
                    value={formData.role}
                    onChange={handleChange}
                    className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] appearance-none transition-all"
                    required
                  >
                    <option value="mother">Mother</option>
                    <option value="father">Father</option>
                    <option value="guardian">Guardian</option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-[20px] pointer-events-none">expand_more</span>
                </div>
              </label>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 bg-[#2563eb] hover:bg-[#1d4ed8] disabled:bg-slate-400 disabled:cursor-not-allowed text-white rounded-lg text-sm transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 mt-2"
                style={{ fontWeight: 600 }}
              >
                {isLoading ? (
                  <>
                    <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                    <span>Creating Account...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined text-[20px]">person_add</span>
                    <span>Create Account</span>
                  </>
                )}
              </button>
            </form>

            {/* Login Link */}
            <div className="mt-6 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Already have an account?{' '}
                <Link
                  to="/dashboard"
                  className="text-[#2563eb] hover:text-[#1d4ed8] transition-colors"
                  style={{ fontWeight: 500 }}
                >
                  Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            By signing up, you agree to our Terms of Service and Privacy Policy
          </p>
        </div>
      </div>
    </div>
  );
}

