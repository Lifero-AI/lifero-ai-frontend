import { describe, expect, it } from 'vitest';
import { loginSchema, registerSchema } from './auth';

const valid = {
  name: 'Romain Akpo',
  email: 'romain@example.com',
  password: 'Str0ng!Passw0rd',
  password_confirmation: 'Str0ng!Passw0rd',
};

describe('loginSchema', () => {
  it('accepts valid credentials and trims the email', () => {
    const result = loginSchema.parse({ email: '  romain@example.com ', password: 'x' });

    expect(result.email).toBe('romain@example.com');
  });

  it('rejects empty and malformed values', () => {
    expect(loginSchema.safeParse({ email: '', password: '' }).success).toBe(false);
    expect(loginSchema.safeParse({ email: 'not-an-email', password: 'x' }).success).toBe(false);
  });
});

describe('registerSchema', () => {
  it('accepts a valid registration', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ['too short', 'Sh0rt!pw'],
    ['no uppercase', 'str0ng!passw0rd'],
    ['no lowercase', 'STR0NG!PASSW0RD'],
    ['no digit', 'Strong!Password'],
    ['no symbol', 'Str0ngPassw0rdXX'],
  ])('rejects a password that is %s', (_label, password) => {
    expect(registerSchema.safeParse({ ...valid, password, password_confirmation: password }).success).toBe(false);
  });

  it('requires the confirmation to match', () => {
    const result = registerSchema.safeParse({ ...valid, password_confirmation: 'Different!Passw0rd' });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path).toEqual(['password_confirmation']);
  });

  it('requires a name of at least two characters', () => {
    expect(registerSchema.safeParse({ ...valid, name: ' A ' }).success).toBe(false);
  });
});
