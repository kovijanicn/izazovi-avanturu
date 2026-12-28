"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";

/**
 * Scena iza vrteške: fotografija aktivnog putovanja, blur 40px, scale 1.2, crossfade 600ms.
 * Tamna tema: brightness 0.45 + vinjeta ka crnoj. Svetla tema: beli veo (--bg 70%).
 */
export function BlurredBackdrop({ src, id, fixed = false }: { src: string; id: string; fixed?: boolean }) {
  return (
    <div aria-hidden className={`${fixed ? "fixed" : "absolute"} inset-0 -z-10 overflow-hidden bg-bg`}>
      <AnimatePresence initial={false}>
        <motion.div
          key={id}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
        >
          <Image src={src} alt="" fill sizes="256px" className="backdrop-photo object-cover" />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-[var(--backdrop-veil)]" />
      <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_40%,transparent_40%,var(--backdrop-vignette)_100%)]" />
    </div>
  );
}
