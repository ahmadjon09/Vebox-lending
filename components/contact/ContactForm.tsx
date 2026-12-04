'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { PhoneInput, type PhoneState } from '@/components/phone-input/PhoneInput';
import { PaperPlaneRight } from '@phosphor-icons/react/dist/ssr';

const ENDPOINT = '/api/send';
const TURNSTILE_SITEKEY = process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY ?? '';

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          size: 'invisible';
          callback: (token: string) => void;
          'error-callback'?: () => void;
        },
      ) => string;
      reset: (id?: string) => void;
      remove: (id?: string) => void;
    };
    onTurnstileLoad?: () => void;
  }
}

export function ContactForm() {
  const t = useTranslations('form');
  const [phone, setPhone] = useState<PhoneState>({
    value: '',
    complete: false,
    valid: false,
    errorKey: 'errorIncomplete',
  });
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle');
  const [shakeSignal, setShakeSignal] = useState(0);
  const sendingRef = useRef(false);
  const turnstileToken = useRef('');
  const turnstileLoaded = useRef(false);

  const canSubmit = phone.valid && status !== 'sending' && status !== 'done';

  function loadTurnstile(): Promise<void> {
    if (!TURNSTILE_SITEKEY || turnstileLoaded.current) return Promise.resolve();
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = () => {
        const host = document.getElementById('turnstile-host');
        if (host && window.turnstile) {
          window.turnstile.render(host, {
            sitekey: TURNSTILE_SITEKEY,
            size: 'invisible',
            callback: (token: string) => {
              turnstileToken.current = token;
            },
          });
        }
        turnstileLoaded.current = true;
        resolve();
      };
      script.onerror = () => resolve(); // proceed without it — worker decides
      document.head.appendChild(script);
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (sendingRef.current) return; // double-submit guard

    if (!phone.valid) {
      setShakeSignal((s) => s + 1);
      toast.error(t(phone.errorKey === 'errorOperator' ? 'errorOperator' : 'errorPhone'));
      return;
    }

    sendingRef.current = true;
    setStatus('sending');

    try {
      if (TURNSTILE_SITEKEY) {
        await loadTurnstile();
        // give the invisible widget a moment to issue a token
        await new Promise((r) => setTimeout(r, 450));
      }

      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: `+998${phone.value}`,
          message,
          locale: document.documentElement.lang || 'uz',
          website: (document.getElementById('hp-website') as HTMLInputElement | null)?.value ?? '',
          turnstileToken: turnstileToken.current,
        }),
      });

      if (res.ok) {
        const body = (await res.json().catch(() => ({ ok: true }))) as { ok?: boolean };
        if (body.ok) {
          setStatus('done');
          toast.success(t('success'));
          return;
        }
      }
      if (res.status === 429) {
        toast.error(t('errorRate'));
      } else {
        toast.error(t('errorGeneric'));
      }
      setStatus('idle');
    } catch {
      toast.error(t('errorGeneric'));
      setStatus('idle');
    } finally {
      sendingRef.current = false;
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-2xl hairline glass p-6 sm:p-8">
      <PhoneInput
        label={t('phoneLabel')}
        hint={t('phoneHint')}
        validMessage={t('valid')}
        disabled={status !== 'idle'}
        errorMessages={{
          errorPhone: t('errorPhone'),
          errorOperator: t('errorOperator'),
          errorIncomplete: t('errorIncomplete'),
        }}
        onChange={setPhone}
        shakeSignal={shakeSignal}
      />

      <div className="mt-6">
        <label htmlFor="contact-message" className="text-sm font-semibold text-paper">
          {t('messageLabel')}
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={3}
          maxLength={1000}
          disabled={status !== 'idle'}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t('messagePlaceholder')}
          className="mt-2.5 w-full resize-y rounded-lg border border-[color:var(--color-hairline-strong)] bg-[color:var(--color-glass)] px-4 py-3 text-sm text-paper placeholder:text-muted-2 focus:border-accent focus:outline-none"
        />
      </div>

      {/* honeypot — humans never see or fill this */}
      <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden>
        <label htmlFor="hp-website">Website</label>
        <input
          id="hp-website"
          name="website"
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
          defaultValue=""
        />
      </div>

      {/* Turnstile mounts here (invisible) */}
      <div id="turnstile-host" className="hidden" />

      <button
        type="submit"
        disabled={!canSubmit}
        className={`mt-7 inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full px-7 text-sm font-semibold transition-colors duration-150 sm:w-auto ${
          canSubmit
            ? 'bg-accent text-ink shadow-glow hover:bg-accent-2'
            : 'cursor-not-allowed border border-[color:var(--color-hairline)] text-muted-2'
        }`}
      >
        {status === 'sending' ? (
          <>
            <span
              className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              aria-hidden
            />
            {t('sending')}
          </>
        ) : status === 'done' ? (
          t('success')
        ) : (
          <>
            {t('submit')}
            <PaperPlaneRight size={16} weight="bold" aria-hidden />
          </>
        )}
      </button>
      <p className="sr-only" aria-live="polite">
        {status === 'sending' ? t('loading') : ''}
      </p>
    </form>
  );
}
