const FOCUSABLE_SELECTOR =
  'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [contenteditable="true"]';

const INVALID_CONTROL_SELECTOR =
  'input.ng-invalid:not([disabled]):not([type="hidden"]), select.ng-invalid:not([disabled]), textarea.ng-invalid:not([disabled]), ui-input.ng-invalid, ui-rich-text-editor.ng-invalid, [aria-invalid="true"]:not([disabled])';

const ATTENTION_CLASS = 'form-field-attention';
const ATTENTION_DURATION_MS = 1100;

const attentionTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

export function highlightAttentionElement(element: HTMLElement): void {
  const existingTimer = attentionTimers.get(element);
  if (existingTimer !== undefined) {
    clearTimeout(existingTimer);
  }

  element.classList.remove(ATTENTION_CLASS);
  void element.offsetWidth;
  element.classList.add(ATTENTION_CLASS);

  const timer = setTimeout(() => {
    element.classList.remove(ATTENTION_CLASS);
    attentionTimers.delete(element);
  }, ATTENTION_DURATION_MS);

  attentionTimers.set(element, timer);
}

export function resolveFocusableElement(
  element: HTMLElement,
): HTMLElement | null {
  if (element.matches(FOCUSABLE_SELECTOR)) {
    return element;
  }
  return element.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
}

export function focusElementWithAttention(
  target: HTMLElement,
  highlightContainer?: HTMLElement,
): HTMLElement | null {
  const scrollAndHighlightTarget = highlightContainer ?? target;
  scrollAndHighlightTarget.scrollIntoView?.({
    behavior: 'smooth',
    block: 'center',
  });
  highlightAttentionElement(scrollAndHighlightTarget);

  const focusable = resolveFocusableElement(target);
  focusable?.focus?.({ preventScroll: true });
  return focusable ?? target;
}

export function focusFirstInvalidControl(
  container: HTMLElement,
  preferredSelector?: string,
): HTMLElement | null {
  const candidate =
    (preferredSelector
      ? container.querySelector<HTMLElement>(preferredSelector)
      : null) ?? container.querySelector<HTMLElement>(INVALID_CONTROL_SELECTOR);

  if (!candidate) {
    return null;
  }

  const fieldContainer =
    candidate.closest<HTMLElement>(
      '[data-testid^="form-field-"], [data-field-group], ui-input, ui-rich-text-editor, label',
    ) ?? candidate;

  return focusElementWithAttention(candidate, fieldContainer);
}
