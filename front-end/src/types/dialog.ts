export type DialogKind = 'alert' | 'confirm' | 'prompt';

export type DialogTone = 'primary' | 'warning' | 'error';

export type DialogResult = boolean | string | null;

export interface DialogOptions {
  title: string;
  message?: string;
  tone?: DialogTone;
  confirmLabel?: string;
  cancelLabel?: string;
  inputLabel?: string;
  inputValue?: string;
  inputPlaceholder?: string;
}

export interface DialogRequest extends DialogOptions {
  id: number;
  kind: DialogKind;
  resolve: (value: DialogResult) => void;
}
