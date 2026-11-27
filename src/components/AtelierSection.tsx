import { Mail, Sparkles } from 'lucide-react';
import { STORE_CONTACT_EMAIL, STORE_NAME } from '../data/catalog';

export function AtelierSection() {
  return (
    <section
      id="atelier"
      className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 md:py-20 border-t border-stone-200 dark:border-stone-800"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
        {/* Documentary Atelier Photo */}
        <div className="lg:col-span-6 rounded-lg overflow-hidden bg-stone-100 dark:bg-stone-900 border border-stone-200/80 dark:border-stone-800/80 aspect-[4/3] lg:aspect-auto">
          <img
            src="/src/assets/images/atelier_leather_craft_1795556414280.jpg"
            alt="Full-grain vegetable-tanned hides, brushed brass clasps, and leathercraft tools inside the AURA COLLECTIVE STORE atelier"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        {/* Craftsmanship + Order & Payment Support */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-[0.16em] text-[#9E3A2B] dark:text-[#D46A57] font-medium">
              {STORE_NAME} Atelier · Handcrafted Leather &amp; Canvas
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#171614] dark:text-[#F2EFE9] leading-tight [text-wrap:balance]">
              Small-batch sculpted purses, finished by master leatherworkers.
            </h2>
            <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
              Every {STORE_NAME} handbag is cut from full-grain vegetable-tanned hides, heavy-loom
              canvas, and mulberry silk satin, paired with solid brushed brass hardware and optional
              custom strap lengths or blind-debossed monogramming.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200/80 dark:border-stone-800/80">
                <p className="text-sm font-semibold text-[#171614] dark:text-[#F2EFE9]">
                  Small-Batch Provenance
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
                  Crafted in numbered batches and delivered inside reusable unbleached cotton dust bags.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200/80 dark:border-stone-800/80">
                <p className="text-sm font-semibold text-[#171614] dark:text-[#F2EFE9]">
                  Bespoke Strap &amp; Monogram
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
                  Complimentary strap drop customization and gold-foil initials on any atelier silhouette.
                </p>
              </div>
            </div>
          </div>

          {/* Online Payment & Direct Concierge Support Card */}
          <div className="p-6 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-3">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-5 h-5 text-[#9E3A2B] dark:text-[#D46A57]" />
              <h3 className="text-base font-semibold text-[#171614] dark:text-[#F2EFE9]">
                Online Payment Priority — ₹20 Instant Discount
              </h3>
            </div>
            <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
              Pay online at checkout via our auto-generated UPI link (mobile) or QR code (PC) and attach your payment screenshot to get ₹20 off. For post-order edits or inquiries after studio announcement, write to us directly.
            </p>
            <div className="pt-1">
              <a
                href={`mailto:${STORE_CONTACT_EMAIL}?subject=${encodeURIComponent('Aura Collective Store Order Support')}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Contact {STORE_CONTACT_EMAIL}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
