# Шаблон HTML-учебника школы

Общий движок учебника: оформление, поиск, темы, цветовые схемы, глоссарий,
перекрёстные ссылки и интерактивные схемы. Не содержит предметного содержания —
только каркас и инструкции по развёртыванию в теме.

## Что копируется в тему

При первом уроке темы `textbook-writer` создаёт
`topics/<slug>/learning/textbook/` из этого шаблона:

- `assets/` — `book.css`, `brutalist.css`, `book.js`, `theme-init.js`,
  `search-index.js`, `reading-state.js`, `vendor/minisearch.js` (поиск,
  MIT, лицензия рядом), `fonts/` (Medeo Sans, Medeo Mono, лицензии);
- `tools/` — `build-lessons.mjs` (+ `tools/vendor/markdown-it.mjs`),
  `build-search-index.mjs` (+ `tools/vendor/minisearch.mjs`),
  `build-glossary.mjs`, `build-dashboard.mjs`;
- `index.html` — из `index.html` шаблона с заменой токенов;
- `glossary.html` — из `glossary.html` шаблона с заменой токенов;
- пустой `learning/reading.json` (отметки чтения ученика), если его ещё нет;
- уроки пишутся в `src/<модуль>/<урок>-<слаг>.md` (синтаксис —
  `MARKDOWN.md`) и собираются в HTML скриптом `build-lessons.mjs`;
- страницы справочника `progress.html`, `course.html`, `grades.html`,
  `journal.html`, `review.html` создаются и обновляются скриптом
  `tools/build-dashboard.mjs` из данных школы.

Файлы движка в теме должны совпадать с шаблоном (или осознанно обновляться
вместе с ним). Предметный контент в шаблон не добавляется.

## Токены HTML-шаблонов

- `{{BOOK_SHORT_TITLE}}` — короткое название для шапки (например, «Английский язык»
  или «DDD + Clean Architecture»). Определяется **темой обучения**, не практикой.
- `{{BOOK_SUBTITLE}}` — подпись под названием (например, «Учебник · A2–B1»).
- `{{BRAND_MARK}}` — короткая метка логотипа (2–4 буквы/знака).
- `{{SLUG}}` — slug темы.
- `{{PAGE_TITLE}}`, `{{MOBILE_TITLE}}` — заголовок вкладки и мобильной шапки.
- `{{BOOK_TITLE}}`, `{{EYEBROW}}`, `{{LEDE}}` — хиро главной страницы.
- `{{HERO_STATS}}` — блок `.book-stats` (необязательно).
- `{{NAV}}` — блоки `.nav-module` из curriculum: модули → главы (сетку
  разделов-кнопок и ссылку на глоссарий сайдбар получает автоматически).
- `{{PAGES}}` — карточки глав на главной (`.book-section` / `.chapter-card`).
- `{{HOW_TO}}` — необязательный блок «Как работать с учебником».
- Главы уроков не используют HTML-шаблон с токенами: они собираются из
  Markdown-исходников `src/...md` (front matter и директивы — в `MARKDOWN.md`).

## Разделы справочника и сетка кнопок

`build-dashboard.mjs` сам:
- вставляет в сайдбар `index.html` сетку квадратных кнопок
  `.ref-grid` / `.ref-tile`: Обзор, Курс, Дневник, Журнал, Повторение,
  Глоссарий (глоссарий отдельно вручную в меню не добавляется);
- синхронизирует сайдбар `index.html` на все страницы (новые главы и ссылки
  достаточно добавить в `<nav>` у `index.html`, затем пересобрать);
- генерирует пять страниц справочника из `learning/state/progress.md`,
  `review-queue.md`, `diary.md` (если есть), `curriculum/index.md` и
  конспектов `learning/lessons/*.md`;
- Файлы уроков: исходник `src/m<две цифры>/l<две цифры>-<слаг>.md`, после
  сборки — `m<две цифры>/l<две цифры>-<слаг>.html`. По этому имени `book.js`
  добавляет кнопку «Отметить прочитанной» и собирает отметки чтения.

После создания `index.html` и Markdown-уроков запусти:

```sh
node tools/build-lessons.mjs
node tools/build-search-index.mjs
node tools/build-glossary.mjs
node tools/build-dashboard.mjs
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

- В `<head>`: `theme-init.js` до CSS, затем `book.css` и `brutalist.css`.
- В конце `<body>`: `reading-state.js`, `vendor/minisearch.js`, `search-index.js`,
  затем `book.js`.
- Сайдбар: `.brand` с `.brand-mark`, `.brand-title`, `.brand-sub`; ссылка
  `.hub-link` «Все учебники» на `../../../../index.html` (хаб школы); `<nav>` с
  главами; сетка разделов `.ref-grid` (вставляется `build-dashboard.mjs`).
- Глава: `<article class="chapter">`, у всех `<h2>` уникальные `id`; определения —
  `.callout--definition` с `id="term-<slug>"`.
- `glossary.html`: маркеры `<!-- GLOSSARY:START -->` / `<!-- GLOSSARY:END -->`.

## После добавления или правки глав

```sh
node tools/build-lessons.mjs
node tools/build-search-index.mjs
node tools/build-glossary.mjs
node tools/build-dashboard.mjs
```

Скрипты запускаются из папки учебника (или по пути к файлу). Если движок
шаблона менялся, обнови `assets/` и `tools/` в теме из шаблона.
