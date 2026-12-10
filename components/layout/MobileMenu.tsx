'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { List, X } from '@phosphor-icons/react/dist/ssr';

const MenuCloseContext = createContext<() => void>(() => {});
export const useMenuClose = () => useContext(MenuCloseContext);

interface MobileMenuProps {
  label: string;
  closeLabel: string;
  children: ReactNode;
}

/**
 * Full-screen mobile menu on a Radix Dialog (focus trap + ESC for free).
 * Items stagger in with a CSS animation — no motion/GSAP on the client.
 */
export function MobileMenu({ label, closeLabel, children }: MobileMenuProps) {
  const [open, setOpen] = useState(false);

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
              <ul className="menu-stagger space-y-1">
                {Array.isArray(children) ? children : [children]}
              </ul>
            </nav>
          </MenuCloseContext.Provider>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function MobileMenuItem({ children }: { children: ReactNode }) {
  const close = useMenuClose();
  return (
    <li onClick={close} className="reveal-word-rise border-b border-hairline">
      {children}
    </li>
  );
}
