import type { FormEvent } from 'react';

// Hands a submitted form's fields to `save`.
export const onSubmit = (save: (fields: FormData) => void) => (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  save(new FormData(e.currentTarget));
};
