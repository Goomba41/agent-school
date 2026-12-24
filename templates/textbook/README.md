# Шаблон HTML-учебника школы

Общий движок учебника: оформление, поиск, темы, цветовые схемы, глоссарий,
перекрёстные ссылки, интерактивные схемы и единая оболочка страниц. Не содержит
предметного содержания — только каркас и инструкции по развёртыванию в теме.

## Что копируется в тему

При первом уроке темы `textbook-writer` создаёт
`topics/<slug>/learning/textbook/` из этого шаблона:

- `assets/` — `book.css`, `brutalist.css`, `book.js`, `theme-init.js`,
  `search-index.js`, `reading-state.js`, `vendor/minisearch.js` (поиск,
  MIT, лицензия рядом), `fonts/` (Medeo Sans, Medeo Mono, лицензии);
- `tools/` — сборщики `build-lessons.mjs`, `build-search-index.mjs`,
  `build-glossary.mjs`, `build-dashboard.mjs`, `build-index.mjs`,
  их библиотеки `tools/lib/` (`shell.mjs`, `manifest.mjs`,
  `frontmatter.mjs`, `highlight.mjs`, `cache-bust.mjs`) и vendor-файлы
  markdown-it/minisearch;
- `book-config.json` — название, бренд, подписи сайдбара и хиро, подвал;
  замените в нём все токены `{{…}}` по таблице ниже;
- `content/index.html` — содержательная часть главной страницы (хиро, блок
  «Как работать с учебником»); `{{PAGES}}`, `{{HERO_STATS}}` и токены
  названия подставляются при сборке;
- `content/glossary.html` — шапка глоссария и маркеры
  `<!-- GLOSSARY:START -->` / `<!-- GLOSSARY:END -->`;
- пустой `learning/reading.json` (отметки чтения ученика), если его ещё нет;
- уроки пишутся в `src/<модуль>/<урок>-<слаг>.md` (синтаксис —
  `MARKDOWN.md`) и собираются в HTML скриптом `build-lessons.mjs`.

Файлы движка в теме должны совпадать с шаблоном (или осознанно обновляться
вместе с ним). Предметный контент в шаблон не добавляется.

## Как устроена сборка

- `tools/lib/shell.mjs` — единая оболочка всех страниц: `<head>`, мобильная
  шапка, сайдбар с брендом, ссылкой на хаб, сеткой `.ref-grid`, оглавлением
  глав и подключением скриптов. Все страницы (`index.html`, `glossary.html`,
  справочник и главы) строятся через неё; ручной синхронизации сайдбара нет.
- `tools/lib/manifest.mjs` — манифест книги. Главы и M-страницы определяются
  по `src/mXX/*.md` и front matter (`eyebrow`, `title`, `nav_title`,
  `summary`, `lede`, `meta`, `page_title`, `mobile_title`). Планируемые уроки
  (заглушки) берутся из таблиц «Уроки и темы» в `curriculum/modules/*.md`
  для модулей, где уже есть хотя бы одна написанная глава-урок. Отдельно
  обновлять `<nav>` в `index.html` не нужно.
- `build-lessons.mjs` собирает Markdown-главы, сам считает `prev/next` по
  манифесту, подсвечивает код через Shiki на этапе сборки и маппит токены на
  классы `.tok-*` текущей цветовой схемы. Для не-TS/JS/JSON языков — простое
  экранирование.
- `build-index.mjs` собирает `index.html` из `content/index.html` и манифеста:
  карточки глав, заглушки будущих уроков, статистика курса.
- `build-glossary.mjs` собирает `glossary.html` из `content/glossary.html` и
  определений в главах.
- `build-dashboard.mjs` генерирует пять страниц справочника из
  `learning/state/progress.md`, `review-queue.md`, `diary.md` (если есть),
  `curriculum/index.md` и конспектов `learning/lessons/*.md`.
- `build-search-index.mjs` собирает поисковый индекс MiniSearch, fallback и
  данные `BOOK_POPOVERS`: определения из глав для всплывающих подсказок.
- `tools/lib/cache-bust.mjs` подставляет `?v=<hash>` к ссылкам на CSS/JS,
  чтобы браузер не показывал старый кэш после обновления сайта.

## Поповеры при наведении

`book.js` показывает поповер при наведении или фокусе на ссылки внутри
основного содержимого страницы (клик по ссылке по-прежнему работает):

- ссылки на определения (`#term-…`, в том числе из глоссария) — термин,
  английский оригинал, текст определения и глава-источник;
- ссылки на разделы глав (`...#heading-id`) — заголовок раздела и краткий
  фрагмент текста;
- ссылки на целые главы (без якоря) — название главы и её вступление.

Данные берутся из сгенерированного `assets/search-index.js`, интернет не нужен.
Ссылки в сайдбаре, карточках глав, `.chapter-nav`, поиске и скачивании Markdown
поповеры не показывают, чтобы не мешать навигации.
- Файлы уроков: исходник `src/m<две цифры>/l<две цифры>-<слаг>.md`, после
  сборки — `m<две цифры>/l<две цифры>-<слаг>.html`. По этому имени `book.js`
  добавляет кнопку «Отметить прочитанной» и собирает отметки чтения.

## Токены `book-config.json`

- `{{BOOK_SHORT_TITLE}}` — короткое название для шапки (например, «Английский язык»
  или «DDD + Clean Architecture»). Определяется **темой обучения**, не практикой.
- `{{BOOK_SUBTITLE}}` — подпись под названием (например, «Учебник · A2–B1»).
- `{{BRAND_MARK}}` — короткая метка логотипа (2–4 буквы/знака).
- `{{SLUG}}` — slug темы.
- `{{PAGE_TITLE}}`, `{{MOBILE_TITLE}}` — заголовок вкладки и мобильной шапки.
- `{{BOOK_TITLE}}`, `{{EYEBROW}}`, `{{LEDE}}` — хиро главной страницы.
- `moduleLabels` / `moduleSections` — необязательные переопределения подписей
  модулей в оглавлении и на главной; по умолчанию берутся из
  `curriculum/index.md`.

## Сборка

В корне репозитория один раз выполняется `npm ci` (devDependency `shiki`
нужна только сборщику; в браузер она не попадает). Затем из папки учебника:

```sh
node tools/build-lessons.mjs
node tools/build-search-index.mjs
node tools/build-glossary.mjs
node tools/build-dashboard.mjs
node tools/build-index.mjs
```

Или всё сразу из корня школы (сборка всех тем, хаба и валидация):

```sh
node site/build-all.mjs
```

Синтаксис Markdown-уроков и директив — в `MARKDOWN.md`.

## Отметки чтения

- `learning/reading.json` — переносимый с репозиторием список прочитанных глав
  и последняя открытая глава (ведёт ученик). `build-dashboard.mjs` превращает
  его в `assets/reading-state.js` (`window.BOOK_READING`).
- В браузере отметки дополнительно хранятся локально; на странице главы есть
  кнопка отметки и «Скачать reading.json» — скачанный файл кладётся в
  `learning/reading.json`. После этого страницы можно использовать на другом
  устройстве/после клонирования репозитория.

## Обязательные элементы страниц

Оболочку и эти элементы обеспечивает `tools/lib/shell.mjs`:

- В `<head>`: `theme-init.js` до CSS, затем `book.css` и `brutalist.css`.
- В конце `<body>`: `reading-state.js`, `vendor/minisearch.js`,
  `search-index.js`, затем `book.js`.
- Сайдбар: `.brand` с `.brand-mark`, `.brand-title`, `.brand-sub`; ссылка
  `.hub-link` «Все учебники» на `../../../../index.html` (хаб школы); `<nav>` с
  главами; сетка разделов `.ref-grid`.
- Глава: `<article class="chapter">`, у всех `<h2>` уникальные `id`; определения —
  `.callout--definition` с `id="term-<slug>"`.
- `content/glossary.html`: маркеры `<!-- GLOSSARY:START -->` / `<!-- GLOSSARY:END -->`.

После правки глав или движка запусти сборку из корня `node site/build-all.mjs`
(она пересоберёт все темы, хаб и проверит ссылки/якоря/файлы). Если движок
шаблона менялся, обнови `assets/`, `content/`, `tools/` и `book-config.json` в
теме из шаблона.
