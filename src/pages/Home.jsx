import Hero from '@/components/salon/Hero';
import Services from '@/components/salon/Services';
import Gallery from '@/components/salon/Gallery';
import Booking from '@/components/salon/Booking';
import Contact from '@/components/salon/Contact';
import Footer from '@/components/salon/Footer';

export default function Home() {
  return (
    <div className="min-h-screen bg-rose-50 font-sans">
      <Hero />
      <Services />
      <Gallery />
      <Booking />
      <Contact />
      <Footer />
    </div>
  );
}
