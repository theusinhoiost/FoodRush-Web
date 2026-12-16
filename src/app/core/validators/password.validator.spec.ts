import { FormControl } from '@angular/forms';
import { getPasswordChecks, strongPasswordValidator } from './password.validator';

describe('strongPasswordValidator', () => {
  it('should reject passwords shorter than 8 chars or missing uppercase/special char', () => {
    expect(strongPasswordValidator(new FormControl('123456'))).toBeTruthy();
    expect(strongPasswordValidator(new FormControl('12345678'))).toBeTruthy();
    expect(strongPasswordValidator(new FormControl('abcdefgh!'))).toBeTruthy();
    expect(strongPasswordValidator(new FormControl('Abcdefgh'))).toBeTruthy();
    expect(strongPasswordValidator(new FormControl('Ab1@567'))).toBeTruthy();
  });

  it('should accept passwords meeting all strong criteria', () => {
    expect(strongPasswordValidator(new FormControl('FoodRush@2026'))).toBeNull();
    expect(strongPasswordValidator(new FormControl('Senha#123'))).toBeNull();
  });

  it('should return granular checks for live UI feedback', () => {
    expect(getPasswordChecks('abc')).toEqual({
      minLength: false,
      hasUppercase: false,
      hasSpecialChar: false,
    });
    expect(getPasswordChecks('FoodRush@2026')).toEqual({
      minLength: true,
      hasUppercase: true,
      hasSpecialChar: true,
    });
  });
});
