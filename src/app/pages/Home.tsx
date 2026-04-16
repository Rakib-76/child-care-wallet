import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

export function Home() {
  const navigate = useNavigate();
  const [showLoginForm, setShowLoginForm] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null); // Clear error when user types
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic validation
    if (!formData.email || !formData.password) {
      setError('Please fill in all fields');
      return;
    }

    setIsLoading(true);

    try {
      // Make API call to user login endpoint
      // Note: Using direct axios for login since it's a public endpoint (no auth required)
      // Trim email before sending to prevent whitespace issues
      const response = await axios.post(
        'https://childcarewallet.attoexasolutions.net/api/admin/login',
        {
          email: formData.email.trim(),
          password: formData.password
        },
        {
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          }
        }
      );

      // Check if login was successful
      // API response structure: { success: true, message: "Login successful", data: { api_token, user_id, role, ... } }
      if (response.data.success === true && response.data.data?.api_token) {
        // Save token to localStorage
        localStorage.setItem('token', response.data.data.api_token);
        
        // Save admin user data
        if (response.data.data) {
          localStorage.setItem('user', JSON.stringify(response.data.data));
        }

        // Immediately redirect to dashboard
        navigate('/dashboard');
      } else {
        throw new Error(response.data.message || 'Login failed. Please check your credentials.');
      }
    } catch (err: any) {
      // Handle error response
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.response?.data?.error) {
        setError(err.response.data.error);
      } else if (err.message) {
        setError(err.message);
      } else {
        setError('An error occurred during login. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f8fafc] to-[#e2e8f0] dark:from-[#0f172a] dark:to-[#1e293b] flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-50 dark:bg-blue-900/20 text-[#2563eb] rounded-2xl mb-6 shadow-lg">
            <span className="material-symbols-outlined text-[40px]">account_balance_wallet</span>
          </div>
          <h1 className="text-5xl md:text-6xl font-display text-slate-900 dark:text-white tracking-tight mb-4" style={{ fontWeight: 700 }}>
            My Childcare Wallet
          </h1>
          <p className="text-xl text-slate-600 dark:text-slate-300 mb-2" style={{ fontWeight: 500 }}>
            Admin Portal
          </p>
          <p className="text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto mt-6">
            Manage childcare services, track receipts, monitor balances, and streamline your administrative operations all in one place.
          </p>
        </div>

        {/* Action Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Sign Up Card */}
          <Link
            to="/signup"
            className="group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg hover:shadow-xl transition-all p-8 flex flex-col items-center text-center hover:scale-[1.02]"
          >
            <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 text-[#2563eb] rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <span className="material-symbols-outlined text-[32px]">person_add</span>
            </div>
            <h2 className="text-2xl text-slate-900 dark:text-white mb-2" style={{ fontWeight: 700 }}>
              Create Account
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Sign up to get started with managing your childcare wallet
            </p>
            <div className="mt-6 flex items-center gap-2 text-[#2563eb] group-hover:gap-3 transition-all">
              <span className="text-sm" style={{ fontWeight: 600 }}>Get Started</span>
              <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
            </div>
          </Link>

          {/* Sign In Card with Login Form */}
          <div className="group bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg hover:shadow-xl transition-all p-8 flex flex-col hover:scale-[1.02]">
            {!showLoginForm ? (
              // Sign In Card View
              <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <span className="material-symbols-outlined text-[32px]">login</span>
                </div>
                <h2 className="text-2xl text-slate-900 dark:text-white mb-2" style={{ fontWeight: 700 }}>
                  Sign In
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  Access your admin dashboard and manage your account
                </p>
                <button
                  onClick={() => setShowLoginForm(true)}
                  className="mt-6 flex items-center gap-2 text-green-600 dark:text-green-400 group-hover:gap-3 transition-all"
                >
                  <span className="text-sm" style={{ fontWeight: 600 }}>Sign In</span>
                  <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
                </button>
              </div>
            ) : (
              // Login Form View
              <div className="w-full">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl text-slate-900 dark:text-white" style={{ fontWeight: 700 }}>
                    Sign In
                  </h2>
                  <button
                    onClick={() => {
                      setShowLoginForm(false);
                      setError(null);
                      setFormData({ email: '', password: '' });
                    }}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[24px]">close</span>
                  </button>
                </div>

                {/* Error Message */}
                {error && (
                  <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/30 rounded-lg flex items-start gap-3">
                    <span className="material-symbols-outlined text-red-600 dark:text-red-400 text-[20px] flex-shrink-0">error</span>
                    <p className="text-sm text-red-600 dark:text-red-400" style={{ fontWeight: 500 }}>
                      {error}
                    </p>
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
                  {/* Email Input */}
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
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] placeholder:text-slate-400 transition-all"
                        placeholder="Enter your email"
                        required
                        disabled={isLoading}
                      />
                    </div>
                  </label>

                  {/* Password Input */}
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
                        onChange={handleInputChange}
                        className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-[#2563eb]/20 focus:border-[#2563eb] placeholder:text-slate-400 transition-all"
                        placeholder="Enter your password"
                        required
                        disabled={isLoading}
                      />
                    </div>
                  </label>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3 px-4 bg-green-600 hover:bg-green-700 disabled:bg-slate-400 disabled:cursor-not-allowed text-white rounded-lg text-sm transition-all shadow-md shadow-green-500/20 flex items-center justify-center gap-2 mt-2"
                    style={{ fontWeight: 600 }}
                  >
                    {isLoading ? (
                      <>
                        <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                        <span>Signing In...</span>
                      </>
                    ) : (
                      <>
                        <span className="material-symbols-outlined text-[20px]">login</span>
                        <span>Sign In</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Features */}
        <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm rounded-xl border border-slate-200 dark:border-slate-800 p-6">
          <h3 className="text-lg text-slate-900 dark:text-white mb-4 text-center" style={{ fontWeight: 600 }}>
            Key Features
          </h3>
          <div className="grid md:grid-cols-3 gap-4">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[#2563eb] text-[24px]">receipt_long</span>
              <div>
                <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>Receipt Management</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Track and approve receipts</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[#2563eb] text-[24px]">child_care</span>
              <div>
                <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>Child Management</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Monitor balances and services</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[#2563eb] text-[24px]">checklist</span>
              <div>
                <p className="text-sm text-slate-900 dark:text-white" style={{ fontWeight: 600 }}>Daily Usage</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Track daily service usage</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


