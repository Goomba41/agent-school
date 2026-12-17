import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';
import pluginVue from 'eslint-plugin-vue';

export default tseslint.config(
  // 1. Игнорируем генерацию и сборку
  {
    ignores: [
      '.nuxt/',
      '.output/',
      '.data/',
      'node_modules/',
      'coverage/',
      'dist/',
      'components.d.ts',
      '*.js',
      '*.cjs',
      '*.mjs',
    ],
  },

  // 2. Базовые рекомендуемые правила JS (все файлы, включая .vue)
  js.configs.recommended,

  // 3. Vue: recommended для .vue-файлов (шаблоны + базовые правила скрипта)
  ...pluginVue.configs['flat/recommended'],

  // 4. Строгие правила TypeScript с проверкой типов — только для .ts
  //    (type-aware анализ .vue требует vue-tsc; не подключаем — стек-минимум)
  ...tseslint.configs.strictTypeChecked.map((config) => ({ ...config, files: ['**/*.ts'] })),
  ...tseslint.configs.stylisticTypeChecked.map((config) => ({ ...config, files: ['**/*.ts'] })),

  // 5. Отключаем правила ESLint, которые конфликтуют с Prettier
  prettierConfig,

  // 6. Стек-специфика Nuxt/Vue (осознанные отключения)
  {
    rules: {
      // Nuxt auto-imports (ref, computed, composables) — глобалы из .nuxt/imports.d.ts
      'no-undef': 'off',
      // Atomic Design: атомы/молекулы намеренно однословные (Button, Badge, Card…)
      'vue/multi-word-component-names': 'off',
      // type-based props (defineProps<T> + withDefaults) — правило рассчитано на Options API
      'vue/require-default-prop': 'off',
    },
  },

  // 7. Кастомные правила (как в ядре) — в скоупе .ts, где зарегистрирован плагин
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'warn',
      // Слой приложения: информационные сообщения и предупреждения легитимны
      'no-console': ['warn', { allow: ['info', 'warn', 'error'] }],
    },
  },

  // 8. TS-aware unused-vars и для .vue (базовое правило даёт ложные срабатывания на TS-типах)
  {
    files: ['**/*.ts', '**/*.vue'],
    plugins: { '@typescript-eslint': tseslint.plugin },
    rules: {
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },

  // 9. Парсер для type-aware правил .ts + vue-парсер для .vue
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: { parser: tseslint.parser },
    },
  }
);
