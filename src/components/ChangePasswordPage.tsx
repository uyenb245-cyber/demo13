/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useDatabase } from '../context/DatabaseContext';
import { Key, ShieldAlert, ArrowRight, BookOpen } from 'lucide-react';

interface ChangePasswordPageProps {
  onLogout: () => void;
}

export const ChangePasswordPage: React.FC<ChangePasswordPageProps> = ({ onLogout }) => {
  const { currentUser, changePassword } = useDatabase();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!currentUser) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!newPassword) {
      setErrorMsg('Please specify a new stronger password.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('Password should be at least 6 characters in length.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please verify.');
      return;
    }

    try {
      changePassword(currentUser.id, newPassword);
      setSuccessMsg('Your security password has been changed successfully! Authorizing access...');
    } catch (_) {
      setErrorMsg('An unexpected security error occurred during reset.');
    }
  };

  return (
    <div id="password-reset-root" className="min-h-screen bg-[#050816] flex flex-col justify-center py-16 px-4 sm:px-6 lg:px-8 text-white relative overflow-hidden antialiased select-none">
      
      {/* Background Visual glow lights */}
      <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-[#6D5DF6]/10 blur-[110px] pointer-events-none"></div>
      <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-[#7C4DFF]/10 blur-[110px] pointer-events-none"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center z-10">
        <div className="flex justify-center mb-5">
          <div className="w-12 h-12 bg-[#111936] rounded-xl flex items-center justify-center border border-[#EF4444]/35 shadow-md shadow-[#EF4444]/10">
            <ShieldAlert className="w-6 h-6 text-[#EF4444]" />
          </div>
        </div>
        
        <h2 className="text-2xl font-black uppercase tracking-tight text-white">
          SECURITY PROTOCOL ACTIVATED
        </h2>
        
        <p className="mt-2 text-xs text-slate-400 uppercase tracking-widest leading-relaxed">
          First-time login credentials must be changed before accessing the unified database portal.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="bg-[#111936] py-8 px-6 shadow-2xl rounded-2xl border border-red-500/20 sm:px-10 space-y-6">
          
          <div className="p-3 bg-red-955/15 border border-red-910/25 rounded-xl text-[11px] text-red-300 leading-relaxed font-sans text-left flex gap-2.5">
            <span className="font-bold text-red-400 shrink-0 uppercase">Notice:</span>
            <span>You are currently authenticated as <strong className="text-white">{currentUser.name}</strong> under the <strong className="text-[#6D5DF6]">{currentUser.role}</strong> administrative role.</span>
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-950/20 text-[#EF4444] border border-[#EF4444]/30 rounded-xl text-xs font-semibold text-left">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/30 rounded-xl text-xs font-semibold text-left">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs text-left">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-350 mb-1.5">
                New Security Password
              </label>
              <div className="relative rounded-md shadow-inner">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Key className="h-4 w-4" />
                </div>
                <input
                  id="input-new-password"
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min length 6 characters"
                  className="block w-full pl-10 pr-3 py-3 border border-slate-700 bg-[#050816]/50 rounded-xl focus:outline-none focus:border-[#6D5DF6] focus:ring-1 focus:ring-[#6D5DF6] text-white transition-all text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-350 mb-1.5">
                Confirm New Password
              </label>
              <div className="relative rounded-md shadow-inner">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Key className="h-4 w-4" />
                </div>
                <input
                  id="input-confirm-password"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password to match"
                  className="block w-full pl-10 pr-3 py-3 border border-slate-700 bg-[#050816]/50 rounded-xl focus:outline-none focus:border-[#6D5DF6] focus:ring-1 focus:ring-[#6D5DF6] text-white transition-all text-xs"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <button
                id="btn-submit-change-password"
                type="submit"
                className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl text-xs font-extrabold uppercase tracking-[0.12em] text-white bg-gradient-to-r from-red-650 value-red-500 to-red-600 hover:from-red-600 hover:to-red-500 transition-all cursor-pointer shadow-lg hover:scale-[1.01]"
              >
                Reset Password <ArrowRight className="w-4 h-4" />
              </button>

              <button
                id="btn-cancel-reset"
                type="button"
                onClick={onLogout}
                className="w-full text-center py-2 text-[10px] uppercase tracking-wider text-slate-400 hover:text-white transition-all cursor-pointer font-semibold"
              >
                Abort and Exit
              </button>
            </div>
          </form>

        </div>
      </div>
    </div>
  );
};
