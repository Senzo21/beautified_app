import { motion } from 'framer-motion';

const SERVICES = [
  {
    icon: '💄',
    category: 'Make-Up',
    color: 'from-pink-50 to-rose-100',
    border: 'border-pink-200',
    accent: 'text-pink-500',
    items: [
      { name: 'Bridal Look', price: 'R500', desc: 'Long-lasting bridal look with premium products' },
      { name: 'Bridesmaids', price: 'R450', desc: 'Beautiful coordinated looks for the whole squad' },
      { name: 'Natural Look', price: 'R350', desc: 'Fresh, effortless look for daily wear' },
      { name: 'Full Face Beat', price: 'R500', desc: 'Complete full-face glam for any occasion' },
      { name: 'Seven Colour Face Beat', price: 'R450', desc: 'Vibrant, bold & creative colour looks' },
    ],
  },
  {
    icon: '💅',
    category: 'Nails',
    color: 'from-rose-50 to-pink-100',
    border: 'border-rose-200',
    accent: 'text-rose-500',
    items: [
      { name: 'Nails', price: 'From R150', desc: 'Price depends on design and length' },
      { name: 'Gel Ponytails', price: 'R250', desc: 'Sleek and long-lasting gel ponytail style' },
    ],
  },
  {
    icon: '💇',
    category: 'Hair',
    color: 'from-pink-50 to-fuchsia-100',
    border: 'border-pink-200',
    accent: 'text-fuchsia-500',
    items: [
      { name: 'Hair Installation', price: 'R250', desc: 'Professional hair installation service' },
      { name: 'Styling', price: 'R350', desc: 'Beautiful styling for any occasion' },
    ],
  },
  {
    icon: '🧖',
    category: 'Massages',
    color: 'from-fuchsia-50 to-rose-100',
    border: 'border-fuchsia-200',
    accent: 'text-fuchsia-500',
    comingSoon: true,
    items: [
      { name: 'Swedish Relaxation (60 min)', price: 'R450', desc: 'Full-body relaxation massage' },
      { name: 'Deep Tissue (60 min)', price: 'R500', desc: 'Targets tension and muscle knots' },
      { name: 'Back, Neck & Shoulders (30 min)', price: 'R250', desc: 'Quick relief for stress areas' },
      { name: 'Hot Stone Massage (75 min)', price: 'R600', desc: 'Warm stones melt away deep tension' },
    ],
  },
];

export default function Services() {
  return (
    <section id="services" className="bg-white px-6 py-24 sm:px-12">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-400">What We Offer</span>
          <h2 className="mt-3 mb-4 text-4xl font-bold text-rose-900 sm:text-5xl">Our Services</h2>
          <p className="mx-auto max-w-lg text-base text-rose-600/70">
            From a quick pamper to a full transformation - we've got you covered.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {SERVICES.map((service, i) => (
            <motion.div
              key={service.category}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className={`rounded-3xl border ${service.border} bg-gradient-to-br ${service.color} p-7 shadow-sm`}
            >
              <div className="mb-6 flex items-center gap-3">
                <span className="text-4xl">{service.icon}</span>
                <h3 className={`text-2xl font-bold ${service.accent}`}>{service.category}</h3>
                {service.comingSoon && (
                  <span className="ml-auto rounded-full border border-fuchsia-200 bg-fuchsia-100 px-3 py-1 text-xs font-semibold text-fuchsia-500">
                    Coming Soon
                  </span>
                )}
              </div>
              <div className={`space-y-4 ${service.comingSoon ? 'pointer-events-none opacity-50' : ''}`}>
                {service.items.map((item) => (
                  <div key={item.name} className="rounded-2xl bg-white/60 p-4 backdrop-blur-sm">
                    <div className="mb-1 flex items-start justify-between">
                      <span className="text-sm font-semibold text-rose-900">{item.name}</span>
                      <span className={`ml-2 shrink-0 text-sm font-bold ${service.accent}`}>{item.price}</span>
                    </div>
                    <p className="text-xs text-rose-600/60">{item.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-10 text-center text-sm text-rose-400/70"
        >
          * Prices may vary based on complexity. Contact us for a personalized quote.
        </motion.p>
      </div>
    </section>
  );
}
