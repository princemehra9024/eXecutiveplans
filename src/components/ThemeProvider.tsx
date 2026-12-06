import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { flushSync } from 'react-dom';

type Theme = 'dark' | 'light';

type ThemeProviderProps = {
  children: React.ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
};

type ThemeProviderState = {
  theme: Theme;
  toggleTheme: (originX: number, originY: number) => void;
  isAnimating: boolean;
};

const initialState: ThemeProviderState = {
  theme: 'light',
  toggleTheme: () => null,
  isAnimating: false,
};

const ThemeProviderContext = createContext<ThemeProviderState>(initialState);

export function ThemeProvider({
  children,
  defaultTheme = 'light',
  storageKey = 'vite-ui-theme',
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = useState<Theme>(
    () => (localStorage.getItem(storageKey) as Theme) || defaultTheme
  );
  const [isAnimating, setIsAnimating] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const lockRef = useRef(false);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
  }, [theme]);

  const toggleTheme = useCallback((originX: number, originY: number) => {
    if (lockRef.current) return;
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const root = window.document.documentElement;

    const endRadius = Math.hypot(
      Math.max(originX, window.innerWidth - originX),
      Math.max(originY, window.innerHeight - originY)
    );

    // Use View Transitions API if supported
    if ((document as any).startViewTransition) {
      lockRef.current = true;
      setIsAnimating(true);

      root.style.setProperty('--theme-toggle-x', `${originX}px`);
      root.style.setProperty('--theme-toggle-y', `${originY}px`);
      root.style.setProperty('--theme-toggle-r', `${Math.ceil(endRadius)}px`);
      root.classList.add('theme-transitioning', 'theme-capturing');

      const transition = (document as any).startViewTransition(() => {
        flushSync(() => {
          root.classList.remove('light', 'dark');
          root.classList.add(nextTheme);
          localStorage.setItem(storageKey, nextTheme);
          setTheme(nextTheme);
        });
      });

      transition.ready
        .then(() => {
          root.classList.remove('theme-capturing');
          window.dispatchEvent(
            new CustomEvent('ep-theme-wave', {
              detail: { x: originX, y: originY, nextTheme }
            })
          );
        })
        .catch(() => {
          root.classList.remove('theme-capturing');
        });

      transition.finished.finally(() => {
        root.classList.remove('theme-transitioning', 'theme-capturing');
        root.style.removeProperty('--theme-toggle-x');
        root.style.removeProperty('--theme-toggle-y');
        root.style.removeProperty('--theme-toggle-r');
        lockRef.current = false;
        setIsAnimating(false);
      });
    } else {
      // Fallback: manual smooth ripple overlay
      lockRef.current = true;
      setIsAnimating(true);
      const overlay = overlayRef.current;
      if (!overlay) {
        flushSync(() => {
          root.classList.remove('light', 'dark');
          root.classList.add(nextTheme);
          localStorage.setItem(storageKey, nextTheme);
          setTheme(nextTheme);
        });
        lockRef.current = false;
        setIsAnimating(false);
        return;
      }

      const diameter = endRadius * 2 + 40;
      overlay.style.left = `${originX}px`;
      overlay.style.top = `${originY}px`;
      overlay.style.width = `${diameter}px`;
      overlay.style.height = `${diameter}px`;
      overlay.style.marginLeft = `-${diameter / 2}px`;
      overlay.style.marginTop = `-${diameter / 2}px`;
      overlay.style.backgroundColor = nextTheme === 'dark' ? '#070709' : '#F3F2EE';
      overlay.style.transform = 'scale(0)';
      overlay.style.opacity = '1';
      overlay.style.transition = 'none';
      overlay.style.display = 'block';

      overlay.offsetHeight;

      overlay.style.transition = 'transform 0.62s cubic-bezier(0.22, 1, 0.36, 1)';
      overlay.style.transform = 'scale(1)';

      window.dispatchEvent(
        new CustomEvent('ep-theme-wave', {
          detail: { x: originX, y: originY, nextTheme }
        })
      );

      setTimeout(() => {
        flushSync(() => {
          root.classList.remove('light', 'dark');
          root.classList.add(nextTheme);
          localStorage.setItem(storageKey, nextTheme);
          setTheme(nextTheme);
        });

        overlay.style.transition = 'opacity 0.28s ease';
        overlay.style.opacity = '0';
        setTimeout(() => {
          overlay.style.display = 'none';
          lockRef.current = false;
          setIsAnimating(false);
        }, 280);
      }, 360);
    }
  }, [theme, storageKey]);

  const value = { theme, toggleTheme, isAnimating };

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
      {/* Fallback ripple overlay (used when View Transitions API is not available) */}
      <div
        ref={overlayRef}
        style={{
          position: 'fixed',
          display: 'none',
          borderRadius: '50%',
          zIndex: 99999,
          pointerEvents: 'none',
        }}
      />
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const context = useContext(ThemeProviderContext);
  if (context === undefined)
    throw new Error('useTheme must be used within a ThemeProvider');
  return context;
};
