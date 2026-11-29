import type { ReactNode, RefObject } from 'react';

/** Готовые анимации появления и исчезновения окна */
export type ModalAnimation = 'fade' | 'zoom' | 'slide-up' | 'warp';

/** Длительность анимации в мс: одно число или отдельно для открытия и закрытия */
export type ModalDuration = number | { enter: number; exit: number };

export type ModalProps = {
  /** Открыто ли окно. При `false` окно сначала доигрывает анимацию закрытия */
  isOpen: boolean;
  /** Пользователь хочет закрыть окно: крестик, Escape или клик по оверлею */
  onClose: () => void;
  /** Анимация открытия закончилась */
  onAfterOpen?: () => void;
  /** Анимация закрытия закончилась, окно удалено из DOM */
  onAfterClose?: () => void;

  /** Заголовок окна, связывается с диалогом через aria-labelledby */
  title?: ReactNode;
  /** Подпись для скринридеров, если заголовка нет */
  ariaLabel?: string;
  children?: ReactNode;

  /** Анимация, по умолчанию `zoom` */
  animation?: ModalAnimation;
  /** Длительность анимации в мс, по умолчанию 300 */
  duration?: ModalDuration;

  /** Закрывать по Escape, по умолчанию `true` */
  closeOnEsc?: boolean;
  /** Закрывать по клику на оверлей, по умолчанию `true` */
  closeOnOverlayClick?: boolean;
  /** Показывать кнопку-крестик, по умолчанию `true` */
  showCloseButton?: boolean;
  /** Своя иконка для кнопки закрытия */
  closeIcon?: ReactNode;
  /** Подпись кнопки закрытия для скринридеров, по умолчанию «Закрыть» */
  closeLabel?: string;
  /** Запрещать прокрутку страницы под окном, по умолчанию `true` */
  lockScroll?: boolean;
  /** Элемент, который получит фокус при открытии. По умолчанию — само окно */
  initialFocusRef?: RefObject<HTMLElement | null>;

  /** Куда рендерить портал, по умолчанию `document.body` */
  container?: Element | null;
  /** Классы для своего оформления */
  className?: string;
  overlayClassName?: string;
  headerClassName?: string;
  titleClassName?: string;
  contentClassName?: string;
  closeButtonClassName?: string;
  /** Префикс data-testid: `modal`, `modal-overlay`, `modal-close` */
  testId?: string;
};
