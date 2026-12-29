import { useState } from 'react';
import Navbar from '../components/landing/Navbar';
import HeroSection from '../components/landing/HeroSection';
import CourseCategoriesSection from '../components/landing/CourseCategoriesSection';
import PortalBannerSection from '../components/landing/PortalBannerSection';
import StudyResourcesSection from '../components/landing/StudyResourcesSection';
import FreeLecturesSection from '../components/landing/FreeLecturesSection';
import YoutubeCommunitySection from '../components/landing/YoutubeCommunitySection';
import FaqSection from '../components/landing/FaqSection';
import Footer from '../components/landing/Footer';
import AuthPreviewModal from '../components/landing/AuthPreviewModal';

export default function LandingPage() {
  const [authModalMode, setAuthModalMode] = useState(null);

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)' }}
    >
      <Navbar onOpenAuth={setAuthModalMode} />

      <main className="flex-1">
        <HeroSection onOpenAuth={setAuthModalMode} />
        <CourseCategoriesSection />
        <PortalBannerSection onOpenAuth={setAuthModalMode} />
        <StudyResourcesSection onOpenAuth={setAuthModalMode} />
        <FreeLecturesSection />
        <YoutubeCommunitySection onOpenAuth={setAuthModalMode} />
        <FaqSection />
      </main>

      <Footer onOpenAuth={setAuthModalMode} />

      <AuthPreviewModal mode={authModalMode} onClose={() => setAuthModalMode(null)} />
    </div>
  );
}
