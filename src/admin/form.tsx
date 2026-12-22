import { clsx } from 'clsx';
import type { ReactNode } from 'react';

// Uncontrolled inputs: an editor reads the submitted values with FormData, by `name`.

const inputClassName = 'w-full rounded border bg-card px-2 py-1';

export function Field({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={clsx('stack gap-1', className)}>
      <span className="text-xs text-muted">{label}</span>
      {children}
    </label>
  );
}

export function TextInput({ name, defaultValue }: { name: string; defaultValue: string }) {
  return <input type="text" name={name} defaultValue={defaultValue} required className={inputClassName} />;
}

export function NumberInput({ name, defaultValue }: { name: string; defaultValue: number }) {
  return <input type="number" step="any" name={name} defaultValue={defaultValue} required className={inputClassName} />;
}

// Sized to its initial text: roughly one row per 100 characters.
export function TextArea({ name, defaultValue }: { name: string; defaultValue: string }) {
  const rows = defaultValue.split('\n').reduce((total, line) => total + Math.ceil((line.length + 1) / 100), 0);

  return <textarea name={name} defaultValue={defaultValue} rows={rows} className={inputClassName} />;
}

export function Select({ name, defaultValue, options }: { name: string; defaultValue: string; options: readonly string[] }) {
  return (
    <select name={name} defaultValue={defaultValue} className={inputClassName}>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

export function FormButtons({ onCancel }: { onCancel: () => void }) {
  return (
    <div className="row gap-2">
      <button type="submit" className="cursor-pointer rounded border bg-accent px-2 py-1 text-sm text-paper">
        Enregistrer
      </button>
      <button type="button" onClick={onCancel} className="cursor-pointer rounded border bg-card px-2 py-1 text-sm">
        Annuler
      </button>
    </div>
  );
}
