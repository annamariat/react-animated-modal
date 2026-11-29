import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import type { ModalProps } from './types';
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from 'react';

import {
  cx,
  getFocusable,
  lockBodyScroll,
  modalStack,
  prefersReducedMotion,
  resolveDuration,
} from './utils';

/** Хранит последнюю версию колбэка, не перезапуская эффекты и таймеры */
const useLatest = <T,>(value: T): { readonly current: T } => {
  const ref = useRef(value);
  useEffect(() => {
    ref.current = value;
  });
  return ref;
};

const DefaultCloseIcon = (): React.JSX.Element => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path
      d="M6 6l12 12M18 6L6 18"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

type TDialogProps = Omit<ModalProps, 'isOpen' | 'onAfterOpen' | 'onAfterClose'> & {
  closing: boolean;
  style: CSSProperties;
};

/**
 * Само окно. Монтируется при открытии и размонтируется после анимации закрытия,
 * поэтому фокус, блокировку прокрутки и стек окон удобно вешать на его жизненный цикл.
 */
const ModalDialog = ({
  closing,
  style,
  onClose,
  title,
  ariaLabel,
  children,
  animation = 'zoom',
  closeOnEsc = true,
  closeOnOverlayClick = true,
  showCloseButton = true,
  closeIcon,
  closeLabel = 'Закрыть',
  lockScroll = true,
  initialFocusRef,
  className,
  overlayClassName,
  headerClassName,
  titleClassName,
  contentClassName,
  closeButtonClassName,
  testId = 'modal',
}: TDialogProps): React.JSX.Element => {
  const id = useId();
  const [order] = useState(modalStack.nextOrder);
  const titleId = `${id}-title`;
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useLatest(onClose);
  const closeOnEscRef = useLatest(closeOnEsc);
  const closingRef = useLatest(closing);

  /* Стек окон и возврат фокуса туда, откуда окно открыли */
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    modalStack.add(id, order);
    (initialFocusRef?.current ?? dialogRef.current)?.focus({ preventScroll: true });

    return (): void => {
      modalStack.remove(id);
      if (previouslyFocused?.isConnected)
        previouslyFocused.focus({ preventScroll: true });
    };
    /* initialFocusRef нужен только в момент открытия, поэтому его нет в зависимостях */
  }, [id, order]);

  useEffect(() => (lockScroll ? lockBodyScroll() : undefined), [lockScroll]);

  /* Escape слушаем на document, чтобы он работал, даже если фокус ушёл из окна */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape' || !modalStack.isTop(id)) return;
      if (closeOnEscRef.current && !closingRef.current) {
        e.stopPropagation();
        onCloseRef.current();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return (): void => document.removeEventListener('keydown', handleKeyDown);
  }, [id, closeOnEscRef, closingRef, onCloseRef]);

  /* Ловушка фокуса: Tab и Shift+Tab ходят по кругу внутри окна */
  const handleTab = (e: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (e.key !== 'Tab' || !dialogRef.current) return;
    const focusable = getFocusable(dialogRef.current);
    if (focusable.length === 0) {
      e.preventDefault();
      dialogRef.current.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (e.shiftKey && (active === first || active === dialogRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const hasHeader = Boolean(title) || showCloseButton;

  return (
    <div
      className="ram-root"
      data-state={closing ? 'closing' : 'open'}
      data-animation={animation}
      style={style}
    >
      <div
        className={cx('ram-overlay', overlayClassName)}
        data-testid={`${testId}-overlay`}
        aria-hidden="true"
        onClick={closeOnOverlayClick ? onClose : undefined}
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : ariaLabel}
        tabIndex={-1}
        className={cx('ram-dialog', className)}
        data-testid={testId}
        onKeyDown={handleTab}
      >
        {hasHeader && (
          <div className={cx('ram-header', headerClassName)}>
            {title && (
              <h2 id={titleId} className={cx('ram-title', titleClassName)}>
                {title}
              </h2>
            )}
            {showCloseButton && (
              <button
                type="button"
                className={cx('ram-close', closeButtonClassName)}
                aria-label={closeLabel}
                data-testid={`${testId}-close`}
                onClick={onClose}
              >
                {closeIcon ?? <DefaultCloseIcon />}
              </button>
            )}
          </div>
        )}
        <div className={cx('ram-content', contentClassName)}>{children}</div>
      </div>
    </div>
  );
};

/**
 * Модальное окно с анимацией открытия и закрытия.
 *
 * Управляется пропсом `isOpen`. Когда он становится `false`, окно не исчезает сразу:
 * оно доигрывает анимацию закрытия и только потом удаляется из DOM и вызывает `onAfterClose`.
 */
export const Modal = ({
  isOpen,
  onAfterOpen,
  onAfterClose,
  duration = 300,
  container,
  ...dialogProps
}: ModalProps): React.JSX.Element | null => {
  const [rendered, setRendered] = useState(isOpen);
  const onAfterOpenRef = useLatest(onAfterOpen);
  const onAfterCloseRef = useLatest(onAfterClose);

  /* Открытие: монтируем окно прямо во время рендера, без лишнего кадра */
  if (isOpen && !rendered) setRendered(true);
  const closing = rendered && !isOpen;

  const reduced = prefersReducedMotion();
  const { enter, exit } = resolveDuration(duration);
  const enterMs = reduced ? 0 : enter;
  const exitMs = reduced ? 0 : exit;

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = window.setTimeout(() => onAfterOpenRef.current?.(), enterMs);
    return (): void => window.clearTimeout(timer);
  }, [isOpen, enterMs, onAfterOpenRef]);

  useEffect(() => {
    if (!closing) return undefined;
    const timer = window.setTimeout(() => {
      setRendered(false);
      onAfterCloseRef.current?.();
    }, exitMs);
    return (): void => window.clearTimeout(timer);
  }, [closing, exitMs, onAfterCloseRef]);

  if (!rendered || typeof document === 'undefined') return null;

  const style = {
    '--ram-enter-duration': `${enterMs}ms`,
    '--ram-exit-duration': `${exitMs}ms`,
  } as CSSProperties;

  return createPortal(
    <ModalDialog {...dialogProps} closing={closing} style={style} />,
    container ?? document.body
  );
};
