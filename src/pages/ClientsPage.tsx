import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';

const TOTAL_SLOTS = 35;

export default function ClientsPage() {
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouse = (e: MouseEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouse);
    return () => window.removeEventListener('mousemove', handleMouse);
  }, []);

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: '#080809' }}>
      <SEO
        title="Our Clients | Executive Plans"
        description="A growing wall of brands we've designed and built for. From hospitals to hotels — every logo is a story."
      />

      {/* Cursor-tracked ambient light */}
      <div
        className="fixed pointer-events-none z-0 w-[600px] h-[600px] rounded-full"
        style={{
          left: mousePos.x - 300,
          top: mousePos.y - 300,
          background: 'radial-gradient(circle, rgba(160,120,50,0.05) 0%, transparent 65%)',
          transition: 'left 0.6s ease, top 0.6s ease',
          filter: 'blur(20px)',
        }}
      />

      {/* Static glow blobs */}
      <div className="fixed top-0 left-0 w-[700px] h-[700px] pointer-events-none z-0"
           style={{ background: 'radial-gradient(circle, rgba(40,60,120,0.05) 0%, transparent 65%)', filter: 'blur(60px)' }} />
      <div className="fixed bottom-0 right-0 w-[600px] h-[600px] pointer-events-none z-0"
           style={{ background: 'radial-gradient(circle, rgba(120,60,30,0.05) 0%, transparent 65%)', filter: 'blur(60px)' }} />

      {/* Grain overlay */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] z-0"
           style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.85\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")', backgroundSize: '180px' }} />

      <div className="relative z-10 max-w-[1480px] mx-auto px-6 md:px-14 pt-32 pb-24">

        {/* Back button */}
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-14"
        >
          <Link
            to="/work"
            className="inline-flex items-center gap-2.5 transition-colors duration-300 group"
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '0.7rem',
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              fontWeight: 700,
              color: 'rgba(255,255,255,0.28)',
            }}
          >
            <ArrowLeft size={13} className="transition-transform duration-300 group-hover:-translate-x-1" />
            Back to Work
          </Link>
        </motion.div>

        {/* Hero heading */}
        <div className="mb-20 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.55 }}
              className="uppercase tracking-[0.38em] text-xs font-bold mb-5"
              style={{ color: 'rgba(190,150,70,0.75)', fontFamily: 'var(--font-body)' }}
            >
              Our Network
            </motion.p>

            <div className="overflow-hidden">
              <motion.h1
                initial={{ y: '110%' }}
                animate={{ y: 0 }}
                transition={{ delay: 0.14, duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="font-bold tracking-tighter leading-[0.88] text-white block"
                style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(3rem, 9vw, 9rem)' }}
              >
                BRANDS WE'VE
              </motion.h1>
            </div>
            <div className="overflow-hidden">
              <motion.span
                initial={{ y: '110%' }}
                animate={{ y: 0 }}
                transition={{ delay: 0.22, duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="font-bold tracking-tighter leading-[0.88] block"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(3rem, 9vw, 9rem)',
                  WebkitTextStroke: '1.5px rgba(255,255,255,0.18)',
                  color: 'transparent',
                }}
              >
                BUILT FOR
              </motion.span>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="flex flex-col items-start md:items-end gap-3 md:pb-4"
          >
            <p className="text-sm leading-relaxed md:text-right max-w-[28ch]"
               style={{ fontFamily: 'var(--font-body)', color: 'rgba(255,255,255,0.3)' }}>
              A growing wall of logos — each one a project delivered with intention.
            </p>
            <span className="font-mono text-xs tracking-widest uppercase"
                  style={{ color: 'rgba(255,255,255,0.12)' }}>
              {TOTAL_SLOTS} collector spaces
            </span>
          </motion.div>
        </div>

        {/* Divider */}
        <motion.div
          initial={{ scaleX: 0 }} animate={{ scaleX: 1 }}
          transition={{ delay: 0.45, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="w-full h-px mb-16 origin-left"
          style={{ background: 'linear-gradient(to right, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 60%, transparent 100%)' }}
        />

        {/* Logo Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 gap-3 md:gap-4">
          {Array.from({ length: TOTAL_SLOTS }).map((_, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, scale: 0.82, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.5 + idx * 0.015, duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              onMouseEnter={() => setHoveredSlot(idx)}
              onMouseLeave={() => setHoveredSlot(null)}
              className="relative cursor-pointer"
              style={{ aspectRatio: '3/2', borderRadius: '12px', overflow: 'hidden' }}
            >
              {/* Base card */}
              <div
                className="absolute inset-0 transition-all duration-500"
                style={{
                  background: hoveredSlot === idx
                    ? 'linear-gradient(135deg, rgba(190,150,60,0.07) 0%, rgba(255,255,255,0.03) 100%)'
                    : 'rgba(255,255,255,0.025)',
                  border: hoveredSlot === idx
                    ? '1px solid rgba(190,150,60,0.38)'
                    : '1px solid rgba(255,255,255,0.055)',
                  boxShadow: hoveredSlot === idx
                    ? '0 8px 32px rgba(190,150,60,0.07), inset 0 1px 0 rgba(255,255,255,0.06)'
                    : 'none',
                  borderRadius: '12px',
                }}
              />
              {/* Radial glow */}
              <div
                className="absolute inset-0 transition-opacity duration-500 pointer-events-none"
                style={{
                  opacity: hoveredSlot === idx ? 1 : 0,
                  background: 'radial-gradient(circle at center, rgba(200,160,70,0.07) 0%, transparent 70%)',
                }}
              />
              {/* Plus */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300"
                  style={{
                    background: hoveredSlot === idx ? 'rgba(190,150,60,0.18)' : 'rgba(255,255,255,0.03)',
                    border: hoveredSlot === idx ? '1px solid rgba(190,150,60,0.45)' : '1px solid rgba(255,255,255,0.08)',
                    boxShadow: hoveredSlot === idx ? '0 0 16px rgba(190,150,60,0.12)' : 'none',
                  }}
                >
                  <span
                    className="text-base leading-none font-light transition-colors duration-300"
                    style={{ color: hoveredSlot === idx ? 'rgba(220,180,90,1)' : 'rgba(255,255,255,0.18)' }}
                  >+</span>
                </div>
              </div>
              {/* Index */}
              <span
                className="absolute bottom-2 right-2.5 font-mono transition-opacity duration-300"
                style={{
                  fontSize: '0.48rem',
                  letterSpacing: '0.08em',
                  color: 'rgba(255,255,255,0.08)',
                  opacity: hoveredSlot === idx ? 0.7 : 0.3,
                }}
              >
                {String(idx + 1).padStart(2, '0')}
              </span>
            </motion.div>
          ))}
        </div>

        {/* Footer strip */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.6 }}
          className="mt-20 flex flex-col md:flex-row items-center justify-between gap-6"
        >
          <p className="uppercase tracking-[0.28em] text-xs font-semibold"
             style={{ color: 'rgba(255,255,255,0.1)', fontFamily: 'var(--font-body)' }}>
            More clients added regularly
          </p>
          <div className="h-px flex-1 hidden md:block" style={{ background: 'rgba(255,255,255,0.05)' }} />
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 uppercase tracking-[0.2em] text-xs font-bold transition-opacity hover:opacity-100"
            style={{ color: 'rgba(190,150,60,0.6)', fontFamily: 'var(--font-body)' }}
          >
            Want your logo here? →
          </Link>
        </motion.div>

      </div>
    </div>
  );
}
