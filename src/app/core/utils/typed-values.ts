import { ApplicationRef } from '@angular/core';

type Field = HTMLInputElement | HTMLTextAreaElement;
interface TypedField {
  initial: string;
  typed: string;
}

const isToggle = (el: Field) => el.type === 'checkbox' || el.type === 'radio';
const read = (el: Field) => (isToggle(el) ? String((el as HTMLInputElement).checked) : el.value);
const readInitial = (el: Field) =>
  isToggle(el) ? String((el as HTMLInputElement).defaultChecked) : el.defaultValue;

const isFormField = (el: unknown): el is Field =>
  (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) &&
  !!el.id &&
  el.type !== 'file' &&
  el.hasAttribute('formcontrolname');

/**
 * As páginas pré-renderizadas aparecem antes de o Angular assumir, e nessa hora ele recria os
 * formulários vazios. Guarda (só em memória) o que a pessoa já digitou e devolve aos campos.
 */
export function keepTypedValues(doc: Document): (appRef: ApplicationRef) => Promise<void> {
  const fields = new Map<string, TypedField>();

  const remember = (el: unknown) => {
    if (!isFormField(el)) return;
    const known = fields.get(el.id);
    if (known) {
      known.typed = read(el);
    } else if (read(el) !== readInitial(el)) {
      fields.set(el.id, { initial: readInitial(el), typed: read(el) });
    }
  };
  const onInput = (event: Event) => remember(event.target);

  doc.querySelectorAll('input, textarea').forEach(remember);
  doc.addEventListener('input', onInput, true);

  return async (appRef) => {
    await appRef.whenStable();
    doc.removeEventListener('input', onInput, true);

    fields.forEach(({ initial, typed }, id) => {
      const el = doc.getElementById(id);
      // Se o campo já tem outro valor (ex.: formatado pela tela), ele é mais novo que o guardado.
      if (!isFormField(el) || read(el) === typed || read(el) !== initial) return;
      if (isToggle(el)) {
        (el as HTMLInputElement).checked = typed === 'true';
        el.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        el.value = typed;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    fields.clear();
  };
}
