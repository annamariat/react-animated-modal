import type { ModalDuration } from './types';

export const cx = (...classes: Array<string | false | undefined>): string =>
  classes.filter(Boolean).join(' ');

export const resolveDuration = (
  duration: ModalDuration
): { enter: number; exit: number } =>
  typeof duration === 'number' ? { enter: duration, exit: duration } : duration;

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export const getFocusable = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute('inert') && el.getAttribute('aria-hidden') !== 'true'
  );

/*
 * Стек открытых окон: Escape срабатывает только у верхнего.
 * Порядок берём из номера, выданного при первом рендере окна: родитель рендерится
 * раньше вложенного окна, а вот эффекты React запускает в обратном порядке,
 * поэтому порядок вызова эффектов для этого не подходит.
 */
let lastOrder = 0;
const stack = new Map<string, number>();

export const modalStack = {
  nextOrder: (): number => {
    lastOrder += 1;
    return lastOrder;
  },
  add: (id: string, order: number): void => {
    stack.set(id, order);
  },
  remove: (id: string): void => {
    stack.delete(id);
  },
  isTop: (id: string): boolean => {
    const order = stack.get(id);
    if (order === undefined) return false;
    for (const other of stack.values()) if (other > order) return false;
    return true;
  },
};

/* Блокировка прокрутки со счётчиком, чтобы вложенные окна не сбрасывали её раньше времени */
let lockCount = 0;
let savedOverflow = '';
let savedPaddingRight = '';

export const lockBodyScroll = (): (() => void) => {
  const { body } = document;
  if (lockCount === 0) {
    savedOverflow = body.style.overflow;
    savedPaddingRight = body.style.paddingRight;
    /* Компенсируем ширину полосы прокрутки, чтобы страница не «прыгала» */
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    body.style.overflow = 'hidden';
  }
  lockCount += 1;

  return (): void => {
    lockCount -= 1;
    if (lockCount === 0) {
      body.style.overflow = savedOverflow;
      body.style.paddingRight = savedPaddingRight;
    }
  };
};
