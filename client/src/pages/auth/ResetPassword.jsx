import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '../../services/api';
import { errorMessage } from '../../utils/finance';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!token) {
      toast.error('This password reset link is missing its token');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const { data } = await authService.resetPassword({ token, password });
      toast.success(data.message);
      navigate('/login', { replace: true });
    } catch (error) { toast.error(errorMessage(error, 'Could not reset password')); }
    finally { setLoading(false); }
  };

  return (
    <div>
      <div className="mb-8"><p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">Choose a new password</p><h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Set new password</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Use at least 8 characters. Reset links expire after 30 minutes.</p></div>
      {token ? <form onSubmit={submit} className="space-y-5"><Input label="New password" name="password" type="password" minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} icon={LockKeyhole} autoComplete="new-password" required /><Input label="Confirm new password" name="confirmPassword" type="password" minLength={8} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" required /><Button type="submit" fullWidth loading={loading}>Update password</Button></form> : <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">This link is incomplete. Request a new reset link.</p>}
      <Link to="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>
    </div>
  );
}
