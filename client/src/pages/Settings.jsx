import { useState, useEffect } from 'react';
import {
  User,
  Shield,
  Sliders,
  LogOut,
  Moon,
  Sun,
  Lock,
  Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';
import { userService } from '../services/api';
import { errorMessage } from '../utils/finance';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import ConfirmDialog from '../components/ui/ConfirmDialog';

const CURRENCIES = [
  { value: 'INR', label: 'INR (₹) - Indian Rupee' },
  { value: 'USD', label: 'USD ($) - US Dollar' },
  { value: 'EUR', label: 'EUR (€) - Euro' },
  { value: 'GBP', label: 'GBP (£) - British Pound' },
];

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const { currency, setCurrency } = useCurrency();
  const { theme, toggleTheme } = useTheme();

  // Profile Section state
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileLoading, setProfileLoading] = useState(false);

  // Security Section state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [securityLoading, setSecurityLoading] = useState(false);

  // Preferences Section state
  const [selectedCurrency, setSelectedCurrency] = useState(currency || 'INR');
  const [prefLoading, setPrefLoading] = useState(false);

  // Logout dialog
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      if (user.currency) {
        setSelectedCurrency(user.currency);
      }
    }
  }, [user]);

  // Profile Save
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Name cannot be empty');
      return;
    }
    if (!email.trim()) {
      toast.error('Email cannot be empty');
      return;
    }

    setProfileLoading(true);
    try {
      const { data } = await userService.updateProfile({
        name: name.trim(),
        email: email.trim().toLowerCase(),
      });
      updateUser(data.user);
      toast.success('Profile details updated successfully');
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to update profile'));
    } finally {
      setProfileLoading(false);
    }
  };

  // Change Password
  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Please enter your current password');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('New password must be at least 6 characters long');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    setSecurityLoading(true);
    try {
      await userService.changePassword({
        currentPassword,
        newPassword,
      });
      toast.success('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to change password'));
    } finally {
      setSecurityLoading(false);
    }
  };

  // Preferences Save
  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setPrefLoading(true);
    try {
      setCurrency(selectedCurrency);
      if (user) {
        const { data } = await userService.updateProfile({
          currency: selectedCurrency,
        });
        updateUser(data.user);
      }
      toast.success('Preferences saved successfully');
    } catch (err) {
      toast.error(errorMessage(err, 'Failed to save preferences'));
    } finally {
      setPrefLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Page Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Account Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your personal profile, credentials, and app preferences.
        </p>
      </div>

      {/* 1. Profile Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Profile Information
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Update your account name and email address.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              name="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              icon={User}
              required
            />
            <Input
              label="Email Address"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              icon={Mail}
              required
            />
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={profileLoading}>
              Save Profile
            </Button>
          </div>
        </form>
      </section>

      {/* 2. Security Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Security & Password
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ensure your account is using a long and strong password.
            </p>
          </div>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          <Input
            label="Current Password"
            name="currentPassword"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="••••••••"
            icon={Lock}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="New Password"
              name="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              icon={Lock}
              required
            />
            <Input
              label="Confirm New Password"
              name="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              icon={Lock}
              required
            />
          </div>

          {/* Password Requirements Display */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl text-xs space-y-1.5 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-800">
            <p className="font-semibold text-slate-700 dark:text-slate-300">
              Password Requirements:
            </p>
            <ul className="list-disc list-inside space-y-0.5">
              <li>Minimum 6 characters in length</li>
              <li>Recommended to include numbers, uppercase & symbols</li>
              <li>Cannot match your existing password</li>
            </ul>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={securityLoading} variant="primary">
              Change Password
            </Button>
          </div>
        </form>
      </section>

      {/* 3. Preferences Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Application Preferences
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Configure default currency and visual theme styling.
            </p>
          </div>
        </div>

        <form onSubmit={handleSavePreferences} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
            {/* Currency Selector */}
            <Select
              label="Preferred Currency"
              name="currency"
              value={selectedCurrency}
              onChange={(e) => setSelectedCurrency(e.target.value)}
              options={CURRENCIES}
            />

            {/* Theme Toggle */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Interface Theme
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex items-center justify-between w-full px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  <span className="flex items-center gap-2">
                    {theme === 'dark' ? (
                      <Moon className="w-4 h-4 text-purple-400" />
                    ) : (
                      <Sun className="w-4 h-4 text-amber-500" />
                    )}
                    {theme === 'dark' ? 'Dark Theme Enabled' : 'Light Theme Enabled'}
                  </span>
                  <span className="text-xs text-primary-600 dark:text-primary-400 underline">
                    Switch to {theme === 'dark' ? 'Light' : 'Dark'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" loading={prefLoading}>
              Save Preferences
            </Button>
          </div>
        </form>
      </section>

      {/* 4. Account Section */}
      <section className="bg-red-50/50 dark:bg-red-950/20 rounded-2xl border border-red-200 dark:border-red-900/40 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-red-900 dark:text-red-300">
            Sign Out of Account
          </h2>
          <p className="text-xs text-red-700 dark:text-red-400 mt-0.5">
            End your current session on this device. You will need to sign in again to access your dashboard.
          </p>
        </div>

        <Button
          variant="danger"
          size="md"
          onClick={() => setLogoutDialogOpen(true)}
          className="shrink-0"
        >
          <LogOut className="w-4 h-4 mr-1.5" />
          Log Out
        </Button>
      </section>

      {/* Logout Confirmation Dialog */}
      <ConfirmDialog
        isOpen={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        onConfirm={logout}
        title="Sign Out"
        message="Are you sure you want to sign out of your ExpenseFlow account?"
        confirmLabel="Sign Out"
        confirmVariant="danger"
      />
    </div>
  );
}
