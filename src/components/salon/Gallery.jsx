import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';

const PHOTOS = [
  {
    url: '/gallery/Beautified1.jpeg',
    label: 'Makeup Application in Studio',
  },
  {
    url: '/gallery/Beautified2.jpeg',
    label: 'Bold Pink Eye Makeup Look',
  },
  {
    url: '/gallery/Beautified3.jpeg',
    label: 'Soft Glam Makeup Portrait',
  },
  {
    url: '/gallery/Beautified5.jpeg',
    label: 'French Tip Nail Set with Roses (Car Shot)',
  },
  {
    url: '/gallery/Beautified6.jpeg',
    label: 'French Tip Nail Set with Roses (Close-Up)',
  },
  {
    url: '/gallery/Beautified7.jpeg',
    label: 'Sleek Side-Part Hair Styling',
  },
  {
    url: '/gallery/Beautified8.jpeg',
    label: 'Sleek Side-Part Hair Styling (Front Angle)',
  },
];

export default function Gallery() {
  const [hiddenUrls, setHiddenUrls] = useState([]);
  const visiblePhotos = useMemo(
    () => PHOTOS.filter((photo) => !hiddenUrls.includes(photo.url)),
    [hiddenUrls]
  );

  return (
    <section id="gallery" className="bg-rose-50 px-6 py-24 sm:px-12">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-14 text-center"
        >
          <span className="text-sm font-semibold uppercase tracking-[0.2em] text-rose-400">Our Work</span>
          <h2 className="mt-3 mb-4 text-4xl font-bold text-rose-900 sm:text-5xl">Gallery</h2>
          <p className="mx-auto max-w-md text-base text-rose-600/70">A glimpse into the beauty we create every day.</p>
        </motion.div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {visiblePhotos.map((photo, i) => (
            <motion.div
              key={photo.url}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07 }}
              className="group relative aspect-square overflow-hidden rounded-2xl shadow-md"
            >
              <img
                src={photo.url}
                alt={photo.label}
                loading="lazy"
                onError={() => setHiddenUrls((prev) => [...new Set([...prev, photo.url])])}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-rose-900/60 via-transparent to-transparent p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <span className="text-sm font-semibold text-white">{photo.label}</span>
              </div>
            </motion.div>
          ))}
        </div>
        {visiblePhotos.length === 0 && (
          <p className="mt-8 text-center text-sm text-rose-600/80">
            Add your photos to `public/gallery` to display them here.
          </p>
        )}
      </div>
    </section>
  );
}
