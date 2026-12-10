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
 * The panel slides in, each row rises with a CSS animation staggered by
 * nth-child — no motion/GSAP on the client, and the rows stay block-level
 * list items so icons, text and the trailing arrow line up properly.
 */
export function MobileMenu({ label, closeLabel, children }: MobileMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full hairline text-paper transition-colors duration-150 hover:border-accent/50 hover:text-accent lg:hidden"
        >
          <List size={20} aria-hidden />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-ink/80 backdrop-blur-sm data-[state=closed]:animate-none data-[state=open]:animate-fade" />
        <Dialog.Content
          aria-label={label}
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="fixed inset-y-0 right-0 z-50 flex w-[86vw] max-w-sm flex-col border-l border-hairline bg-ink-2 px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[-24px_0_60px_rgba(0,0,0,0.55)] outline-none data-[state=closed]:animate-none data-[state=open]:animate-[menu-in_0.32s_cubic-bezier(0.16,1,0.3,1)_both]"
        >
          <MenuCloseContext.Provider value={() => setOpen(false)}>
            <div className="flex items-center justify-between">
              <span className="font-display text-lg font-semibold tracking-tight">Vebox</span>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label={closeLabel}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full hairline text-paper transition-colors duration-150 hover:border-accent/50 hover:text-accent"
                >
                  <X size={20} aria-hidden />
                </button>
              </Dialog.Close>
            </div>

            <nav
              className="no-scrollbar -mx-2 mt-6 flex-1 overflow-y-auto overscroll-contain"
              aria-label={label}
            >
              <ul className="menu-stagger">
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
    <li onClick={close} className="border-b border-hairline/70 last:border-b-0">
      {children}
    </li>
  );
}
