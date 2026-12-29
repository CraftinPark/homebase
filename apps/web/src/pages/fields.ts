import type { FormEvent } from 'react';

// Hands a submitted form's fields to `save`, and the button that was pressed.
export const onSubmit = (save: (fields: FormData, button: HTMLElement) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  save(new FormData(e.currentTarget), (e.nativeEvent as SubmitEvent).submitter ?? e.currentTarget);
};
