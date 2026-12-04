'use client';

import * as Dialog from '@radix-ui/react-dialog';
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { List, X } from '@phosphor-icons/react/dist/ssr';

const MenuCloseContext = createContext<() => void>(() => {});
export const useMenuClose = () => useContext(MenuCloseContext);

interface MobileMenuProps {
  label: string;
  closeLabel: string;
  children: ReactNode;
}

/**
 * Full-screen mobile menu built on a Radix Dialog with staggered item
 * entrance (motion). Keeps focus trapping and ESC handling for free.
 */
export function MobileMenu({ label, closeLabel, children }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full hairline text-paper lg:hidden"
        >
          <List size={20} aria-hidden />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-sm data-[state=open]:animate-fade" />
        <Dialog.Content
          aria-label={label}
          className="fixed inset-y-0 right-0 z-50 flex w-[86vw] max-w-sm flex-col border-l border-hairline bg-ink-2 p-6 shadow-card"
        >
          <MenuCloseContext.Provider value={() => setOpen(false)}>
            <div className="flex items-center justify-between">
              <span className="font-display text-lg font-semibold tracking-tight">Vebox</span>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label={closeLabel}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full hairline text-paper"
                >
                  <X size={20} aria-hidden />
                </button>
              </Dialog.Close>
            </div>
            <nav className="no-scrollbar mt-8 flex-1 overflow-y-auto" aria-label={label}>
              <motion.ul
                className="space-y-1"
                initial={mounted && !reduce ? 'hidden' : false}
                animate="show"
                variants={{
                  show: { transition: { staggerChildren: 0.055, delayChildren: 0.05 } },
                }}
              >
                {Array.isArray(children) ? children : [children]}
              </motion.ul>
            </nav>
          </MenuCloseContext.Provider>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function MobileMenuItem({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const close = useMenuClose();
  return (
    <motion.li
      onClick={close}
      variants={
        reduce
          ? undefined
          : {
              hidden: { opacity: 0, x: 26 },
              show: { opacity: 1, x: 0, transition: { duration: 0.32, ease: [0.16, 1, 0.3, 1] } },
            }
      }
      className="border-b border-hairline"
    >
      {children}
    </motion.li>
  );
}
