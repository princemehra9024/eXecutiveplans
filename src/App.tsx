/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import SmoothScroll from './components/SmoothScroll';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Preloader from './components/Preloader';

import GhostMascot from './components/GhostMascot';
import NoiseOverlay from './components/NoiseOverlay';
import FlowingRiver from './components/FlowingRiver';
import { ThemeProvider } from './components/ThemeProvider';

import Home from './pages/Home';
import ServiceDetail from './pages/ServiceDetail';
import AboutPage from './pages/AboutPage';
import ProjectsPage from './pages/ProjectsPage';
import SkillsPage from './pages/SkillsPage';
import ContactPage from './pages/ContactPage';
import ClientsPage from './pages/ClientsPage';
import LeadsPage from './pages/LeadsPage';
import DemosPage from './pages/DemosPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    // Force browser to not restore scroll position on reload, and start at the top
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
    if ((window as any).lenis) {
      (window as any).lenis.scrollTo(0, { immediate: true });
    }
  }, []);

  useEffect(() => {
    // Instantly reset scroll to top on page navigation, unless there is a hash in the URL
    if (!hash) {
      window.scrollTo(0, 0);
      if ((window as any).lenis) {
        (window as any).lenis.scrollTo(0, { immediate: true });
      }
    }
  }, [pathname, hash]);

  return (
    <ThemeProvider defaultTheme="light">
      <Preloader />
      <SmoothScroll>

        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/services/:serviceId" element={<ServiceDetail />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/work" element={<ProjectsPage />} />
            <Route path="/skills" element={<SkillsPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/leads" element={<LeadsPage />} />
            <Route path="/demos" element={<DemosPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        {pathname !== '/leads' && <Footer />}

        {pathname !== '/leads' && <GhostMascot />}
        <NoiseOverlay />
        {pathname !== '/leads' && pathname !== '/demos' && <FlowingRiver />}
      </SmoothScroll>
    </ThemeProvider>
  );
}
