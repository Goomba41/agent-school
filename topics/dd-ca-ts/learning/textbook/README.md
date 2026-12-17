# HTML-учебник темы `dd-ca-ts`

Учебник для ученика по теме обучения (DDD + Clean Architecture на TypeScript).
Практический проект «Семейная книга рецептов» — лишь полигон и источник
примеров, а не тема учебника. Точка входа — `index.html` (открывается локально в браузере,
сборка и сеть не нужны).

- Пишет только субагент `textbook-writer`; содержание готовит `teacher`.
- Новые главы добавляются по мере уроков, старые файлы сохраняются.
- Общие стили и скрипты: `assets/book.css`, `assets/book.js`.

## Структура

```text
index.html                            # оглавление курса
assets/book.css                       # общий стиль, компоненты, тёмная тема, печать
assets/book.js                        # мобильное меню, полоса прогресса чтения
assets/fonts/                         # Medeo Sans, Medeo Mono (WOFF2) + лицензии
m00/intro.html                        # вводная глава
m01/l01-subdomains-contexts-language.html
```

Имя главы: `m<модуль>/l<урок>-<краткий-слаг>.html`.

## Обязательные блоки главы

1. Шапка: `eyebrow`, `h1`, `lede`, `meta-row`.
2. Связное повествование с встроенными блоками `.callout--definition`,
   `.callout--why`, `.callout--project`, `.callout--warning`, `.diagram`,
   `.table-wrap`, `.code-block`.
3. `.notebook` — «Что записать в тетрадь» (обязательно).
4. `.self-check-list` — вопросы с ответами в `<details class="self-check">`.
5. `.next-steps` — «Что сделать до следующей сессии».
6. `.sources` и `.chapter-nav`.

## Шрифты

Medeo Sans (variable, 100–900, upright/italic) — основной текст и заголовки.
Medeo Mono (variable) — код и псевдокод. Лицензия SIL OFL 1.1 — `assets/fonts/OFL.txt`,
авторство — `assets/fonts/AUTHORS.txt`. Источник: `DNFDEVS/medeo-font` v1.1.0.
