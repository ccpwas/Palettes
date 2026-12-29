import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={(event) => {
          void install();
          if (event.detail > 0) event.currentTarget.blur();
        }}
        aria-label="Install Palettes app"
        className="fixed top-4 right-16 z-50 flex h-11 w-11 items-center justify-center bg-transparent border-0 p-0 text-white mix-blend-difference opacity-80 transition-opacity duration-150 hover:opacity-100 focus:outline-none focus-visible:opacity-100 focus-visible:scale-110 cursor-pointer select-none"
      >
        <Download className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={(event) => {
            setShowIOSGuide(true);
            if (event.detail > 0) event.currentTarget.blur();
          }}
          aria-label="Add Palettes to iPhone Home Screen"
          className="fixed top-4 right-16 z-50 flex h-11 w-11 items-center justify-center bg-transparent border-0 p-0 text-white mix-blend-difference opacity-80 transition-opacity duration-150 hover:opacity-100 focus:outline-none focus-visible:opacity-100 focus-visible:scale-110 cursor-pointer select-none"
        >
          <Share className="h-5 w-5" strokeWidth={1.6} aria-hidden="true" />
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-5 backdrop-blur-sm"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-xs rounded-2xl border border-white/12 bg-[#0b0c12] p-5 text-white shadow-2xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/apple-touch-icon.png"
                    alt="Palettes icon"
                    className="h-12 w-12 rounded-xl"
                  />
                  <div>
                    <h2 id="ios-install-title" className="text-sm font-medium tracking-wide text-white">
                      Palettes
                    </h2>
                    <p className="text-xs text-white/60">Add to Home Screen</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="flex h-8 w-8 items-center justify-center bg-transparent border-0 text-white/60 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-4 space-y-2 text-xs leading-relaxed text-white/80">
                <li>1. Tap the Share button in Safari.</li>
                <li>2. Select Add to Home Screen.</li>
              </ol>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
