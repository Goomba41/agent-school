# cookbook-app-practice — Fastify

Fastify API проекта cookbook-app-practice. Адаптер PocketBase и `AuthProvider` добавляются в M06.

## Возможности

- строгий TypeScript и CommonJS-сборка (`tsc`) в `dist/`;
- dev-запуск через `tsx` с условием `hh:source` для домена;
- Fastify-приложение, вынесенное в `buildApp()` для тестов через `app.inject()`;
- загрузка `.env` через `dotenv/config` (работа без `mise`);
- локальный HTTPS при наличии `SSL_CERT`/`SSL_KEY`;
- Vitest + покрытие, ESLint, Prettier, cspell.

## Команды

```bash
pnpm dev              # запуск сервера разработки
pnpm build            # сборка в dist/
pnpm start            # запуск собранного сервера
pnpm check:types      # проверка типов
pnpm lint             # ESLint
pnpm format:check     # проверка форматирования
pnpm test             # unit-тесты Vitest
pnpm test:coverage    # тесты с покрытием
pnpm spellcheck       # проверка орфографии
```

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `PORT` | порт сервера (по умолчанию `3001`) |
| `HOST` | адрес прослушивания (по умолчанию `0.0.0.0`) |
| `SSL_CERT`, `SSL_KEY` | пути к сертификату и ключу для HTTPS |
| `POCKETBASE_URL` | базовый URL PocketBase |
| `POCKETBASE_SUPERUSER_EMAIL` | email superuser PocketBase |
| `POCKETBASE_SUPERUSER_PASSWORD` | пароль superuser PocketBase |

Значения задаются в `mise.toml` или в локальном `.env` (не коммитится). Образец — `.env.example`.
