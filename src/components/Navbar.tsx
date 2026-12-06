import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Menu, X, ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import Magnetic from './Magnetic';
import ThemeToggle from './ThemeToggle';
import logoImg from '../assets/executive-logo.png';

export default function Navbar() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();


  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const timeoutId = setTimeout(() => {
        const element = document.getElementById(id);
        if (element) {
          if ((window as any).lenis) {
            (window as any).lenis.scrollTo(element, { 
              duration: 1.5,
              easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
            });
          } else {
            element.scrollIntoView({ behavior: 'smooth' });
          }
        }
      }, 100);
      return () => clearTimeout(timeoutId);
    }
  }, [location.hash, location.pathname]);

  const scrollToTop = () => {
    if ((window as any).lenis) {
      (window as any).lenis.scrollTo(0, { duration: 1.5 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setIsMobileMenuOpen(false);
  };

  const navLinks = ['Services', 'Work', 'About', 'Contact'];

  const isLeadsPage = location.pathname === '/leads';

  if (isLeadsPage) {
    return (
      <header className="sticky top-0 z-40 w-full border-b border-[var(--crm-border)] bg-[var(--crm-bg)]/85 backdrop-blur-xl text-[var(--crm-text)] transition-colors duration-300">
        <motion.div
          initial={{ y: -12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="max-w-[1440px] mx-auto px-4 md:px-8 h-14 flex justify-between items-center gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg hover:bg-[var(--crm-surface-elevated)] font-body text-xs font-medium text-[var(--crm-muted)] hover:text-[var(--crm-text)] transition-colors group shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              <span>Back to Agency</span>
            </Link>
            <span className="hidden md:block h-4 w-px bg-[var(--crm-border)]" />
            <div className="hidden md:flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-full bg-zinc-950 border border-[var(--crm-border)] flex items-center justify-center p-1 shrink-0">
                <img src={logoImg} alt="Executive Plans" className="w-full h-full object-contain" />
              </div>
              <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--crm-muted)] truncate">
                Executive Plans
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="w-6 h-6 rounded-md bg-[var(--crm-accent)]/15 border border-[var(--crm-accent)]/40 flex items-center justify-center text-[var(--crm-accent)] font-mono font-bold text-[10px] tracking-tighter">
              EX
            </span>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--crm-text)]">
              EX CRM Command
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--crm-surface)] border border-[var(--crm-border)] text-[var(--crm-accent)] text-[10px] font-mono font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--crm-accent)] animate-pulse" />
              Live
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--crm-surface)] border border-[var(--crm-border)] text-[10px] font-mono text-[var(--crm-muted)]">
              <kbd className="px-1 py-0.2 rounded bg-[var(--crm-surface-elevated)] border border-[var(--crm-border)] text-[var(--crm-text)]">/</kbd>
              <span>Search</span>
            </span>
            <ThemeToggle />
          </div>
        </motion.div>
      </header>
    );
  }

  return (
    <>
      <div className="navbar-glow-wrapper">
        <div className="navbar-glow-inner">
          <motion.nav
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="w-full px-6 py-4 flex justify-between items-center transition-colors bg-bg/80 backdrop-blur-xl rounded-full"
          >
        <Link 
          to="/" 
          onClick={scrollToTop}
          className="font-display text-xl md:text-2xl uppercase tracking-tighter text-text leading-none flex items-center gap-3 hover:scale-[1.01] transition-transform"
        >
          <div className="w-10 h-10 rounded-full bg-zinc-950 flex items-center justify-center p-2 shadow-md shrink-0 border border-zinc-800">
            <img 
              src={logoImg} 
              alt="Executive Plans Logo" 
              className="w-full h-full object-contain" 
            />
          </div>
          <span className="flex items-center">
            EXECUTIVE<span className="ml-1 text-brand">PLANS</span>
          </span>
        </Link>
        
        <div className="hidden md:flex gap-8 items-center text-sm font-body font-medium uppercase tracking-widest text-text">
          {navLinks.map((item) => (
            <Magnetic key={item}>
              <Link 
                to={['About', 'Skills', 'Contact', 'Work'].includes(item) ? `/${item.toLowerCase()}` : `/#${item.toLowerCase()}`} 
                className="group relative py-1 hover:text-brand transition-colors block"
              >
                {item}
                <span className="absolute left-0 bottom-0 w-full h-[2px] bg-brand origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100" />
              </Link>
            </Magnetic>
          ))}
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <Magnetic>
            <Link
              to="/leads"
              className="relative group w-9 h-9 md:w-10 md:h-10 rounded-full bg-text/5 hover:bg-brand/10 border border-text/10 hover:border-brand/50 flex items-center justify-center transition-all duration-300 shadow-sm"
              title="EX Leads CRM (Manager Access)"
              aria-label="Executive Leads Portal"
            >
              <span className="font-display font-black text-[11px] md:text-xs tracking-tighter text-text group-hover:text-brand transition-colors">
                EX
              </span>
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 md:w-2.5 md:h-2.5 rounded-full bg-brand animate-pulse ring-2 ring-bg" />
            </Link>
          </Magnetic>

          <Magnetic>
            <ThemeToggle />
          </Magnetic>
          
          <Magnetic>
            <button 
              className="md:hidden w-10 h-10 rounded-full bg-text/5 flex items-center justify-center backdrop-blur-md border border-text/10 hover:bg-brand hover:text-brand-foreground hover:border-brand transition-colors text-text"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </Magnetic>
        </div>
      </motion.nav>
        </div>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 z-40 bg-bg/95 backdrop-blur-3xl flex flex-col items-center justify-center pt-20"
          >
            <div className="flex flex-col gap-8 text-center">
              {navLinks.map((item) => (
                <Link 
                  key={item} 
                  to={['About', 'Skills', 'Contact', 'Work'].includes(item) ? `/${item.toLowerCase()}` : `/#${item.toLowerCase()}`} 
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="font-display text-4xl uppercase tracking-tighter text-text hover:text-brand transition-colors"
                >
                  {item}
                </Link>
              ))}

              <Link 
                to="/leads" 
                onClick={() => setIsMobileMenuOpen(false)}
                className="font-display text-3xl uppercase tracking-tighter text-brand transition-colors flex items-center justify-center gap-3 pt-4 border-t border-border/40"
              >
                <span className="text-[10px] px-2 py-0.5 rounded-full border border-brand font-mono font-bold">PORTAL</span>
                EX Leads CRM
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
