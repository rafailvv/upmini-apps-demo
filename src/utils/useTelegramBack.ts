import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// One owner per visible screen. A stateful screen may return through its own
// steps before falling back to the router's in-app history.
export function useTelegramBack(stepBack?: () => void, disabled = false) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const handler = useRef<() => void>(() => {});
  const visible = !disabled && (Boolean(stepBack) || pathname !== '/');

  useEffect(() => {
    handler.current = stepBack ?? (() => {
      if (window.history.state?.idx > 0) {
        navigate(-1);
      } else {
        const appRoot = pathname.match(/^\/miniapp\/[^/]+/)?.[0];
        navigate(appRoot && appRoot !== pathname.replace(/\/+$/, '') ? appRoot : '/', { replace: true });
      }
    });
  }, [stepBack, pathname, navigate]);

  useEffect(() => {
    const button = window.Telegram?.WebApp?.BackButton;
    if (!button) return;
    if (!visible) {
      button.hide();
      return;
    }
    const back = () => handler.current();
    button.onClick(back);
    button.show();
    return () => {
      button.offClick(back);
      button.hide();
    };
  }, [visible]);
}
