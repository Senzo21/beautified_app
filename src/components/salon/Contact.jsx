import { motion } from 'framer-motion';
import { Clock, Facebook, Instagram, Mail, MapPin, Music2, Phone } from 'lucide-react';

const INFO = [
  { icon: Phone, label: 'Phone', value: '067 663 3344', href: 'tel:+27676633344' },
  {
    icon: Mail,
    label: 'Email',
    value: 'lethabomokgofa31@gmail.com',
    href: 'mailto:lethabomokgofa31@gmail.com',
  },
  { icon: MapPin, label: 'Location', value: 'Rustenburg, South Africa', href: '#' },
  { icon: Clock, label: 'Hours', value: 'Mon-Sat: 8am - 7pm', href: null },
];

export default function Contact() {
  return (
    <section id="contact" className="bg-rose-50 px-6 py-24 sm:px-12">
      <div className="mx-auto max-w-5xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-14 text-center"
        >
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-400">Get In Touch</span>
          <h2 className="mt-3 mb-4 text-4xl font-bold text-rose-900 sm:text-5xl">Contact Us</h2>
          <p className="mx-auto max-w-md text-rose-600/70">
            Have a question or not sure which service to choose? We&apos;d love to hear from you.
          </p>
        </motion.div>

        <div className="mb-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {INFO.map(({ icon: Icon, label, value, href }, i) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm"
            >
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-100">
                <Icon className="h-5 w-5 text-rose-400" />
              </div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-rose-400">{label}</p>
              {href ? (
                <a href={href} className="break-all text-sm font-medium text-rose-900 transition-colors hover:text-rose-500">
                  {value}
                </a>
              ) : (
                <p className="text-sm font-medium text-rose-900">{value}</p>
              )}
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <p className="mb-4 font-semibold text-rose-700">Follow us on social media</p>
          <div className="flex flex-wrap justify-center gap-4">
            <a
              href="https://instagram.com/mokgofal"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full border border-rose-200 bg-white px-5 py-2.5 text-sm font-medium text-rose-600 shadow-sm transition-all hover:bg-rose-50"
            >
              <Instagram className="h-4 w-4" /> @mokgofal
            </a>
            <a
              href="https://facebook.com/khumontle2"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full border border-rose-200 bg-white px-5 py-2.5 text-sm font-medium text-rose-600 shadow-sm transition-all hover:bg-rose-50"
            >
              <Facebook className="h-4 w-4" /> @khumontle2
            </a>
            <a
              href="https://tiktok.com/@khumontle2"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-2 rounded-full border border-rose-200 bg-white px-5 py-2.5 text-sm font-medium text-rose-600 shadow-sm transition-all hover:bg-rose-50"
            >
              <Music2 className="h-4 w-4" /> @khumontle2
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
