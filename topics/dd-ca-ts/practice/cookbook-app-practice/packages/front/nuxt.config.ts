// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  ssr: false,
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: ['@nuxt/icon', '@nuxtjs/i18n', '@unocss/nuxt', '@nuxt/test-utils/module', 'nuxt-svgo'],

  components: {
    dirs: [
      // Путь по умолчанию
      {
        path: '~/components',
        pathPrefix: false, // Не добавлять префикс пути к имени
      },
      { path: '~/components/shared/ui/atoms', prefix: 'Atom' },
      { path: '~/components/shared/ui/molecules', prefix: 'Molecule' },
      { path: '~/components/shared/ui/organisms', prefix: 'Organism' },

      { path: '~/components/widgets', prefix: 'Widget' },
    ],
  },

  imports: {
    autoImport: true,
    dirs: ['composables/shared', 'composables/features', 'composables/app', 'lib'],
  },

  app: {
    head: {
      title: 'cookbook-app-practice',
      link: [{ rel: 'icon', type: 'image/svg', href: '/favicon.svg' }],
    },
  },

  svgo: {
    dts: true,
    defaultImport: 'component',
    componentPrefix: 'Icon',
    svgoConfig: {
      plugins: ['preset-default'],
    },
  },

  i18n: {
    locales: [
      { code: 'en', iso: 'en-US', name: 'English', file: 'en.json' },
      { code: 'ru', iso: 'ru-RU', name: 'Русский', file: 'ru.json' },
      { code: 'la', iso: 'la-Latn', name: 'Lingua latina', file: 'la.json' },
    ],
    defaultLocale: 'ru',
    strategy: 'no_prefix',
  },

  unocss: {
    preflight: true,
    icons: true,
  },

  css: [
    '~/assets/css/global.css',
    '~/themes/themes.css', // Импортируем главный файл тем
  ],
})
