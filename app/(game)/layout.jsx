import Image from 'next/image';

export const metadata = {
  title: 'Naroku Adventure - Petualangan 2D Dewi Kilisuci',
  description: 'Media pembelajaran interaktif cerita rakyat Mula Bukan Grojogan Rara Kuning berbasis 2D Top-Down RPG Grid',
};

export default function GameLayout({ children }) {
  return (
    <div className="w-screen h-screen overflow-hidden bg-stone-950 text-stone-100 select-none flex flex-col relative font-sans">
      {/* Logo Legenda Rara Kuning global menimpa pojok kiri atas di semua scene */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed top-0 left-0 z-50 flex items-start justify-start pl-2 pt-0.5 sm:pl-3 sm:pt-1"
      >
        <div className="relative rounded-b-xl bg-[#020e07]/95 px-1.5 pb-1 pt-0.5 shadow-[0_4px_16px_rgba(0,0,0,0.85)]">
          <Image
            src="/assets/logo-rara-kuning.png"
            alt="Logo Legenda Rara Kuning"
            width={640}
            height={472}
            priority
            className="w-16 sm:w-20 md:w-24 h-auto object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
          />
        </div>
      </div>
      {children}
    </div>
  );
}
