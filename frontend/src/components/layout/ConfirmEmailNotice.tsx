import { useEffect, useState } from 'react';
import { MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth } from '../../services/auth';

/** Asks signed-in people to confirm their email. It never blocks them from using the app. */
export default function ConfirmEmailNotice() {
  const [email, setEmail] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => auth.watchUnconfirmedEmail(setEmail), []);

  if (!email) return null;

  const resend = async () => {
    setSending(true);
    try {
      await auth.sendConfirmationEmail();
      toast.success('Link sent. Check your spam folder too.');
    } catch (err) {
      toast.error((err as Error).message || 'Could not send the link.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="status"
      className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-primary-200 bg-primary-50 px-4 py-3 text-sm text-gray-800 dark:border-primary-900 dark:bg-primary-950/30 dark:text-gray-200"
    >
      <MailCheck size={18} className="shrink-0 text-primary-600 dark:text-primary-400" aria-hidden="true" />
      <p className="min-w-0 flex-1 basis-52 break-words">
        Confirm your email with the link we send to <strong>{email}</strong>.
      </p>
      <button
        type="button"
        onClick={resend}
        disabled={sending}
        className="font-semibold text-primary-700 hover:underline disabled:opacity-50 dark:text-primary-300"
      >
        {sending ? 'Sending…' : 'Send the link again'}
      </button>
    </div>
  );
}
