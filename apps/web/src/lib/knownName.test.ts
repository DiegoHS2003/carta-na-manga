import { describe, expect, it } from 'vitest';
import { knownName } from './photos';

describe('knownName (nome que não cabe na carta)', () => {
  it('usa o sobrenome', () => expect(knownName('Gastón Benavídez')).toBe('Benavídez'));
  it('sobrenome comum vira inicial + sobrenome', () => expect(knownName('Bruno Henrique')).toBe('B. Henrique'));
  it('respeita apelidos conhecidos', () => expect(knownName('Tiquinho Soares')).toBe('Tiquinho'));
});
