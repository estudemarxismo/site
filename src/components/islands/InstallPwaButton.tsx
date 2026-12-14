import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/**
 * Botão discreto de instalação do PWA (progressive enhancement via `beforeinstallprompt`).
 * Só aparece quando o navegador sinaliza que o site é instalável e ainda não está em modo standalone.
 */
export function InstallPwaButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (!deferredPrompt || installed) return null;

  const handleInstall = async () => {
    const promptEvent = deferredPrompt;
    setDeferredPrompt(null);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalled(true);
      }
    } catch {
      // Usuário dispensou o prompt nativo do navegador
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleInstall()}
      data-testid="install-pwa-btn"
      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 text-sm font-medium text-[var(--color-accent)] underline-offset-4 transition-colors duration-[var(--duration-micro)] hover:underline"
    >
      <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Instalar aplicativo offline</span>
    </button>
  );
}
