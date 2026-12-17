import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';

export default tseslint.config(
  // 1. Базовые рекомендуемые правила JS
  js.configs.recommended,

  // 2. Строгие правила TypeScript с проверкой типов (Type-Checked)
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,

  // 3. Отключаем правила ESLint, которые конфликтуют с Prettier
  prettierConfig,

  // 4. Глобальные настройки парсера
  {
    languageOptions: {
      parserOptions: {
        projectService: true, // Современный и быстрый способ подключения tsconfig
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },

  // 5. Кастомные правила для TypeScript ядра
  {
    rules: {
      // Запрещаем неиспользуемые переменные, но игнорируем аргументы, начинающиеся с _
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],

      // Обязательно используем `import type` для типов (улучшает бандлинг и читаемость)
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],

      // Запрещаем явный any
      '@typescript-eslint/no-explicit-any': 'warn',

      // Запрещаем console.log в ядре (используй логгер или возвращай ошибки)
      'no-console': 'warn',
    },
  },

  // 6. Игнорируем сборку и конфиги
  {
    ignores: ['dist/', 'node_modules/', 'coverage/', '*.js', '*.cjs', '*.mjs', 'eslint.config.js'],
  }
);
