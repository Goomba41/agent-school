export default defineNuxtPlugin(() => {
  const isClient = import.meta.client

  if (!isClient) return

  // 🎯 Максимально раннее чтение темы из cookies
  const parseThemeCookie = (): Record<string, string> | null => {
    const cookies = document.cookie.split('; ').filter((row) => row.startsWith('theme-'))

    if (cookies.length === 0) return null

    try {
      const config: Record<string, string> = {}
      for (const cookie of cookies) {
        const [key, value] = cookie.split('=')
        if (key === undefined || value === undefined) continue
        config[key.replace('theme-', '')] = value
      }
      return config
    } catch {
      return null
    }
  }

  const savedTheme = parseThemeCookie()

  if (savedTheme) {
    const { color, surface, mode } = savedTheme

    // Неполная cookie — тему не применяем, useAppBoot восстановит умолчание
    if (!color || !surface || !mode) return

    // Применяем классы СИНХРОННО до любого рендера
    const root = document.documentElement

    root.classList.add(`color-${color}`, `surface-${surface}`, `mode-${mode}`)

    // 🎯 ВАЖНО: ставим атрибут, чтобы useAppBoot увидел, что тема уже готова
    root.setAttribute('data-theme-applied', 'true')

    // Предзагружаем критичные CSS-файлы (опционально, но рекомендуется)
    void Promise.all([
      import(`@/themes/brands/${color}.css`).catch(() => {
        /* некритичный CSS — молча пропускаем */
      }),
      import(`@/themes/modes/${mode}.css`).catch(() => {
        /* некритичный CSS — молча пропускаем */
      }),
      import(`@/themes/surfaces/${surface}.css`).catch(() => {
        /* некритичный CSS — молча пропускаем */
      }),
    ])
  }
})
