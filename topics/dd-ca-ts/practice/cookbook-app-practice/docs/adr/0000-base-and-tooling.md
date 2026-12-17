# ADR-0000: База шаблона и инструменты

- **Статус:** принято
- **Дата:** 2026-12-17
- **Проект:** cookbook-app-practice

## Контекст

Нужен учебный монорепозиторий для практического проекта «Семейная книга рецептов»
(DDD + Clean Architecture на TypeScript): `domain`, `back` (Fastify + PocketBase) и
`front` (Nuxt SPA). За основу взят сгенерированный шаблон
**Hidden Hippo TS Generator v1.9.1** (начальный коммит `ef73e92`).

Генератор приносит готовую инфраструктуру (workspace, конфиги, приложения), но
также содержит демонстрационный домен, связь фронта с доменом, Postgres и
брендинг генератора. Домен по программе пишется самостоятельно в M02–M03,
а фронт общается с бэкендом только по HTTP API.

## Решение

Оставить от Hidden Hippo v1.9.1 только инфраструктурную базу и очистить проект
под предметную область `cookbook-app-practice`.

### Взято из Hidden Hippo v1.9.1

- структура pnpm-монорепозитория: `apps/frontend`, `apps/backend`, `packages/domain` (приведена к `packages/front`, `packages/back`, `packages/domain`);
- общие конфиги TypeScript (`tsconfig.json`), ESLint, Prettier, cspell, `.gitignore`,
  `mise.toml` и задачи mise;
- скрипты сборки/линта/тестов и генератор barrel-файлов
  `packages/domain/scripts/generate-barrels.mjs`;
- заготовка Nuxt-фронтенда с UI-китом и темой;
- заготовка Fastify-бэкенда с `buildApp()`, HTTPS-сертификатами и Vitest.

### Вырезано или изменено

1. **Готовый домен удалён.** Очищены `packages/domain/src/identity/` и
   `packages/domain/src/shared/` (сущности, VO, порты, события, ошибки и их тесты);
   оставлен скелет `packages/domain/src/index.ts`. Из `packages/domain/package.json`
   и корневого `tsconfig.json` удалены экспорты/алиасы `./identity` и `./shared`.
   Генератор barrel-файлов сохранён как инфраструктура.
2. **Фронт отвязан от домена.** Удалены зависимость
   `@cookbook-app-practice/domain` из `packages/front/package.json`, алиасы в
   `nuxt.config.ts`, demo-импорт `CreateUserSchema`/`createUser` и мок
   `packages/front/mocks/`. Фронт ходит в бэкенд только через HTTP API.
3. **Nuxt переведён в SPA:** `ssr: false` в `nuxt.config.ts`.
4. **Postgres заменён на PocketBase в конфигурации.** Из
   `packages/back/mise.toml` убран `DATABASE_URL`, добавлены `POCKETBASE_URL`,
   `POCKETBASE_SUPERUSER_EMAIL`, `POCKETBASE_SUPERUSER_PASSWORD`; добавлен
   `packages/back/.env.example`, а корневой `.gitignore` игнорирует `.env*`
   кроме `.env.example`. Реальный адаптер PocketBase и `AuthProvider`
   реализуются в M06.
5. **Убраны остатки генератора:** `{{PROJECT}}` в описании пакета домена,
   упоминания `core/` в README, `allowedHosts: ['borodavkin']` и личные пути
   разработчика, брендинг и заголовок Hidden Hippo.
6. **Добавлены единые корневые скрипты** `typecheck` и `coverage`; у фронта
   добавлен `test:coverage` и `@vitest/coverage-v8`.

### Целевая структура

```text
cookbook-app-practice/
├── packages/
│   ├── front/             # Nuxt SPA, UI-кит, HTTP-клиент API (без импорта домена)
│   ├── back/              # Fastify, composition root, адаптеры PocketBase (M06)
│   └── domain/            # Чистый TypeScript-домен (скелет в M01, модель в M02–M03)
├── docs/
│   └── adr/               # Архитектурные решения
├── pnpm-workspace.yaml
├── tsconfig.json
├── mise.toml
└── package.json
```

## Инструменты

- **Пакетный менеджер:** pnpm (workspace `packages/*`).
- **Язык:** TypeScript в строгом режиме (`strict`, `isolatedModules`).
- **Линтинг и форматирование:** ESLint (flat config, `typescript-eslint` strict +
  stylistic, `eslint-plugin-vue`) и Prettier; конфликтующие правила отключены через
  `eslint-config-prettier`.
- **Тесты:** Vitest + `@vitest/coverage-v8`; у фронта — `@nuxt/test-utils`.
- **Задачи и окружение:** mise (`mise.toml` в корне и в частях проекта),
  локальные `.env` (не коммитятся).
- **Орфография:** cspell.
- **Корневые скрипты:** `pnpm lint`, `pnpm test`, `pnpm typecheck`,
  `pnpm coverage`, `pnpm build`.

## План PocketBase (M06)

- PocketBase используется как хранилище и провайдер аутентификации **за**
  бэкендом: фронт не обращается к PocketBase напрямую.
- В `packages/back` реализуются исходящие адаптеры репозиториев и адаптер
  `AuthProvider` поверх PocketBase Auth; домен и use case не импортируют SDK
  PocketBase и не знают о его типах.
- Параметры подключения (`POCKETBASE_URL`, `POCKETBASE_SUPERUSER_EMAIL`,
  `POCKETBASE_SUPERUSER_PASSWORD`) читаются только из переменных окружения /
  локального `.env`; в репозитории хранится только `.env.example`.
- Коллекции, миграции и контрактные тесты адаптеров (PocketBase ↔ in-memory)
  добавляются на этапе M06 вместе с `mise`-задачами миграций.

## Последствия

- Проект не содержит готового домена и Postgres-зависимостей — меньше «магии»
  генератора, но структура, конфиги и проверки качества готовы к M02–M03.
- До M06 бэкенд работает без подключения к базе данных.
- Требуется поддерживать актуальность `pnpm-lock.yaml` при изменении зависимостей.
