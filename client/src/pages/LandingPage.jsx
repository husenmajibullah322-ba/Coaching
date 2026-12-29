import { useNavigate } from 'react-router-dom';
import Navbar from '../components/landing/Navbar';
import HeroSection from '../components/landing/HeroSection';
import CourseCategoriesSection from '../components/landing/CourseCategoriesSection';
import PortalBannerSection from '../components/landing/PortalBannerSection';
import StudyResourcesSection from '../components/landing/StudyResourcesSection';
import FreeLecturesSection from '../components/landing/FreeLecturesSection';
import YoutubeCommunitySection from '../components/landing/YoutubeCommunitySection';
import FaqSection from '../components/landing/FaqSection';
import Footer from '../components/landing/Footer';

export default function LandingPage() {
  const navigate = useNavigate();

  const handleOpenAuth = (mode) => {
    navigate(mode === 'signup' ? '/signup' : '/login');
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--fg)' }}
    >
      <Navbar onOpenAuth={handleOpenAuth} />

      <main className="flex-1">
        <HeroSection onOpenAuth={handleOpenAuth} />
        <CourseCategoriesSection />
        <PortalBannerSection onOpenAuth={handleOpenAuth} />
        <StudyResourcesSection onOpenAuth={handleOpenAuth} />
        <FreeLecturesSection />
        <YoutubeCommunitySection onOpenAuth={handleOpenAuth} />
        <FaqSection />
      </main>

      <Footer onOpenAuth={handleOpenAuth} />
    </div>
  );
}
