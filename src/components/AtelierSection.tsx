import { useState } from 'react';
import { Check, GraduationCap, Mail } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { STORE_CONTACT_EMAIL, STORE_NAME } from '../data/catalog';

export function AtelierSection() {
  const { user, profile, verifyStudentStatus, signInWithGoogle } = useStore();
  const [studentEmail, setStudentEmail] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setVerifying(true);
    try {
      await verifyStudentStatus(studentEmail);
      setStudentEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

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

        {/* Craftsmanship + Student Verification */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs uppercase tracking-[0.16em] text-[#9E3A2B] dark:text-[#D46A57] font-medium">
              {STORE_NAME} Atelier · Handcrafted Leather & Canvas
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
                  Bespoke Strap & Monogram
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-1 leading-relaxed">
                  Complimentary strap drop customization and gold-foil initials on any atelier silhouette.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-300 pt-1">
              <Mail className="w-3.5 h-3.5 text-[#9E3A2B] dark:text-[#D46A57]" />
              <span>Atelier Inquiries:</span>
              <a
                href={`mailto:${STORE_CONTACT_EMAIL}`}
                className="font-medium text-[#171614] dark:text-[#F2EFE9] hover:underline"
              >
                {STORE_CONTACT_EMAIL}
              </a>
            </div>
          </div>

          {/* Interactive Student Program Card */}
          <div className="p-6 rounded-lg bg-white dark:bg-[#1C1B19] border border-stone-200 dark:border-stone-800 space-y-3">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-[#9E3A2B] dark:text-[#D46A57]" />
              <h3 className="text-base font-semibold text-[#171614] dark:text-[#F2EFE9]">
                Student Community Program — 15% Off
              </h3>
            </div>

            {profile?.studentVerified ? (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
                  <Check className="w-4 h-4" />
                  <span>Verified ({profile.studentEmail})</span>
                </div>
                <span className="font-mono-tabular text-xs font-semibold px-3 py-1.5 rounded-md bg-stone-100 dark:bg-stone-800 text-[#171614] dark:text-[#F2EFE9]">
                  Code: {profile.studentCode || 'AURA15'}
                </span>
              </div>
            ) : (
              <>
                <p className="text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                  Verify your university or college email to unlock 15% off across all {STORE_NAME} handbag collections.
                </p>
                <form onSubmit={(e) => void handleVerify(e)} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    required
                    value={studentEmail}
                    onChange={(e) => setStudentEmail(e.target.value)}
                    placeholder="you@university.edu.in"
                    className="flex-1 px-3 py-2 text-sm rounded-md border border-stone-200 dark:border-stone-700 bg-[#FAF9F6] dark:bg-[#121211] text-[#171614] dark:text-[#F2EFE9]"
                  />
                  {user ? (
                    <button
                      type="submit"
                      disabled={verifying}
                      className="px-4 py-2 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {verifying ? 'Verifying...' : 'Unlock 15% Off'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void signInWithGoogle()}
                      className="px-4 py-2 rounded-md bg-[#171614] dark:bg-[#F2EFE9] text-white dark:text-[#171614] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Sign In to Verify
                    </button>
                  )}
                </form>
                {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
