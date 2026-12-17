import * as React from 'react';
import { ChevronDown } from 'lucide-react';

/** Input styling from the Checkout and Contact designs: 75px tall, 10px radius, gray border. */
export const fieldClass =
  'block w-full rounded-[0.625rem] border border-[#9f9f9f] bg-white px-5 text-base text-black transition-colors placeholder:text-[#9f9f9f] focus:border-primary focus:ring-0 focus:outline-none aria-invalid:border-danger sm:px-[1.875rem]';

type FieldProps = {
  label: React.ReactNode;
  name: string;
  error?: string;
  className?: string;
  children?: React.ReactNode;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'name' | 'className'>;

function Label({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-[1.375rem] block text-base font-medium text-black">
      {children}
    </label>
  );
}

function ErrorText({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={id} className="mt-2 mb-0 text-sm text-danger">
      {error}
    </p>
  ) : null;
}

export function Field({ label, name, error, className = '', ...input }: FieldProps) {
  const id = `f-${name}`;
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${fieldClass} h-[4.6875rem]`}
        {...input}
      />
      <ErrorText id={`${id}-error`} error={error} />
    </div>
  );
}

export function SelectField({
  label,
  name,
  error,
  className = '',
  children,
  ...select
}: {
  label: React.ReactNode;
  name: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
} & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'name' | 'className'>) {
  const id = `f-${name}`;
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <select
          id={id}
          name={name}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${fieldClass} h-[4.6875rem] cursor-pointer appearance-none bg-none pe-12 ${select.value ? 'text-black' : 'text-[#9f9f9f]'}`}
          {...select}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-5 size-5 -translate-y-1/2 text-black sm:right-[2.1875rem]"
          strokeWidth={2.25}
          aria-hidden="true"
        />
      </div>
      <ErrorText id={`${id}-error`} error={error} />
    </div>
  );
}

export function TextareaField({
  label,
  name,
  error,
  className = '',
  ...textarea
}: {
  label?: React.ReactNode;
  name: string;
  error?: string;
  className?: string;
} & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'name' | 'className'>) {
  const id = `f-${name}`;
  return (
    <div className={className}>
      {label ? <Label htmlFor={id}>{label}</Label> : null}
      <textarea
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${fieldClass} min-h-[7.5rem] resize-y py-[1.625rem]`}
        {...textarea}
      />
      <ErrorText id={`${id}-error`} error={error} />
    </div>
  );
}

/** Reads a form into a plain object and checks the required fields. */
export function validate(form: HTMLFormElement, rules: Record<string, (value: string) => string | undefined>) {
  const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
  const errors: Record<string, string> = {};
  for (const [name, rule] of Object.entries(rules)) {
    const message = rule((data[name] ?? '').trim());
    if (message) errors[name] = message;
  }
  // focus the first invalid field
  const first = Object.keys(rules).find((n) => errors[n]);
  if (first) (form.elements.namedItem(first) as HTMLElement | null)?.focus();
  return { data, errors };
}

export const required = (label: string) => (v: string) => (v ? undefined : `Vui lòng nhập ${label}.`);
export const email = (v: string) =>
  !v
    ? 'Vui lòng nhập địa chỉ email.'
    : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
      ? undefined
      : 'Vui lòng nhập địa chỉ email hợp lệ.';
