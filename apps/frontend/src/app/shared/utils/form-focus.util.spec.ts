import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  focusElementWithAttention,
  focusFirstInvalidControl,
  highlightAttentionElement,
} from './form-focus.util';

describe('form-focus.util', () => {
  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  it('deve rolar, focar e aplicar destaque no primeiro campo inválido', () => {
    vi.useFakeTimers();

    const container = document.createElement('form');
    container.innerHTML = `
      <div data-field-group="titulo">
        <input id="titulo" class="ng-invalid" />
      </div>
      <div data-field-group="descricao">
        <textarea id="descricao" class="ng-invalid"></textarea>
      </div>
    `;
    document.body.appendChild(container);

    const group = container.querySelector<HTMLElement>(
      '[data-field-group="titulo"]',
    )!;
    const input = container.querySelector<HTMLInputElement>('#titulo')!;
    const scrollSpy = vi.fn();
    const focusSpy = vi.fn();
    group.scrollIntoView = scrollSpy;
    input.focus = focusSpy;

    const focused = focusFirstInvalidControl(container);

    expect(focused).toBe(input);
    expect(scrollSpy).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'center',
    });
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    expect(group.classList.contains('form-field-attention')).toBe(true);

    vi.advanceTimersByTime(1200);
    expect(group.classList.contains('form-field-attention')).toBe(false);
  });

  it('deve priorizar preferredSelector quando informado', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <input id="primeiro" class="ng-invalid" />
      <div data-testid="form-field-especial">
        <select id="especial" class="ng-invalid"></select>
      </div>
    `;
    document.body.appendChild(container);

    const select = container.querySelector<HTMLSelectElement>('#especial')!;
    const focusSpy = vi.fn();
    select.focus = focusSpy;

    const focused = focusFirstInvalidControl(
      container,
      '[data-testid="form-field-especial"]',
    );

    expect(focused).toBe(select);
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('deve retornar null quando não houver campo inválido', () => {
    const container = document.createElement('form');
    container.innerHTML = `<input id="valido" class="ng-valid" />`;
    document.body.appendChild(container);

    expect(focusFirstInvalidControl(container)).toBeNull();
  });

  it('deve focar elemento específico com highlightAttentionElement', () => {
    vi.useFakeTimers();

    const wrapper = document.createElement('div');
    const textarea = document.createElement('textarea');
    wrapper.appendChild(textarea);
    document.body.appendChild(wrapper);

    const scrollSpy = vi.fn();
    const focusSpy = vi.fn();
    wrapper.scrollIntoView = scrollSpy;
    textarea.focus = focusSpy;

    focusElementWithAttention(textarea, wrapper);
    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
    expect(wrapper.classList.contains('form-field-attention')).toBe(true);

    highlightAttentionElement(wrapper);
    expect(wrapper.classList.contains('form-field-attention')).toBe(true);
    vi.advanceTimersByTime(1200);
    expect(wrapper.classList.contains('form-field-attention')).toBe(false);
  });
});
