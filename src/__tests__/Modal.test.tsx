import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';

import { Modal } from '../Modal';
import { useModal } from '../useModal';

const DURATION = 300;

/* Пользовательские события ждут таймеры, поэтому связываем их с фейковыми таймерами Jest */
const setupUser = (): ReturnType<typeof userEvent.setup> =>
  userEvent.setup({ advanceTimers: (ms) => jest.advanceTimersByTime(ms) });

const finishAnimation = (ms = DURATION): void => {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
};

/** Окно с кнопкой-триггером: так ведёт себя реальное приложение */
const Demo = ({
  onAfterClose,
  ...props
}: Partial<React.ComponentProps<typeof Modal>>): React.JSX.Element => {
  const modal = useModal();
  return (
    <>
      <button type="button" onClick={modal.open}>
        Открыть
      </button>
      <Modal
        title="Заголовок"
        isOpen={modal.isOpen}
        onClose={modal.close}
        onAfterClose={onAfterClose}
        {...props}
      >
        <input aria-label="Имя" />
        <button type="button">Сохранить</button>
      </Modal>
    </>
  );
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Modal', () => {
  describe('открытие', () => {
    it('ничего не рендерит, пока окно закрыто', () => {
      render(<Modal isOpen={false} onClose={jest.fn()} title="Окно" />);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('рендерит доступный диалог в портале document.body', () => {
      const { container } = render(
        <Modal isOpen onClose={jest.fn()} title="Детали ингредиента">
          Текст
        </Modal>
      );

      const dialog = screen.getByRole('dialog', { name: 'Детали ингредиента' });
      expect(dialog).toHaveAttribute('aria-modal', 'true');
      expect(dialog).toHaveTextContent('Текст');
      expect(container).not.toContainElement(dialog);
      expect(document.body).toContainElement(dialog);
    });

    it('без заголовка использует ariaLabel', () => {
      render(<Modal isOpen onClose={jest.fn()} ariaLabel="Подтверждение" />);
      expect(screen.getByRole('dialog', { name: 'Подтверждение' })).toBeInTheDocument();
    });

    it('рендерит в переданный контейнер', () => {
      const root = document.createElement('div');
      document.body.append(root);
      render(<Modal isOpen onClose={jest.fn()} title="Окно" container={root} />);

      expect(root).toContainElement(screen.getByRole('dialog'));
      root.remove();
    });

    it('вызывает onAfterOpen после анимации открытия', () => {
      const onAfterOpen = jest.fn();
      render(<Modal isOpen onClose={jest.fn()} onAfterOpen={onAfterOpen} />);

      expect(onAfterOpen).not.toHaveBeenCalled();
      finishAnimation();
      expect(onAfterOpen).toHaveBeenCalledTimes(1);
    });
  });

  describe('закрытие', () => {
    it('по клику на крестик', async () => {
      const onClose = jest.fn();
      const user = setupUser();
      render(<Modal isOpen onClose={onClose} title="Окно" />);

      await user.click(screen.getByRole('button', { name: 'Закрыть' }));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('по Escape, если это не отключено', async () => {
      const onClose = jest.fn();
      const user = setupUser();
      const { rerender } = render(<Modal isOpen onClose={onClose} />);

      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);

      rerender(<Modal isOpen onClose={onClose} closeOnEsc={false} />);
      await user.keyboard('{Escape}');
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('по клику на оверлей, но не по клику внутри окна', async () => {
      const onClose = jest.fn();
      const user = setupUser();
      render(<Modal isOpen onClose={onClose} title="Окно" />);

      await user.click(screen.getByRole('dialog'));
      expect(onClose).not.toHaveBeenCalled();

      await user.click(screen.getByTestId('modal-overlay'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('не закрывается по оверлею при closeOnOverlayClick={false}', async () => {
      const onClose = jest.fn();
      const user = setupUser();
      render(<Modal isOpen onClose={onClose} closeOnOverlayClick={false} />);

      await user.click(screen.getByTestId('modal-overlay'));
      expect(onClose).not.toHaveBeenCalled();
    });

    it('доигрывает анимацию и только потом удаляется из DOM', () => {
      const onAfterClose = jest.fn();
      const { rerender } = render(
        <Modal isOpen onClose={jest.fn()} onAfterClose={onAfterClose} title="Окно" />
      );

      rerender(
        <Modal
          isOpen={false}
          onClose={jest.fn()}
          onAfterClose={onAfterClose}
          title="Окно"
        />
      );

      /* Во время анимации окно ещё на странице и помечено как закрывающееся */
      const dialog = screen.getByRole('dialog');
      expect(dialog.parentElement).toHaveAttribute('data-state', 'closing');
      expect(onAfterClose).not.toHaveBeenCalled();

      finishAnimation(DURATION - 1);
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      finishAnimation(1);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onAfterClose).toHaveBeenCalledTimes(1);
    });

    it('учитывает отдельную длительность закрытия', () => {
      const { rerender } = render(
        <Modal isOpen onClose={jest.fn()} duration={{ enter: 550, exit: 100 }} />
      );
      rerender(
        <Modal isOpen={false} onClose={jest.fn()} duration={{ enter: 550, exit: 100 }} />
      );

      finishAnimation(100);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('снова открывается, если isOpen вернулся в true во время закрытия', () => {
      const onAfterClose = jest.fn();
      const { rerender } = render(
        <Modal isOpen onClose={jest.fn()} onAfterClose={onAfterClose} />
      );
      rerender(<Modal isOpen={false} onClose={jest.fn()} onAfterClose={onAfterClose} />);
      finishAnimation(100);
      rerender(<Modal isOpen onClose={jest.fn()} onAfterClose={onAfterClose} />);
      finishAnimation();

      expect(screen.getByRole('dialog').parentElement).toHaveAttribute(
        'data-state',
        'open'
      );
      expect(onAfterClose).not.toHaveBeenCalled();
    });
  });

  describe('доступность', () => {
    it('переносит фокус в окно и возвращает его на кнопку после закрытия', async () => {
      const user = setupUser();
      render(<Demo />);
      const trigger = screen.getByRole('button', { name: 'Открыть' });

      await user.click(trigger);
      expect(screen.getByRole('dialog')).toHaveFocus();

      await user.keyboard('{Escape}');
      finishAnimation();
      expect(trigger).toHaveFocus();
    });

    it('фокусирует initialFocusRef при открытии', () => {
      const WithInitialFocus = (): React.JSX.Element => {
        const inputRef = useRef<HTMLInputElement>(null);
        return (
          <Modal isOpen onClose={jest.fn()} initialFocusRef={inputRef}>
            <input ref={inputRef} aria-label="Почта" />
          </Modal>
        );
      };
      render(<WithInitialFocus />);
      expect(screen.getByLabelText('Почта')).toHaveFocus();
    });

    it('держит фокус внутри окна при нажатии Tab', async () => {
      const user = setupUser();
      render(<Demo />);
      await user.click(screen.getByRole('button', { name: 'Открыть' }));

      const close = screen.getByRole('button', { name: 'Закрыть' });
      const input = screen.getByLabelText('Имя');
      const save = screen.getByRole('button', { name: 'Сохранить' });

      await user.tab();
      expect(close).toHaveFocus();
      await user.tab();
      expect(input).toHaveFocus();
      await user.tab();
      expect(save).toHaveFocus();
      await user.tab();
      expect(close).toHaveFocus();
      await user.tab({ shift: true });
      expect(save).toHaveFocus();
    });

    it('блокирует прокрутку страницы и возвращает её после закрытия', () => {
      document.body.style.overflow = 'auto';
      const { rerender } = render(<Modal isOpen onClose={jest.fn()} />);
      expect(document.body.style.overflow).toBe('hidden');

      rerender(<Modal isOpen={false} onClose={jest.fn()} />);
      finishAnimation();
      expect(document.body.style.overflow).toBe('auto');
    });

    it('не блокирует прокрутку при lockScroll={false}', () => {
      document.body.style.overflow = '';
      render(<Modal isOpen onClose={jest.fn()} lockScroll={false} />);
      expect(document.body.style.overflow).toBe('');
    });
  });

  describe('вложенные окна', () => {
    it('Escape закрывает только верхнее окно', async () => {
      const user = setupUser();
      const onCloseOuter = jest.fn();

      const Nested = (): React.JSX.Element => {
        const [inner, setInner] = useState(true);
        return (
          <Modal isOpen onClose={onCloseOuter} title="Внешнее">
            <Modal isOpen={inner} onClose={() => setInner(false)} title="Внутреннее" />
          </Modal>
        );
      };
      render(<Nested />);

      await user.keyboard('{Escape}');
      finishAnimation();

      expect(
        screen.queryByRole('dialog', { name: 'Внутреннее' })
      ).not.toBeInTheDocument();
      expect(screen.getByRole('dialog', { name: 'Внешнее' })).toBeInTheDocument();
      expect(onCloseOuter).not.toHaveBeenCalled();
    });
  });

  describe('настройка', () => {
    it('скрывает крестик и принимает свою иконку и классы', () => {
      const { rerender } = render(
        <Modal isOpen onClose={jest.fn()} showCloseButton={false} ariaLabel="Окно" />
      );
      expect(screen.queryByRole('button', { name: 'Закрыть' })).not.toBeInTheDocument();

      rerender(
        <Modal
          isOpen
          onClose={jest.fn()}
          title="Окно"
          closeIcon={<span>×</span>}
          closeLabel="Close"
          className="my-modal"
          titleClassName="my-title"
          testId="burger"
        />
      );
      expect(screen.getByRole('button', { name: 'Close' })).toHaveTextContent('×');
      expect(screen.getByTestId('burger')).toHaveClass('ram-dialog', 'my-modal');
      expect(screen.getByText('Окно')).toHaveClass('ram-title', 'my-title');
      expect(screen.getByTestId('burger-overlay')).toBeInTheDocument();
    });

    it('передаёт анимацию и длительность через data-атрибут и CSS-переменные', () => {
      render(<Modal isOpen onClose={jest.fn()} animation="warp" duration={550} />);
      const root = screen.getByRole('dialog').parentElement!;

      expect(root).toHaveAttribute('data-animation', 'warp');
      expect(root.style.getPropertyValue('--ram-enter-duration')).toBe('550ms');
    });

    it('отключает анимацию, если в системе включено «уменьшить движение»', () => {
      const original = window.matchMedia;
      window.matchMedia = jest.fn().mockReturnValue({ matches: true });
      const onAfterClose = jest.fn();

      const { rerender } = render(
        <Modal isOpen onClose={jest.fn()} onAfterClose={onAfterClose} />
      );
      rerender(<Modal isOpen={false} onClose={jest.fn()} onAfterClose={onAfterClose} />);
      finishAnimation(0);

      expect(onAfterClose).toHaveBeenCalledTimes(1);
      window.matchMedia = original;
    });
  });
});
