import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { useStore } from '../context/StoreContext';

export function HeroSection() {
  const { setSelectedCollection, setSelectedCategory } = useStore();

  const exploreCollections = () => {
    setSelectedCollection('All');
    setSelectedCategory('All');
    document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
  };

  const exploreCraft = () => {
    document.getElementById('atelier')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="top"
      className="adaptive-frame pt-4 pb-8 sm:pt-6 sm:pb-12 md:pt-10 md:pb-16"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-stretch">
        {/* Editorial Copy Column */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 flex flex-col justify-between py-1 sm:py-2 lg:py-6"
        >
          <div className="space-y-4 sm:space-y-6">
            <p className="text-[11px] sm:text-xs tracking-[0.14em] sm:tracking-[0.16em] uppercase text-[#9E3A2B] dark:text-[#D46A57] font-medium">
              Aura Collective Store · Small-Batch Leather Goods
            </p>

            <h1 className="font-display text-[2rem] min-[400px]:text-4xl sm:text-5xl xl:text-[3.75rem] font-semibold leading-[1.08] tracking-tight text-[#171614] dark:text-[#F2EFE9] [text-wrap:balance]">
              Sculpted everyday purses crafted for quiet elegance.
            </h1>

            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed max-w-lg">
              Handcrafted structured totes, curved crossbody bags, and pleated evening clutches in
              full-grain leather and woven canvas, finished with custom strap &amp; monogram detailing.
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1 sm:pt-2">
              <button
                type="button"
                onClick={exploreCollections}
                className="w-full min-[380px]:w-auto justify-center px-5 sm:px-6 py-3 rounded-md bg-[#9E3A2B] hover:bg-[#873022] dark:bg-[#D46A57] dark:hover:bg-[#c25b49] text-white dark:text-[#121211] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Shop Handbags</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={exploreCraft}
                className="w-full min-[380px]:w-auto justify-center px-5 py-3 rounded-md border border-stone-300 dark:border-stone-700 text-sm font-medium text-[#171614] dark:text-[#F2EFE9] hover:border-stone-500 dark:hover:border-stone-500 transition-colors inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer"
              >
                Atelier Craft
              </button>
            </div>
          </div>

          <div className="pt-6 mt-6 sm:pt-8 sm:mt-8 border-t border-stone-200 dark:border-stone-800 grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="min-w-0">
              <p className="font-mono-tabular text-sm sm:text-lg font-medium text-[#171614] dark:text-[#F2EFE9] truncate">
                Monogram
              </p>
              <p className="text-[11px] sm:text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Custom Strap &amp; Foil
              </p>
            </div>
            <div className="min-w-0">
              <p className="font-mono-tabular text-sm sm:text-lg font-medium text-[#171614] dark:text-[#F2EFE9] truncate">
                100%
              </p>
              <p className="text-[11px] sm:text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Full-Grain &amp; Canvas
              </p>
            </div>
            <div className="min-w-0">
              <p className="font-mono-tabular text-sm sm:text-lg font-medium text-[#171614] dark:text-[#F2EFE9] truncate">
                ₹20 Off
              </p>
              <p className="text-[11px] sm:text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Online Payment
              </p>
            </div>
          </div>
        </motion.div>

        {/* Dominant Campaign Visual */}
        <motion.div
          initial={{ opacity: 0, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-7 relative overflow-hidden rounded-lg bg-stone-200 dark:bg-stone-800 aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[500px]"
        >
          <img
            src="/src/assets/images/hero_aura_handbags_1795556410537.jpg"
            alt="Sculptural cognac leather tote handbag and ivory crossbody purse on sunlit travertine plinth"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-7 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3 sm:gap-4">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs uppercase tracking-[0.14em] text-stone-200">
                Atelier Edit · Signature Carryall
              </p>
              <p className="font-display text-lg sm:text-2xl font-medium mt-0.5 leading-snug">
                Aura Cognac Sculpted Slouch Tote
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCollection('Canvas Edit');
                document.getElementById('collections')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-3.5 sm:px-4 py-2 rounded-md bg-white/95 text-[#171614] text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View Edit
            </button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
