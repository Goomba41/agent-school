# Шаблон HTML-учебника школы

Общий движок учебника: оформление, поиск, темы, цветовые схемы, глоссарий,
перекрёстные ссылки и интерактивные схемы. Не содержит предметного содержания —
только каркас и инструкции по развёртыванию в теме.

## Что копируется в тему

При первом уроке темы `textbook-writer` создаёт
`topics/<slug>/learning/textbook/` из этого шаблона:

- `assets/` — `book.css`, `brutalist.css`, `book.js`, `theme-init.js`,
  `search-index.js`, `fonts/` (Medeo Sans, Medeo Mono, лицензии);
- `tools/` — `build-search-index.mjs`, `build-glossary.mjs`;
- `index.html` — из `index.html` шаблона с заменой токенов;
- `glossary.html` — из `glossary.html` шаблона с заменой токенов;
- главы — из `chapter.html` шаблона.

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
- `{{NAV}}` — блоки `.nav-module` из curriculum: модули → главы + при
  необходимости «Справочник → Глоссарий терминов».
- `{{PAGES}}` — карточки глав на главной (`.book-section` / `.chapter-card`).
- `{{HOW_TO}}` — необязательный блок «Как работать с учебником».
- Для главы: `{{ASSET_PREFIX}}` (`""` для корня или `"../"` для вложенной
  папки), `{{EYEBROW}}`, `{{CHAPTER_TITLE}}`, `{{LEDE}}`, `{{META}}`,
  `{{CONTENT}}`, `{{CHAPTER_NAV}}`.

## Обязательные элементы страниц

- В `<head>`: `theme-init.js` до CSS, затем `book.css` и `brutalist.css`.
- В конце `<body>`: `search-index.js`, затем `book.js`.
- Сайдбар: `.brand` с `.brand-mark`, `.brand-title`, `.brand-sub`; `<nav>` с
  ссылками; ссылка «Справочник → Глоссарий терминов» на `glossary.html`.
- Глава: `<article class="chapter">`, у всех `<h2>` уникальные `id`; определения —
  `.callout--definition` с `id="term-<slug>"`.
- `glossary.html`: маркеры `<!-- GLOSSARY:START -->` / `<!-- GLOSSARY:END -->`.

## После добавления или правки глав

```sh
node tools/build-search-index.mjs
node tools/build-glossary.mjs
```

Оба скрипта запускаются из папки учебника (или по пути к файлу). Если движок
шаблона менялся, обнови `assets/` и `tools/` в теме из шаблона.
