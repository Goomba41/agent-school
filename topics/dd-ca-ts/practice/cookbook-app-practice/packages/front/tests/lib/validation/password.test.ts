import { describe, expect, it } from 'vitest'

import { validatePassword } from '~/lib/validation/password'
import { getZxcvbn, getZxcvbnWarningMap } from '~/lib/security/zxcvbn'
import { PolicyRule, type PasswordPolicy } from '~/types/password'

describe('Валидация пароля (@zxcvbn-ts v4, фабричный API)', () => {
  it('Возвращает ошибку для пустого пароля', async () => {
    const result = await validatePassword('', { PASSWORD_REQUIRED: PolicyRule.error() })

    expect(result.isValid).toBe(false)
    expect(result.errors[0]?.code).toBe('PASSWORD_REQUIRED')
    expect(result.warnings).toHaveLength(0)
  })

  it('Проверяет порог надёжности (PASSWORD_INSECURE)', async () => {
    const policy: PasswordPolicy = { PASSWORD_INSECURE: PolicyRule.error(3) }

    const weak = await validatePassword('qwerty123abc', policy)
    expect(weak.isValid).toBe(false)
    expect(weak.errors.some((e) => e.code === 'PASSWORD_INSECURE')).toBe(true)

    const strong = await validatePassword('correct horse battery staple', policy)
    expect(strong.isValid).toBe(true)
    expect(strong.score).toBe(4)
  })

  it('Маппит предупреждение sequences v4 в новый код PASSWORD_SEQUENCE', async () => {
    const policy: PasswordPolicy = { PASSWORD_SEQUENCE: PolicyRule.warning() }
    const result = await validatePassword('abcdefgh', policy)

    // v4: 'Common character sequences like "abc" are easy to guess.' → PASSWORD_SEQUENCE
    expect(result.warnings.some((w) => w.code === 'PASSWORD_SEQUENCE')).toBe(true)
  })

  it('Маппит предупреждение topHundred v4 в код PASSWORD_TOP_100', async () => {
    const policy: PasswordPolicy = { PASSWORD_TOP_100: PolicyRule.warning() }
    const result = await validatePassword('abc123', policy)

    // v4: 'This is a frequently used password.' → PASSWORD_TOP_100
    expect(result.warnings.some((w) => w.code === 'PASSWORD_TOP_100')).toBe(true)
  })

  it('Проверяет локальные правила политики (длина, состав символов)', async () => {
    const policy: PasswordPolicy = {
      PASSWORD_TOO_SHORT: PolicyRule.error(12),
      PASSWORD_NO_UPPERCASE: PolicyRule.error(),
      PASSWORD_NO_SPECIAL_CHARS: PolicyRule.warning(),
    }

    // 9 символов, без заглавных, со спецсимволом: TOO_SHORT + NO_UPPERCASE
    const result = await validatePassword('qwerty1!', policy)

    expect(result.errors.map((e) => e.code)).toContain('PASSWORD_TOO_SHORT')
    expect(result.errors.map((e) => e.code)).toContain('PASSWORD_NO_UPPERCASE')
    expect(result.isValid).toBe(false)

    // 12 символов, без спецсимволов: только предупреждение NO_SPECIAL_CHARS
    const long = await validatePassword('qwerty123abc', policy)
    expect(long.warnings.map((w) => w.code)).toContain('PASSWORD_NO_SPECIAL_CHARS')
  })

  it('Маппинг предупреждений построен во время выполнения из переводов v4 по ключам', () => {
    const map = getZxcvbnWarningMap()

    // Строки v4, которые изменились относительно v3
    expect(map['This is a heavily used password.']).toBe('PASSWORD_TOP_10')
    expect(map['Single words are easy to guess.']).toBe('PASSWORD_IN_DICTIONARY')
    expect(map['Single names or surnames are easy to guess.']).toBe('PASSWORD_HUMAN_NAME')
    expect(map['Dates are easy to guess.']).toBe('PASSWORD_DATE')
    expect(map['Straight rows of keys on your keyboard are easy to guess.']).toBe(
      'PASSWORD_KEYBOARD_PATTERN',
    )
    expect(map['Common character sequences like "abc" are easy to guess.']).toBe(
      'PASSWORD_SEQUENCE',
    )
    expect(map['Your password was exposed by a data breach on the Internet.']).toBe(
      'PASSWORD_EXPOSED',
    )

    // Устаревшие строки v3 не должны попадать в маппинг
    expect(map['This is a top-10 common password.']).toBeUndefined()
    expect(map['A word by itself is easy to guess.']).toBeUndefined()
  })

  it('Синглтон возвращает один и тот же экземпляр ZxcvbnFactory', () => {
    expect(getZxcvbn()).toBe(getZxcvbn())
  })
})
