import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export interface PasswordChecks {
  minLength: boolean;
  hasUppercase: boolean;
  hasSpecialChar: boolean;
}

export function getPasswordChecks(rawValue: string | null | undefined): PasswordChecks {
  const value = rawValue ?? '';
  return {
    minLength: value.length >= 8,
    hasUppercase: /[A-Z]/.test(value),
    hasSpecialChar: /[^A-Za-z0-9\s]/.test(value),
  };
}

export const strongPasswordValidator: ValidatorFn = (
  control: AbstractControl
): ValidationErrors | null => {
  const value = control.value as string | null | undefined;
  if (!value) {
    return null;
  }
  const checks = getPasswordChecks(value);
  if (checks.minLength && checks.hasUppercase && checks.hasSpecialChar) {
    return null;
  }
  return { strongPassword: checks };
};
