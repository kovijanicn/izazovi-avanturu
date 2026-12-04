"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";

/**
 * Pozadina: fotografija aktivnog putovanja, blur 40px, scale 1.2, brightness 0.45,
 * crossfade 600ms, preko nje vinjeta.
 */
export function BlurredBackdrop({ src, id, fixed = false }: { src: string; id: string; fixed?: boolean }) {
  return (
    <div aria-hidden className={`${fixed ? "fixed" : "absolute"} inset-0 -z-10 overflow-hidden bg-base`}>
      <AnimatePresence initial={false}>
        <motion.div
          key={id}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
        >
          <Image
            src={src}
            alt=""
            fill
            sizes="256px"
            className="scale-[1.2] object-cover [filter:blur(40px)_brightness(0.45)]"
          />
        </motion.div>
      </AnimatePresence>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgb(0_0_0/0.55)_100%)]" />
      <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-black/35 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/45 to-transparent" />
    </div>
  );
}
