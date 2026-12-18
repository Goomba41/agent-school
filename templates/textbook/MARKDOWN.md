# Markdown-исходники уроков

Уроки и содержательные страницы модулей (`M`-страницы вроде `m00/intro`) пишутся
в `learning/textbook/src/<модуль>/<урок>-<слаг>.md` (например,
`src/m00/intro.md`, `src/m01/l02-....md`) и собираются в HTML скриптом
`node tools/build-lessons.mjs` (markdown-it + директивы ниже).
HTML-главы в `learning/textbook/mXX/*.html` — сгенерированные: вручную их не
правят, только Markdown-источник. Кнопка «Скачать markdown» и ссылка для
скачивания добавляются в HTML автоматически.

## Front matter

Начало файла — поля между `---`:

```yaml
---
eyebrow: M01 · Урок 2
title: Карта контекстов и интеграция
lede: Короткое вступление курса в 1–2 предложения.
meta:
  - ≈ 20 минут чтения
  - 4 определения в тетрадь
  - M01.L02
page_title: M01.L02 · Карта контекстов и интеграция
mobile_title: M01.L02 · Карта контекстов
prev_href: m01/l01-subdomains-contexts-language.html
prev_title: M01.L01 · Субдомены, ограниченные контексты, единый язык
next_href: m01/l03-strategic-modeling.html
next_title: M01.L03 · Стратегическое моделирование
next_disabled: false
---
```

`prev_href`/`next_href` — пути от корня учебника; `next_href` можно оставить
пустым, тогда выводится заглушка с `next_title` (`next_disabled: true`).

## Обычный Markdown

Поддерживаются заголовки, абзацы, списки, таблицы GFM, код, ссылки, картинки,
цитаты и обычный inline-HTML. Заголовки `h2` обязаны иметь уникальный `id`:

```markdown
## Пространство решения {#bounded-context}
```

Ссылки на определения (`#term-...`) автоматически получают класс
`term-link`; ссылки на другие главы и разделы — обычный Markdown:

```markdown
[ограниченный контекст](#term-bounded-context)
[карта контекстов](../m01/l02-context-map.html#relations)
```

## Блоки-директивы

Директивы обрамляются строками `:::имя{атрибуты}` и `:::`. Внутри —
обычный Markdown.

### Определение

```markdown
:::definition{id="term-subdomain" term="Субдомен" en="subdomain"}
Область бизнеса, часть пространства задачи.
:::
```

`id` обязателен и должен начинаться с `term-`; `term` обязателен; `en` —
необязательный английский оригинал. Карточка попадает в глоссарий
автоматически.

### Врезки

```markdown
:::why
Зачем это важно.
:::

:::project
Как это выглядит в проекте.
:::

:::warning
Обрати внимание на ошибку.
:::

:::note
Пояснение.
:::
```

Можно переопределить подпись: `:::warning{label="Осторожно"}`.

### Тетрадь

```markdown
:::notebook{id="notebook-title" title="Что записать в тетрадь"}
Короткое вступление.

- **Термин**

  Вопрос или пояснение своими словами.
:::
```

### Вопросы «Проверь себя»

```markdown
:::check{question="Чем субдомен отличается от контекста?"}
Ответ (можно в несколько абзацев и с `кодом`).
:::
```

Каждый `:::check` рендерится в `details.self-check` с раскрывающимся ответом.

### Итоги и источники

```markdown
:::next-steps{id="next-title" title="Что сделать до следующей сессии"}
1. Первый шаг.
2. Второй шаг.
:::

:::sources{id="sources-title" title="Источники"}
- SRC-30 — Martin Fowler, «Bounded Context»: [ссылка](https://example.com)
:::
```

### Схемы и изображения

Интерактивная схема (HTML/CSS или inline SVG внутри):

```markdown
:::diagram{caption="Подпись схемы."}
<div class="space-map">
  ...
</div>
:::
```

`book.js` сам добавит зум и панораму. Чтобы схема была статичной:
`:::diagram{static="true" caption="..."}`.

Обычная картинка:

```markdown
:::figure{caption="Подпись." credit="Автор · источник · лицензия"}
![Alt-текст](../assets/images/image.svg)
:::
```

### Код

````markdown
```ts title="псевдокод · пример"
type Recipe = { id: string }
```
````

Оборачивается в `.code-block` с заголовком из `title`.

## Сборка и проверка

После создания или правки Markdown-урока:

```sh
node tools/build-lessons.mjs
node tools/build-search-index.mjs
node tools/build-glossary.mjs
node tools/build-dashboard.mjs
```

Кнопка «Скачать главу в Markdown» и горячие клавиши чтения появляются на каждой
такой содержательной странице автоматически.

`build-lessons.mjs` упадёт с понятной ошибкой, если:
- не закрыт блок `:::`;
- у `:::definition` нет `id` вида `term-...` или `term`;
- у какого-то `<h2>` нет `{#id}`.
