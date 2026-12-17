# Занятие — dd-ca-ts — 2026-12-17

- **Файл:** `learning/lessons/2026-12-17-m00-base-review.md`
- **Модуль / темы:** M00 — проверка сгенерированной основы проекта в `practice/`
- **Длительность:** короткая сессия-проверка
- **Цель занятия:** проверить соответствие основы проекта `cookbook-app-practice` требованиям M00/`project.md` и определить, что исправить до старта M01.

## Разминка (повторение)

| Тема | Вопрос | Результат | Вывод (интервал/возврат) |
|---|---|---|---|
| TypeScript: narrowing, `never`, exhaustive | способы сужения `unknown` | неверно: `instanceof` верно, `as` — не сужение; не названы `typeof`/`in`/type guard | возврат через 1 день (2026-12-18) |
| TS: branded types, `as const`, `private constructor` | что делают `as const` и `private constructor`; как выразить «непустую строку» | верно (2/2): литеральные типы/union; запрет `new` снаружи; branded-тип + проверка в фабрике | интервал 1→3 дня (2026-12-20) |
| DDD: VO/сущность, инварианты, тесты | где интерфейс репозитория | верно: интерфейс в application, реализация в infrastructure | уточнить: порт может быть в домене/application |
| DDD/CA: агрегат, события, порт репозитория, bounded context | что такое агрегат и как ссылаться на другой | в целом верно: корень, совокупность сущностей/VO, ссылки по ID; неуверенно | повторить в M03; события/контекст не проверялись |

## Что разобрали

Проверена структура `topics/dd-ca-ts/practice/cookbook-app-practice/` (генератор Hidden Hippo TS Generator v1.9.1).

**Что уже хорошо:**
- pnpm-workspace (`packages/*`, `apps/*`), строгий TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` в домене).
- Fastify-приложение вынесено в `buildApp()` — есть тест через `app.inject()`; Vitest настроен в backend/front/domain.
- Nuxt 4 + компонентная база, ESLint/Prettier/cspell, скрипты lint/test/build на корне.

**Что нужно исправить до старта M01:**
1. **Убрать готовый домен из генератора.** В `packages/domain/src/` лежат `identity/` (User, Email, Username, Locale, схемы), `shared/` (VO-схемы, события, AggregateRoot, ошибки, порты), тесты. Домен по программе пишется с нуля в M02–M03; готовый код нельзя брать как основу. Очистить `packages/domain/src/` до скелета (например, пустой `index.ts`), удалить доменные тесты, убрать экспорт `./identity` из `package.json`/корневого `tsconfig.json` до появления контекста. Решить, оставлять ли скрипт генерации barrel-файлов (это инфраструктура, можно оставить).
2. **Нарушение правила зависимостей на фронте.** `apps/frontend/package.json` зависит от `@cookbook-app-practice/domain`; `nuxt.config.ts` алиасит домен; `pages/index.vue` импортирует `CreateUserSchema` из `@cookbook-app-practice/domain/identity`. Фронт общается только с `back` по HTTP API и не импортирует домен. Удалить зависимость, алиасы и демо-импорт.
3. **Nuxt SPA:** в `nuxt.config.ts` не задано `ssr: false`. Требование проекта — Nuxt SPA (`ssr: false`). Добавить.
4. **PocketBase и окружение:** backend пока только Fastify + hello world; `mise.toml`/README ссылаются на PostgreSQL (`DATABASE_URL=postgresql://postgres:postgres@...`). Заменить на переменные PocketBase (URL, доступы) и `.env.example`; сами секреты — только в `.env`, добавить `.env*` в `.gitignore` (сейчас `.env` не игнорируется). Реализацию адаптера PocketBase/AuthProvider делаем в M06; на M00 важно не закладывать Postgres и не коммитить секреты.
5. **Структура и имена пакетов:** целевая структура `project.md` — `packages/domain`, `packages/back`, `packages/front` в корне `practice/`. Сейчас проект вложен в `practice/cookbook-app-practice/`, а бэк/фронт — `apps/backend`, `apps/frontend`. Рекомендуется привести к целевой структуре (перенести содержимое в `practice/`, переименовать/перенести `apps/backend` → `packages/back`, `apps/frontend` → `packages/front`, поправить workspace и package names) либо явно обосновать отклонение в ADR.
6. **ADR и документация:** нет `docs/adr/`. Создать `docs/adr/ADR-0001-base-and-tooling.md`: источник базы (Hidden Hippo v1.9.1), что взято/вырезано, структура, pnpm + ESLint/Prettier, Node/pnpm через mise, план PocketBase. Убрать/поправить генераторные остатки: `{{PROJECT}}` в `packages/domain/package.json`, `README.md` (пишет про `core/`, не соответствует факту), `allowedHosts: ['borodavkin']` в `nuxt.config.ts`, заголовок/брендинг Hidden Hippo.
7. **Скрипты проверки:** на корне нет `typecheck`/`coverage`; у фронта нет `test:coverage`. Добавить единые корневые скрипты (как минимум `typecheck`, позже `coverage`, `arch`) и проверить `pnpm install`, `pnpm lint`, `pnpm test`, `pnpm build`.

## Проверка понимания

| Что проверяли | Ответ ученика (кратко) | Вывод |
|---|---|---|
| Соответствие основы требованиям | проверка выполнена преподавателем по файлам | см. список выше |

## Ошибки, пробелы, вопросы ученика

- Основа сгенерирована, но содержит готовый домен и импорт домена во фронте — это надо вычистить до начала обучения домену.
- Требуется привести структуру/документацию в соответствие с `project.md` или зафиксировать отклонения в ADR.
- Вопрос ученика: «В чём отличие агрегата от сущности, как они выглядят и взаимодействуют?» — дан разбор на примерах `Family`/`FamilyMember`, `User`, `Recipe`; закрепление — в M03.

## Выданные задания и следующий шаг

- **Выдано:** исправить пункты 1–7 по основе проекта; ответить на 5 вопросов разминки.
- **Следующий шаг:** после исправлений проверить `pnpm install/lint/test/build` и структуру, закрыть M00 и перейти к M01.L01.
- **План следующей сессии (2–4 ч):** разбор разминки → проверка исправленной основы и ADR → M01.L01 (стратегический DDD: субдомены, bounded contexts, единый язык) на примере «Семейной книги рецептов».

## Повторная проверка после очистки (2026-12-17)

Ученик сообщил, что очистка выполнена; структура оставлена вложенной (`practice/cookbook-app-practice/`, `apps/backend|frontend`).

Проверено чтением файлов:
- `packages/domain/src/index.ts` очищен (скелет), `identity`/`shared` удалены, экспорт `./identity` убран.
- Фронт отвязан от домена: зависимости/алиасы/`CreateUserSchema` нет; `ssr: false` добавлен.
- PocketBase-переменные в `apps/backend/mise.toml`, есть `apps/backend/.env.example`, `.gitignore` игнорирует `.env*` кроме `.env.example`.
- Корневые скрипты `typecheck`/`coverage` добавлены, у фронта есть `test:coverage`.
- ADR создан: `docs/adr/ADR-0001-base-and-tooling.md` (вложенная папка).
- Остались замечания: структура не соответствует путям заданий (`practice/packages/domain`, `packages/back`, `packages/front`, `practice/docs/...`); ADR-0001 конфликтует с требуемым `0001-context-boundaries.md`; `packages/domain/package.json` всё ещё содержит неиспользуемые `bcp-47`, `valibot`; в `packages/domain/tsconfig.json` `types: ["node"]` и `@types/node` в devDeps; у фронта нет `check:types`; `*.tsbuildinfo` не в `.gitignore`; сгенерированы `dist/`/`coverage/` (игнорируются, но стоит почистить при необходимости).

## Служебные заметки

- Проверка выполнена чтением файлов; команды сборки/тестов преподаватель не запускал (нет shell-инструмента в этой сессии) — результаты запусков запрашиваются у ученика.
- 2026-12-17: curriculum обновлена до версии 1.3: корень проекта зафиксирован как `topics/dd-ca-ts/practice/cookbook-app-practice/`, пути заданий и эталонов приведены к этому корню. Прежняя рекомендация «перенести проект в корень `practice/`» снята; остаётся переименование `apps/backend`→`packages/back`, `apps/frontend`→`packages/front`, ADR `0000-*` и чистка домена/скриптов.
- 2026-12-17 (третья проверка): переименование выполнено (`packages/domain|back|front`, workspace `packages/*`, скрипты/README/mise обновлены, ADR `0000-base-and-tooling.md`, `check:types` у фронта, `*.tsbuildinfo` в `.gitignore`). Ученик решил оставить `bcp-47` и `valibot` — допустимо как чистые библиотеки при обосновании в ADR/заметке. Осталось: удалить старую `apps/frontend` (только `.data/.nuxt/node_modules/server`), убрать `types: ["node"]` из `packages/domain/tsconfig.json` и `@types/node` из домена, прислать результаты `pnpm install/lint/test/typecheck/build`.
