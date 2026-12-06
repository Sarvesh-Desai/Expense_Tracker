import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '../../services/api';
import { errorMessage } from '../../utils/finance';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await authService.forgotPassword({ email });
      setSent(true);
      toast.success(data.message);
    } catch (error) {
      toast.error(errorMessage(error, 'Could not request a password reset'));
    } finally { setLoading(false); }
  };

  return (
    <div>
      <div className="mb-8"><p className="mb-2 text-sm font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">Account recovery</p><h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Reset your password</h1><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{sent ? 'If that email is registered, a reset link is on its way.' : 'Enter your email and we’ll send you a secure reset link.'}</p></div>
      {!sent && <form onSubmit={submit} className="space-y-5"><Input label="Email address" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" icon={Mail} autoComplete="email" required /><Button type="submit" fullWidth loading={loading}>Send reset link</Button></form>}
      <Link to="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400"><ArrowLeft className="h-4 w-4" /> Back to sign in</Link>
    </div>
  );
}
