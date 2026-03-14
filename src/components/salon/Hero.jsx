import { motion } from 'framer-motion';

export default function Hero() {
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <section className="relative flex min-h-screen flex-col overflow-hidden">
      <nav className="relative z-20 flex items-center justify-between px-6 py-6 sm:px-12">
        <div className="flex items-center gap-2">
          <span className="text-2xl">✦</span>
          <span className="text-lg font-bold tracking-wide text-rose-900">Beautified by Khumontle</span>
        </div>
        <div className="hidden items-center gap-8 text-sm font-medium text-rose-700 md:flex">
          <button onClick={() => scrollTo('services')} className="transition-colors hover:text-rose-400">
            Services
          </button>
          <button onClick={() => scrollTo('gallery')} className="transition-colors hover:text-rose-400">
            Gallery
          </button>
          <button onClick={() => scrollTo('contact')} className="transition-colors hover:text-rose-400">
            Contact
          </button>
          <button
            onClick={() => scrollTo('booking')}
            className="rounded-full bg-rose-400 px-5 py-2 text-sm text-white shadow-md transition-all hover:bg-rose-500"
          >
            Book Now
          </button>
        </div>
        <button
          onClick={() => scrollTo('booking')}
          className="rounded-full bg-rose-400 px-4 py-2 text-sm text-white transition-all hover:bg-rose-500 md:hidden"
        >
          Book
        </button>
      </nav>

      <div className="absolute inset-0 z-0">
        <div className="absolute -right-20 -top-20 h-[500px] w-[500px] rounded-full bg-pink-200/60 blur-3xl" />
        <div className="absolute -left-20 bottom-0 h-[400px] w-[400px] rounded-full bg-rose-200/50 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-[300px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-100/40 blur-2xl" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-3xl"
        >
          <span className="mb-4 inline-block text-sm font-semibold uppercase tracking-[0.25em] text-rose-400">
            Beauty & Spa Salon
          </span>
          <h1 className="mb-6 text-5xl font-bold leading-tight text-rose-900 sm:text-7xl">
            Feel Beautiful,{' '}
            <span className="bg-gradient-to-r from-rose-400 to-pink-500 bg-clip-text text-transparent">Inside & Out</span>
          </h1>
          <p className="mx-auto mb-10 max-w-xl text-lg leading-relaxed text-rose-700/70 sm:text-xl">
            Premium make-up artistry, nail care, and relaxing massages - all in one luxurious space crafted just for
            you.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <button
              onClick={() => scrollTo('booking')}
              className="rounded-full bg-gradient-to-r from-rose-400 to-pink-500 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-rose-300/40 transition-all hover:scale-105 hover:from-rose-500 hover:to-pink-600"
            >
              Book Your Appointment
            </button>
            <button
              onClick={() => scrollTo('services')}
              className="rounded-full border border-rose-300 px-8 py-4 text-base font-semibold text-rose-700 transition-all hover:bg-rose-100"
            >
              Explore Services
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="mt-16 flex flex-wrap justify-center gap-4"
        >
          {['💄 Make-Up', '💅 Nails', '🧖 Massages'].map((item) => (
            <span
              key={item}
              className="rounded-full border border-rose-200 bg-white/70 px-5 py-2 text-sm font-medium text-rose-700 shadow-sm backdrop-blur-sm"
            >
              {item}
            </span>
          ))}
        </motion.div>
      </div>

      <div className="relative z-10 flex justify-center pb-8">
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-2xl text-rose-300"
        >
          ↓
        </motion.div>
      </div>
    </section>
  );
}
