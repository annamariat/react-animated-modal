import { act, renderHook } from '@testing-library/react';

import { useModal } from '../useModal';

describe('useModal', () => {
  it('по умолчанию окно закрыто', () => {
    const { result } = renderHook(() => useModal());
    expect(result.current.isOpen).toBe(false);
  });

  it('принимает начальное состояние', () => {
    const { result } = renderHook(() => useModal(true));
    expect(result.current.isOpen).toBe(true);
  });

  it('открывает, закрывает и переключает окно', () => {
    const { result } = renderHook(() => useModal());

    act(() => result.current.open());
    expect(result.current.isOpen).toBe(true);

    act(() => result.current.close());
    expect(result.current.isOpen).toBe(false);

    act(() => result.current.toggle());
    expect(result.current.isOpen).toBe(true);
  });

  it('возвращает стабильные функции между рендерами', () => {
    const { result, rerender } = renderHook(() => useModal());
    const { open, close, toggle } = result.current;

    rerender();
    expect(result.current.open).toBe(open);
    expect(result.current.close).toBe(close);
    expect(result.current.toggle).toBe(toggle);
  });
});
