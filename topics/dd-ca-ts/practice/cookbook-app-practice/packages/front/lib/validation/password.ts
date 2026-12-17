import { getZxcvbn, getZxcvbnWarningMap } from '~/lib/security/zxcvbn'

import {
  PasswordStrengthScore,
  PasswordStrengthLevel,
  type PasswordValidationResult,
  type PasswordPolicy,
  type PasswordValidationError,
  type PasswordErrorCode,
  type PasswordPolicyRule,
} from '~/types/password'

export async function validatePassword(
  password: string,
  policy: PasswordPolicy,
): Promise<PasswordValidationResult> {
  if (!password) {
    return {
      score: PasswordStrengthScore.VeryWeak,
      level: PasswordStrengthLevel[PasswordStrengthScore.VeryWeak],
      errors: [{ code: 'PASSWORD_REQUIRED', severity: 'error' }],
      warnings: [],
      isValid: false,
    }
  }

  const errors: PasswordValidationError[] = []
  const warnings: PasswordValidationError[] = []

  const addValidationResult = (
    rule: PasswordPolicyRule,
    code: PasswordErrorCode,
    failed: boolean,
    params?: Record<string, string | number>,
  ) => {
    if (!rule.enabled || !failed) return

    const entry: PasswordValidationError = { code, severity: rule.severity, params }
    if (rule.severity === 'error') {
      errors.push(entry)
    } else {
      warnings.push(entry)
    }
  }

  // 1. Проверка минимальной длины
  const tooShort = policy.PASSWORD_TOO_SHORT
  if (tooShort?.enabled && password.length < (tooShort.value ?? 0))
    addValidationResult(tooShort, 'PASSWORD_TOO_SHORT', true, { minLength: tooShort.value ?? 0 })

  // 2. Проверка требований к составу символов
  if (policy.PASSWORD_NO_UPPERCASE?.enabled && !/[A-Z]/.test(password))
    addValidationResult(policy.PASSWORD_NO_UPPERCASE, 'PASSWORD_NO_UPPERCASE', true)

  if (policy.PASSWORD_NO_LOWERCASE?.enabled && !/[a-z]/.test(password))
    addValidationResult(policy.PASSWORD_NO_LOWERCASE, 'PASSWORD_NO_LOWERCASE', true)

  if (policy.PASSWORD_NO_NUMBERS?.enabled && !/[0-9]/.test(password))
    addValidationResult(policy.PASSWORD_NO_NUMBERS, 'PASSWORD_NO_NUMBERS', true)

  if (policy.PASSWORD_NO_SPECIAL_CHARS?.enabled && !/[!@#$%^&*]/.test(password))
    addValidationResult(policy.PASSWORD_NO_SPECIAL_CHARS, 'PASSWORD_NO_SPECIAL_CHARS', true)

  // 3. Оценка силы пароля (энтропия, словари, паттерны и пр.)
  // checkAsync обязателен: синхронный check бросает исключение при наличии pwned-матчера
  const zxcvbnResult = await getZxcvbn().checkAsync(password)

  // 4. Проверка порога надёжности
  if (
    policy.PASSWORD_INSECURE?.enabled &&
    zxcvbnResult.score < (policy.PASSWORD_INSECURE.value ?? 0)
  )
    addValidationResult(policy.PASSWORD_INSECURE, 'PASSWORD_INSECURE', true, {
      minThreshold: policy.PASSWORD_INSECURE.value ?? 0,
    })

  const warningKey = zxcvbnResult.feedback.warning
  if (warningKey) {
    const errorCode = getZxcvbnWarningMap()[warningKey]
    if (errorCode !== undefined && policy[errorCode]) {
      addValidationResult(policy[errorCode], errorCode, true)
    }
  }

  const isValid = errors.length === 0

  // Типизированная граница: zxcvbn возвращает number, домен ждёт enum
  const SCORE_ENUMS: readonly PasswordStrengthScore[] = [
    PasswordStrengthScore.VeryWeak,
    PasswordStrengthScore.Weak,
    PasswordStrengthScore.Medium,
    PasswordStrengthScore.Strong,
    PasswordStrengthScore.VeryStrong,
  ]

  const toPasswordStrengthScore = (score: number): PasswordStrengthScore => {
    const mapped = SCORE_ENUMS[score]
    if (mapped !== undefined) return mapped
    throw new Error(`Invalid zxcvbn score: ${String(score)}`)
  }

  return {
    score: toPasswordStrengthScore(zxcvbnResult.score),
    level: PasswordStrengthLevel[zxcvbnResult.score],
    errors: Object.freeze(errors),
    warnings: Object.freeze(warnings),
    isValid,
  }
}
