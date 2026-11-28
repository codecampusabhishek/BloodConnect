import React, { useState } from 'react';
import { Lock, Eye, EyeOff, KeyRound, Trash2, X, CheckCircle2, AlertCircle } from 'lucide-react';
import API from '../services/api';

export default function AccountSecurityPanel({
  user,
  onLogout,
  onSuccess,
  onError,
  allowDelete = true
}) {
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 8) {
      onError?.('New password must be at least 8 characters long.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      onError?.('New password and confirmation do not match.');
      return;
    }
    setSavingPw(true);
    try {
      const res = await API.put('/auth/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      onSuccess?.(res.data?.message || 'Password updated successfully.');
    } catch (err) {
      onError?.(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setSavingPw(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleting(true);
    setDeleteError('');
    try {
      await API.delete('/auth/account', {
        data: deletePassword ? { password: deletePassword } : undefined
      });
      setShowDeleteModal(false);
      onLogout?.();
    } catch (err) {
      setDeleteError(err.response?.data?.message || 'Failed to delete account. Please verify your password.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Change Password Card */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-bordergrey shadow-sm space-y-5"
      >
        <div className="flex items-center justify-between border-b border-bordergrey pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-burgundy/10 text-burgundy flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-editorial text-xl font-bold text-darktext">Password & Security</h3>
              <p className="text-xs text-subtext">Update your login password. Minimum 8 characters required.</p>
            </div>
          </div>
          {user?.emailVerified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              OTP Verified
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
              Current Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showCurrent ? 'text' : 'password'}
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                placeholder="Enter current password"
                className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
              />
              <button
                type="button"
                onClick={() => setShowCurrent((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-subtext hover:text-darktext"
                aria-label="Toggle current password visibility"
              >
                {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
              New Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                placeholder="Min. 8 characters"
                className="w-full text-sm pl-10 pr-10 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
              />
              <button
                type="button"
                onClick={() => setShowNew((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-subtext hover:text-darktext"
                aria-label="Toggle new password visibility"
              >
                {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-subtext absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showNew ? 'text' : 'password'}
                required
                minLength={8}
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                placeholder="Repeat new password"
                className="w-full text-sm pl-10 pr-3.5 py-2.5 rounded-xl border border-bordergrey bg-offwhite/50 focus:bg-white focus:outline-none focus:border-burgundy"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPw}
            className="px-6 py-2.5 rounded-full bg-darktext text-white text-xs font-semibold hover:bg-burgundy transition disabled:opacity-50"
          >
            {savingPw ? 'Updating Password...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      {allowDelete && (
        <div className="rounded-3xl p-6 border border-red-200 bg-red-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-semibold text-sm text-red-800 flex items-center gap-2">
              <Trash2 className="w-4 h-4" />
              <span>Danger Zone — Delete Account</span>
            </h4>
            <p className="text-xs text-red-700/80 mt-1">
              Permanently remove your BloodConnect profile, donor eligibility records, and login access.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeletePassword('');
              setDeleteError('');
              setShowDeleteModal(true);
            }}
            className="px-5 py-2.5 rounded-full border border-red-300 bg-white text-red-700 text-xs font-semibold hover:bg-red-600 hover:text-white transition shrink-0"
          >
            Delete Account
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-bordergrey space-y-5">
            <div className="flex items-center justify-between border-b border-bordergrey pb-3">
              <h3 className="font-editorial text-xl font-bold text-red-700">Confirm Account Deletion</h3>
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                className="p-1.5 rounded-full hover:bg-neutralgrey text-subtext"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-subtext leading-relaxed">
              This action is permanent and cannot be undone. Enter your password to permanently delete{' '}
              <strong className="text-darktext">{user?.email}</strong>.
            </p>

            {deleteError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{deleteError}</span>
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-darktext mb-1">
                  Account Password
                </label>
                <input
                  type="password"
                  required
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password to confirm"
                  className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-bordergrey focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-5 py-2 rounded-full border border-bordergrey text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting}
                  className="px-6 py-2 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition disabled:opacity-60"
                >
                  {deleting ? 'Deleting...' : 'Permanently Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
