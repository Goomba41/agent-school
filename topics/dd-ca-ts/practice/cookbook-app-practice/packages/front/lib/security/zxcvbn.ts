import { ZxcvbnFactory, type Matcher } from '@zxcvbn-ts/core'
import { matcherPwnedFactory } from '@zxcvbn-ts/matcher-pwned'
import * as zxcvbnCommonPackage from '@zxcvbn-ts/language-common'
import * as zxcvbnEnPackage from '@zxcvbn-ts/language-en'

import { ZXCVBN_KEY_TO_CODE_MAP, type PasswordErrorCode } from '~/types/password'

/**
 * Единственный экземпляр {@link ZxcvbnFactory} с ленивой инициализацией.
 * @private
 */
let instance: ZxcvbnFactory | null = null

/**
 * Кэш строкового маппинга предупреждений zxcvbn → внутренние коды ошибок.
 * @private
 */
let warningMap: Record<string, PasswordErrorCode> | null = null

/**
 * Возвращает настроенный экземпляр {@link ZxcvbnFactory} (фабричный API @zxcvbn-ts/core v4).
 *
 * @remarks
 * - Опции (словари, графы, переводы) передаются в конструктор фабрики: в v4
 *   синглтоны `zxcvbnOptions`/`zxcvbnAsync` удалены, а `addMatcher` стал приватным.
 * - Pwned-матчер передаётся через `customMatchers` в конструкторе и регистрируется
 *   только на клиенте при наличии соединения и HTTPS (условие проверяется один раз —
 *   при создании экземпляра, как и раньше при старте приложения).
 * - Сигнатура `matcherPwnedFactory(fetch, config?)` в v4 принимает конфиг
 *   `{ url?, networkErrorHandler? }`, а не `zxcvbnOptions`; при отсутствии сети
 *   сетевые ошибки игнорируются молча (поведение сетевого обработчика по умолчанию).
 * - Словари строятся один раз при первом вызове (прогрев — в `plugins/zxcvbn.ts`).
 *
 * @returns Единственный экземпляр {@link ZxcvbnFactory}
 * @category Lib/Security
 * @public
 */
export function getZxcvbn(): ZxcvbnFactory {
  if (!instance) {
    const matchers: Record<string, Matcher> = {}

    if (import.meta.client && navigator.onLine && location.protocol === 'https:') {
      matchers.pwned = matcherPwnedFactory(fetch)
    }

    instance = new ZxcvbnFactory(
      {
        dictionary: {
          ...zxcvbnCommonPackage.dictionary,
          ...zxcvbnEnPackage.dictionary,
        },
        graphs: zxcvbnCommonPackage.adjacencyGraphs,
        translations: zxcvbnEnPackage.translations,
      },
      matchers,
    )
  }

  return instance
}

/**
 * Возвращает маппинг строк предупреждений zxcvbn → внутренние коды ошибок
 * {@link PasswordErrorCode}.
 *
 * @remarks
 * Строится во время выполнения из переводов `@zxcvbn-ts/language-en` по стабильным ключам
 * {@link ZXCVBN_KEY_TO_CODE_MAP}, поэтому не ломается при переформулировании
 * строк предупреждений в новых версиях zxcvbn.
 *
 * @returns Кэшированный маппинг строк → коды
 * @category Lib/Security
 * @public
 */
export function getZxcvbnWarningMap(): Record<string, PasswordErrorCode> {
  if (!warningMap) {
    const map: Record<string, PasswordErrorCode> = {}

    for (const [key, message] of Object.entries(zxcvbnEnPackage.translations.warnings)) {
      const code = ZXCVBN_KEY_TO_CODE_MAP[key]
      if (code !== undefined) {
        map[message] = code
      }
    }

    warningMap = map
  }

  return warningMap
}
