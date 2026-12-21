import React, { useEffect, useState } from "react";

export default function InstallPwaButton() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  const isIos =
    typeof navigator !== "undefined" &&
    /iphone|ipad|ipod/i.test(navigator.userAgent) &&
    !window.MSStream;

  useEffect(() => {
    const standalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      window.navigator.standalone === true;
    if (standalone) {
      setIsInstalled(true);
      return;
    }

    function onBeforeInstall(e) {
      e.preventDefault();
      setDeferredPrompt(e);
    }

    function onAppInstalled() {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (isInstalled) return null;

  async function handleInstallClick() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") {
        setDeferredPrompt(null);
      }
    } else {
      setShowIosGuide(true);
    }
  }

  // Always show on mobile/supported browsers or when prompt is ready
  const shouldShowButton = Boolean(deferredPrompt || isIos || window.innerWidth <= 960);

  return (
    <>
      {shouldShowButton && (
        <button
          type="button"
          className="btn btn-install"
          onClick={handleInstallClick}
          title="تثبيت التطبيق على شاشة الموبايل"
        >
          <span>📲</span>
          <span className="btn-label">تثبيت كتطبيق</span>
        </button>
      )}

      {showIosGuide && (
        <div
          className="modal-backdrop"
          onClick={() => setShowIosGuide(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="modal-sheet modal-sheet-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>تثبيت التطبيق على الموبايل</h3>
                <p>يعمل كتطبيق مستقل وبدون إنترنت</p>
              </div>
              <button
                type="button"
                className="icon-close-btn"
                onClick={() => setShowIosGuide(false)}
              >
                ✕
              </button>
            </div>
            <div className="install-guide-body">
              {isIos ? (
                <ol>
                  <li>
                    اضغط على زر المشاركة <strong>(Share ⬆️)</strong> في أسفل متصفح Safari.
                  </li>
                  <li>
                    اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.
                  </li>
                  <li>اضغط <strong>إضافة (Add)</strong> وسيظهر التطبيق على موبايلك.</li>
                </ol>
              ) : (
                <ol>
                  <li>افتح الموقع عبر رابط HTTPS (أو localhost) من متصفح Chrome.</li>
                  <li>
                    اضغط على قائمة المتصفح (⋮) واختر{" "}
                    <strong>تثبيت التطبيق (Install app / Add to Home screen)</strong>.
                  </li>
                </ol>
              )}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => setShowIosGuide(false)}
              >
                فهمت
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
