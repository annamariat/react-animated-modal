import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { Modal, useModal } from '../src/index';

import type { ModalAnimation } from '../src/index';

/* Стили библиотеки подключаются явно, как у пользователей пакета */
import '../src/modal.css';
import './demo.css';

const ANIMATIONS: Array<{ value: ModalAnimation; label: string; text: string }> = [
  { value: 'zoom', label: 'Zoom', text: 'Лёгкое увеличение — анимация по умолчанию.' },
  { value: 'fade', label: 'Fade', text: 'Плавное появление без движения.' },
  { value: 'slide-up', label: 'Slide up', text: 'Окно выезжает снизу, как на телефоне.' },
  { value: 'warp', label: 'Warp', text: '«Космический» прыжок из Stellar Burgers.' },
];

const AnimationsDemo = (): React.JSX.Element => {
  const [animation, setAnimation] = useState<ModalAnimation | null>(null);
  const [shown, setShown] = useState<ModalAnimation>('zoom');
  const current = ANIMATIONS.find((a) => a.value === shown)!;

  return (
    <section className="card">
      <h2>Анимации</h2>
      <p>Четыре готовых варианта. Закрытие тоже анимируется.</p>
      <div className="buttons">
        {ANIMATIONS.map((a) => (
          <button
            key={a.value}
            type="button"
            className="btn"
            onClick={() => {
              setShown(a.value);
              setAnimation(a.value);
            }}
          >
            {a.label}
          </button>
        ))}
      </div>
      <Modal
        isOpen={animation !== null}
        onClose={() => setAnimation(null)}
        animation={shown}
        duration={shown === 'warp' ? { enter: 550, exit: 300 } : 300}
        title={current.label}
        className={shown === 'warp' ? 'cosmic' : undefined}
        overlayClassName={shown === 'warp' ? 'cosmic-overlay' : undefined}
      >
        <p>{current.text}</p>
        <pre className="code">{`<Modal animation="${shown}" … />`}</pre>
      </Modal>
    </section>
  );
};

const FormDemo = (): React.JSX.Element => {
  const modal = useModal();
  const inputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [saved, setSaved] = useState('');

  return (
    <section className="card">
      <h2>Форма и фокус</h2>
      <p>
        Фокус сразу попадает в поле, Tab не уходит за пределы окна, а после закрытия фокус
        возвращается на кнопку.
      </p>
      <button type="button" className="btn" onClick={modal.open}>
        Изменить имя
      </button>
      {saved && <p className="result">Сохранено: {saved}</p>}
      <Modal
        isOpen={modal.isOpen}
        onClose={modal.close}
        title="Как вас зовут?"
        initialFocusRef={inputRef}
        animation="slide-up"
      >
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            setSaved(name);
            modal.close();
          }}
        >
          <input
            ref={inputRef}
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Имя"
            aria-label="Имя"
          />
          <div className="buttons">
            <button type="button" className="btn btn-ghost" onClick={modal.close}>
              Отмена
            </button>
            <button type="submit" className="btn">
              Сохранить
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};

const NestedDemo = (): React.JSX.Element => {
  const outer = useModal();
  const inner = useModal();

  return (
    <section className="card">
      <h2>Вложенные окна</h2>
      <p>
        Escape закрывает только верхнее окно, прокрутка разблокируется после последнего.
      </p>
      <button type="button" className="btn" onClick={outer.open}>
        Удалить заказ
      </button>
      <Modal isOpen={outer.isOpen} onClose={outer.close} title="Заказ №034535">
        <p>Краторный био-бургер, 2 соуса.</p>
        <button type="button" className="btn btn-danger" onClick={inner.open}>
          Удалить
        </button>
        <Modal
          isOpen={inner.isOpen}
          onClose={inner.close}
          ariaLabel="Подтверждение удаления"
          showCloseButton={false}
          closeOnOverlayClick={false}
          animation="fade"
        >
          <p>Точно удалить заказ?</p>
          <div className="buttons">
            <button type="button" className="btn btn-ghost" onClick={inner.close}>
              Нет
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                inner.close();
                outer.close();
              }}
            >
              Да, удалить
            </button>
          </div>
        </Modal>
      </Modal>
    </section>
  );
};

const App = (): React.JSX.Element => (
  <main className="page">
    <header className="hero">
      <h1>react-animated-modal</h1>
      <p>
        Доступное модальное окно для React с анимациями открытия и закрытия. TypeScript,
        ~2 КБ gzip, без зависимостей.
      </p>
      <pre className="code">npm install github:annamariat/react-animated-modal</pre>
      <nav className="links">
        <a href="https://github.com/annamariat/react-animated-modal">GitHub</a>
        <a href="https://annamariat.github.io/stellar-burgers/">
          Используется в Stellar Burgers
        </a>
      </nav>
    </header>
    <AnimationsDemo />
    <FormDemo />
    <NestedDemo />
    <footer className="footer">MIT · Анна Вахрушева</footer>
  </main>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
