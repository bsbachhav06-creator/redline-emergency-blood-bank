import { useEffect, useRef, useState } from 'react';
import { ENV } from '../config/env';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
            },
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  onCredential: (idToken: string) => Promise<void>;
  onError: (message: string) => void;
  disabled?: boolean;
}

export function GoogleSignInButton({ onCredential, onError, disabled }: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadingScript, setLoadingScript] = useState(false);

  const clientId = ENV.googleClientId;
  const isConfigured = Boolean(clientId && clientId !== 'CHANGE_ME');

  useEffect(() => {
    if (!isConfigured || disabled) return;

    let cancelled = false;

    const initButton = () => {
      if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;
      containerRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) {
            void onCredential(response.credential);
          } else {
            onError('Google Sign-In was cancelled or did not return a credential.');
          }
        },
      });
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
      });
    };

    if (window.google?.accounts?.id) {
      initButton();
      return () => {
        cancelled = true;
      };
    }

    setLoadingScript(true);
    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    );
    const script = existingScript ?? document.createElement('script');
    if (!existingScript) {
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const handleLoad = () => {
      setLoadingScript(false);
      initButton();
    };
    const handleError = () => {
      setLoadingScript(false);
      if (!cancelled) {
        onError('Unable to load Google Identity Services script.');
      }
    };

    script.addEventListener('load', handleLoad);
    script.addEventListener('error', handleError);

    return () => {
      cancelled = true;
      script.removeEventListener('load', handleLoad);
      script.removeEventListener('error', handleError);
    };
  }, [clientId, disabled, isConfigured, onCredential, onError]);

  if (!isConfigured) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-700 px-3 py-2 text-center text-xs text-slate-500 dark:text-slate-400">
        Google Sign-In ready — set <code className="font-mono">VITE_GOOGLE_CLIENT_ID</code> in <code className="font-mono">.env</code> to enable.
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-2">
      {loadingScript && (
        <span className="text-xs text-slate-500 dark:text-slate-400">Loading Google Sign-In…</span>
      )}
      <div ref={containerRef} className="min-h-[40px] flex justify-center" />
    </div>
  );
}
