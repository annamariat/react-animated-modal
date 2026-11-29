# react-animated-modal

Доступное модальное окно для React с анимациями открытия и закрытия.

**Демо:** https://annamariat.github.io/react-animated-modal/

- 🎬 **Анимированное закрытие.** Окно не пропадает мгновенно: при `isOpen={false}` оно доигрывает анимацию и только потом удаляется из DOM.
- ✨ **4 готовые анимации:** `zoom`, `fade`, `slide-up` и «космическая» `warp`.
- ♿ **Доступность:** `role="dialog"`, `aria-modal`, связь с заголовком, ловушка фокуса, возврат фокуса на кнопку, учёт настройки «уменьшить движение».
- 🪆 **Вложенные окна:** Escape закрывает только верхнее, прокрутка страницы блокируется, пока открыто хотя бы одно окно.
- 🎨 **Свой дизайн:** CSS-переменные и классы для каждой части окна.
- 📦 **Лёгкая:** ~2 КБ JS gzip, без зависимостей, TypeScript-типы в комплекте.

## Установка

```bash
npm install github:annamariat/react-animated-modal
```

React 18 или 19 должен быть установлен в проекте.

## Быстрый старт

```tsx
import { Modal, useModal } from '@annamariat/react-animated-modal';
import '@annamariat/react-animated-modal/style.css';

export const App = () => {
  const modal = useModal();

  return (
    <>
      <button onClick={modal.open}>Открыть</button>

      <Modal isOpen={modal.isOpen} onClose={modal.close} title="Детали ингредиента">
        <p>Краторная булка N-200i</p>
      </Modal>
    </>
  );
};
```

## Пропсы

| Проп                                                                                                             | Тип                                        | По умолчанию    | Описание                                                       |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | --------------- | -------------------------------------------------------------- |
| `isOpen`                                                                                                         | `boolean`                                  | —               | Открыто ли окно                                                |
| `onClose`                                                                                                        | `() => void`                               | —               | Пользователь закрывает окно: крестик, Escape, клик по оверлею  |
| `onAfterOpen`                                                                                                    | `() => void`                               | —               | Анимация открытия закончилась                                  |
| `onAfterClose`                                                                                                   | `() => void`                               | —               | Анимация закрытия закончилась, окно удалено из DOM             |
| `title`                                                                                                          | `ReactNode`                                | —               | Заголовок, связывается с окном через `aria-labelledby`         |
| `ariaLabel`                                                                                                      | `string`                                   | —               | Подпись для скринридеров, если заголовка нет                   |
| `animation`                                                                                                      | `'zoom' \| 'fade' \| 'slide-up' \| 'warp'` | `'zoom'`        | Анимация                                                       |
| `duration`                                                                                                       | `number \| { enter, exit }`                | `300`           | Длительность анимации в мс                                     |
| `closeOnEsc`                                                                                                     | `boolean`                                  | `true`          | Закрывать по Escape                                            |
| `closeOnOverlayClick`                                                                                            | `boolean`                                  | `true`          | Закрывать по клику на оверлей                                  |
| `showCloseButton`                                                                                                | `boolean`                                  | `true`          | Показывать крестик                                             |
| `closeIcon`                                                                                                      | `ReactNode`                                | `×`             | Своя иконка крестика                                           |
| `closeLabel`                                                                                                     | `string`                                   | `'Закрыть'`     | Подпись крестика для скринридеров                              |
| `lockScroll`                                                                                                     | `boolean`                                  | `true`          | Блокировать прокрутку страницы                                 |
| `initialFocusRef`                                                                                                | `RefObject<HTMLElement>`                   | —               | Что получит фокус при открытии. По умолчанию — само окно       |
| `container`                                                                                                      | `Element`                                  | `document.body` | Куда рендерить портал                                          |
| `className`, `overlayClassName`, `headerClassName`, `titleClassName`, `contentClassName`, `closeButtonClassName` | `string`                                   | —               | Классы для своего оформления                                   |
| `testId`                                                                                                         | `string`                                   | `'modal'`       | Префикс `data-testid`: `modal`, `modal-overlay`, `modal-close` |

### `useModal(initialOpen?)`

Возвращает `{ isOpen, open, close, toggle }`. Функции стабильны между рендерами.

## Оформление

Внешний вид меняется CSS-переменными:

```css
:root {
  --ram-bg: #1c1c21;
  --ram-color: #f2f2f3;
  --ram-radius: 40px;
  --ram-padding: 40px;
  --ram-shadow: 0 0 60px rgb(76 76 255 / 35%);
  --ram-overlay-bg: rgb(0 0 0 / 80%);
  --ram-z-index: 1000;
}
```

Или своими классами: `className`, `overlayClassName` и другие.

## Пример: закрытие с переходом по роутеру

Если окно открыто по адресу (например, `/ingredients/:id`), переходить назад нужно после анимации, а не сразу:

```tsx
const [isOpen, setIsOpen] = useState(true);
const navigate = useNavigate();

<Modal
  isOpen={isOpen}
  onClose={() => setIsOpen(false)}
  onAfterClose={() => navigate(-1)}
  title="Детали ингредиента"
  animation="warp"
  duration={{ enter: 550, exit: 300 }}
>
  …
</Modal>;
```

Так библиотека используется в [Stellar Burgers](https://github.com/annamariat/stellar-burgers).

## Как это устроено

- **Анимация закрытия.** Компонент хранит своё состояние `rendered`. Когда `isOpen` становится `false`, окно остаётся в DOM с `data-state="closing"`. CSS проигрывает анимацию выхода, а через `duration.exit` мс окно удаляется.
- **Анимации на CSS.** Состояние и тип анимации передаются через `data-state` и `data-animation`, длительность — через CSS-переменные. JavaScript не трогает стили на каждом кадре.
- **Стек окон.** Каждое окно при первом рендере получает номер. Escape обрабатывает только окно с наибольшим номером. Порядок эффектов для этого не годится: React запускает эффекты вложенного окна раньше, чем у родителя.
- **Блокировка прокрутки** со счётчиком и компенсацией ширины полосы прокрутки, чтобы страница не «прыгала».

## Разработка

| Команда                 | Описание                                                        |
| ----------------------- | --------------------------------------------------------------- |
| `npm run dev`           | Демо-страница на http://localhost:4100/react-animated-modal/    |
| `npm test`              | Тесты Jest + Testing Library                                    |
| `npm run test:coverage` | Тесты с отчётом о покрытии                                      |
| `npm run build`         | Сборка библиотеки в `dist` (Vite library mode + типы через tsc) |
| `npm run deploy:demo`   | Публикация демо на GitHub Pages                                 |

## Лицензия

MIT © Анна Вахрушева
