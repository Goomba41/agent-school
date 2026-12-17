# Каталог источников темы `dd-ca-ts`

- **Дата формирования:** 2026-12-16
- **Составил:** `methodologist`
- **Как проверялось:** записи проверены напрямую через `webfetch` и/или `websearch` 2026-12-16. Скриншоты не сохранялись; в каждой строке указан URL/ISBN и результат проверки. Субагент `librarian` в этом запуске недоступен (ограничение глубины субагентов), поэтому кандидаты не выделялись в отдельный `candidates.md`; каталог ведётся методистом напрямую.
- **Пометки доступа:** «свободно» — открытая веб-страница; «покупка/библиотека» — книга, требуется купить или взять в библиотеке; «труднодоступен» — бумажная книга, наличие не гарантировано.
- **Пиратские копии не рекомендуются.** Где издатель/автор публикует материалы официально, указан официальный URL.
- **Опора темы:** у ученика нет книг, поэтому обязательные источники — только свободные статьи и официальная документация; книги (покупка/библиотека) указаны как дополнительные/для углубления, ссылки на них давать можно.

## Обязательные источники (доступны свободно)

| ID | Источник | Тип / уровень | Зачем / модули | Доступ и проверка 2026-12-16 | Статус |
|---|---|---|---|---|---|
| SRC-07 | Alistair Cockburn, «Hexagonal Architecture (Ports & Adapters)», оригинальная статья, 2005 | статья / базовый-средний | M04: порты и адаптеры, изоляция приложения от UI/БД, тестируемость | https://alistair.cockburn.us/hexagonal-architecture/ — открыта, текст получен | обязательный |
| SRC-17 | Martin Fowler, «CQRS», 2011 | статья / средний | M07: CQRS, границы применения, риски | https://martinfowler.com/bliki/CQRS.html — открыта | обязательный |
| SRC-18 | Martin Fowler, «Event Sourcing», 2005 | статья / средний | M07: журнал событий, восстановление состояния, ограничения | https://martinfowler.com/eaaDev/EventSourcing.html — открыта | обязательный |
| SRC-19 | Microsoft Azure Architecture Center, «CQRS Pattern» | документация / средний | M07: модели чтения/записи, eventual consistency, комбинация с ES | https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs — открыта | обязательный |
| SRC-20 | Microsoft Azure Architecture Center, «Event Sourcing Pattern» | документация / средний-продвинутый | M07: потоки событий, версионирование, идемпотентность, тесты | https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing — открыта | обязательный |
| SRC-10 | TypeScript Handbook (официальный) | документация / базовый | M02–M04: типы, narrowing, generics, классы, модули | https://www.typescriptlang.org/docs/handbook/intro.html — открыта | обязательный |
| SRC-11 | TypeScript, «Project References» | документация / средний | M04: границы пакетов, composite, `tsc -b` | https://www.typescriptlang.org/docs/handbook/project-references.html — открыта | обязательный (справочник) |
| SRC-21 | Fastify Documentation (Introduction) | документация / базовый | M06: плагины, маршруты, инкапсуляция | https://fastify.dev/docs/latest/ — открыта (v5.12.9) | обязательный |
| SRC-22 | Fastify, «Testing» | документация / базовый-средний | M05–M06: `build()` и `fastify.inject()`, тесты без запуска сервера | https://fastify.dev/docs/latest/Guides/Testing/ — открыта | обязательный |
| SRC-23 | PocketBase Documentation: «Introduction» и «How to use PocketBase» | документация / базовый | M06: встроенная SQLite, REST API, JS SDK для Node.js, superuser-клиент, рекомендации по SPA | https://pocketbase.io/docs/ и https://pocketbase.io/docs/how-to-use/ — открыты (v0.43.1) | обязательный |
| SRC-35 | PocketBase Documentation: «Authentication» | документация / базовый-средний | M06: auth-коллекции, вход по email/паролю, токен в `Authorization`, `authStore`, `authRefresh`, ограничения токенов/сессий | https://pocketbase.io/docs/authentication/ — открыта (v0.43.1) | обязательный |
| SRC-24 | Nuxt Documentation: Introduction, Rendering Modes, Testing | документация / базовый-средний | M06: SPA-режим (`ssr: false`), структура, тестирование через `@nuxt/test-utils` | https://nuxt.com/docs/4.x/getting-started/introduction , https://nuxt.com/docs/4.x/guide/concepts/rendering , https://nuxt.com/docs/4.x/getting-started/testing — открыты | обязательный |
| SRC-25 | Vitest Documentation | документация / базовый | M05: тесты, покрытие, проекты, конфигурация | https://vitest.dev/guide/ — открыта (v5.x) | обязательный |
| SRC-27 | dependency-cruiser (GitHub) | инструмент / средний | M04–M05: правила зависимостей, запрет циклов и импортов инфраструктуры в домен | https://github.com/sverweij/dependency-cruiser — открыта | обязательный (справочник) |
| SRC-29 | Architectural Decision Records (adr.github.io) | практика / базовый | M01–M08: ведение ADR, шаблоны, обоснование решений | https://adr.github.io/ — открыта | обязательный |
| SRC-30 | Martin Fowler, «Bounded Context», 2014 | статья / базовый | M01: ограниченные контексты, полисемия, карта контекстов | https://martinfowler.com/bliki/BoundedContext.html — открыта | обязательный |
| SRC-31 | Martin Fowler, «Ubiquitous Language», 2006 | статья / базовый | M01: единый язык, эволюция модели | https://martinfowler.com/bliki/UbiquitousLanguage.html — открыта | обязательный |
| SRC-32 | Martin Fowler, «Domain Driven Design», 2020 | статья / базовый | M01: обзор DDD, стратегическое проектирование | https://martinfowler.com/bliki/DomainDrivenDesign.html — открыта | обязательный |
| SRC-33 | Robert C. Martin, «The Clean Architecture», 2012 | статья / базовый | M04: правило зависимостей, слои, пересечение границ | https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html — открыта | обязательный |
| SRC-34 | EventStorming (официальный сайт Alberto Brandolini) | методология / базовый | M01: совместное исследование предметной области (по желанию) | https://www.eventstorming.com/ — открыт | дополнительный |

## Книги (покупка/библиотека)

| ID | Источник | Тип / уровень | Зачем / модули | Доступ и проверка 2026-12-16 | Статус |
|---|---|---|---|---|---|
| SRC-01 | Eric Evans, «Domain-Driven Design: Tackling Complexity in the Heart of Software», Addison-Wesley, 2003. ISBN 978-0321125217 (10: 0321125215) | книга / средний-продвинутый | M01–M03: классические паттерны DDD, стратегическое и тактическое проектирование | https://openlibrary.org/isbn/9780321125217.json — запись найдена; страница O'Reilly вернула 403, выходные данные подтверждены OpenLibrary | дополнительный (канонический; труднодоступен: покупка/библиотека) |
| SRC-02 | Эрик Эванс, «Предметно-ориентированное проектирование (DDD). Структуризация сложных программных систем», Вильямс, 2020. ISBN 978-5-6040724-9-3 / 978-5-8459-1942-7 | книга (рус.) / средний-продвинутый | M01–M03: русский перевод классической книги | https://www.labirint.ru/books/512940/ — страница открыта, ISBN и издательство подтверждены; отмечено «ожидается» | дополнительный (покупка/библиотека) |
| SRC-03 | Vlad Khononov, «Learning Domain-Driven Design: Aligning Software Architecture and Business Strategy», O'Reilly, 2021. ISBN 978-1098100131 | книга / средний | M01–M04, M07: современное практическое изложение DDD, стратегия, тактика, интеграция | https://openlibrary.org/isbn/9781098100131.json — запись найдена; страница O'Reilly вернула 403, ISBN подтверждён поиском | дополнительный (рекомендуемый; покупка/библиотека) |
| SRC-03-RU | Владислав Хононов, «Изучаем DDD — предметно-ориентированное проектирование», БХВ-Петербург, 2023. ISBN 978-5-9775-1886-4 | книга (рус.) / средний | M01–M04, M07: русский перевод Khononov | https://bhv.ru/wp-content/uploads/wpallimport/files/pdfki/view_2936_978-5-9775-1886-4.pdf — официальный PDF-фрагмент издательства подтверждает ISBN и перевод | дополнительный (покупка/библиотека) |
| SRC-04 | Vaughn Vernon, «Implementing Domain-Driven Design», Addison-Wesley, 2013. ISBN 978-0321834577 | книга / продвинутый | M01–M03: стратегический дизайн, контекстные карты, тактические паттерны | Поиск и официальный фрагмент Pearson: https://ptgmedia.pearsoncmg.com/images/9780321834577/samplepages/0321834577.pdf (ISBN подтверждён) | дополнительный (покупка/библиотека) |
| SRC-05 | Vaughn Vernon, «Domain-Driven Design Distilled», Addison-Wesley, 2016. ISBN 978-0134434421 | книга / базовый-средний | M01: краткое введение в DDD и стратегическое проектирование | Подтверждено поиском (Addison-Wesley, 2016, ISBN 9780134434421); полный текст не проверялся | дополнительный (покупка/библиотека) |
| SRC-06 | Robert C. Martin, «Clean Architecture: A Craftsman's Guide to Software Structure and Design», Pearson, 2017. ISBN 978-0134494166 | книга / средний | M04: правило зависимостей, слои, компоненты, архитектурные границы | https://openlibrary.org/isbn/9780134494166.json — запись найдена; страница O'Reilly вернула 403 | дополнительный (покупка/библиотека) |
| SRC-06-RU | Роберт Мартин, «Чистая архитектура. Искусство разработки программного обеспечения», Питер, 2018. ISBN 978-5-4461-0772-8 | книга (рус.) / средний | M04: русский перевод Clean Architecture | Подтверждено поиском и страницами каталогов (Питер, 2018/2022, ISBN 978-5-4461-0772-8) | дополнительный (покупка/библиотека) |
| SRC-08 | Alistair Cockburn, Juan Manuel Garrido de Paz, «Hexagonal Architecture Explained», updated 1st ed., 2024/2025. ISBN 979-8-9985862-0-0 (paperback), 979-8-9985862-1-7 (ePub) | книга / средний | M04: углублённое объяснение Ports & Adapters, частые вопросы, примеры | Подтверждено поиском; на сайте автора доступен официальный PDF/фрагмент: https://alistaircockburn.com/ ; ISBN подтверждён в PDF-версии | дополнительный (покупка; есть материалы автора) |
| SRC-09 | Tom Hombergs, «Get Your Hands Dirty on Clean Architecture», 2nd ed., Packt, 2023. ISBN 978-1805128373 | книга / средний | M04: практическая реализация Hexagonal Architecture, маппинг границ (примеры на Java, переносимы) | Подтверждено поиском (карточка O'Reilly https://www.oreilly.com/library/view/get-your-hands/9781805128373/ , ISBN 9781805128373; 2-е изд., июль 2023) | дополнительный (покупка/библиотека) |
| SRC-12 | Dan Vanderkam, «Effective TypeScript», 2nd ed., O'Reilly, 2024. ISBN 978-1098155063 | книга / средний | M02–M04: идиомы TypeScript, типизация домена, ошибки типов | https://effectivetypescript.com/2024/05/21/second-edition/ — страница автора открыта; https://openlibrary.org/isbn/9781098155063.json — запись и ISBN подтверждены | дополнительный (покупка/библиотека) |
| SRC-13 | Boris Cherny, «Programming TypeScript», O'Reilly, 2019. ISBN 978-1492037651 | книга / базовый-средний | M02: основы и продвинутые возможности TypeScript | https://openlibrary.org/isbn/9781492037651.json — запись найдена | дополнительный (покупка/библиотека) |
| SRC-14 | Vladimir Khorikov, «Unit Testing: Principles, Practices, and Patterns», Manning, 2020. ISBN 978-1617296277 | книга / средний | M05: пирамида тестов, ценность тестов, тестовые двойники, антипаттерны | https://www.manning.com/books/unit-testing — страница открыта; https://openlibrary.org/isbn/9781617296277.json — запись найдена | дополнительный (покупка/библиотека) |
| SRC-15 | Kent Beck, «Test-Driven Development: By Example», Addison-Wesley, 2002. ISBN 978-0321146533 | книга / базовый | M05: цикл TDD, дизайн через тесты | Поиск и страница InformIT: https://www.informit.com/store/test-driven-development-by-example-9780321146533 (ISBN подтверждён) | дополнительный (покупка/библиотека) |
| SRC-16 | Steve Freeman, Nat Pryce, «Growing Object-Oriented Software, Guided by Tests», Addison-Wesley, 2009. ISBN 978-0321503627 | книга / средний-продвинутый | M05–M06: тестирование через контракты, рост дизайна, тестовые двойники | https://growing-object-oriented-software.com/ — сайт книги открыт; ISBN подтверждён поиском | дополнительный (покупка/библиотека) |

## Инструменты и справочники

| ID | Источник | Тип / уровень | Зачем / модули | Доступ и проверка 2026-12-16 | Статус |
|---|---|---|---|---|---|
| SRC-26 | fast-check (property-based testing для JS/TS) | документация / средний | M05: генеративные тесты инвариантов value objects (по желанию/для углубления) | https://fast-check.dev/ — открыт | дополнительный |
| SRC-28 | pnpm Workspaces | документация / базовый | M04: монорепозиторий, workspace-протокол, связи пакетов (если выбран pnpm) | https://pnpm.io/workspaces — открыта | дополнительный (справочник; выбор пакетного менеджера — по ADR/референсам) |

## Пробелы и ограничения каталога

- Доступ к `../template` и `../inked-imp` у методиста отсутствует (внешняя директория, permission denied); содержимое этих проектов не проверялось и в каталог не включено. Конфигурация линта/форматирования определяется учеником по фактически доступным файлам и фиксируется в ADR.
- Часть страниц O'Reilly возвращает 403 при автоматическом запросе; для таких книг использованы OpenLibrary, страницы издательств, официальные фрагменты и результаты поиска (указаны в строках).
- Страница PocketBase JS SDK по адресу `/docs/js-sdk/` вернула 404; актуальные сведения о JS SDK для Node.js взяты со страниц «Introduction» и «How to use PocketBase» (SRC-23).
- Русские переводы проверены только для Evans (SRC-02), Khononov (SRC-03-RU) и Martin (SRC-06-RU); для остальных книг русские издания не подтверждены и не указаны.
