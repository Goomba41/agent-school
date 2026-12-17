<template>
  <div :class="progressClasses">
    <!-- 
          Слот для полной кастомизации отображения прогресс-бара.
          Предоставляет данные: progress (нормализованное значение), value (исходное), max.
          Если слот не переопределён — отображается дефолтная реализация ниже.
        -->
    <slot name="custom" :progress="normalizedValue" :value="value">
      <div :class="bem('track')">
        <!-- 
                  Заполнение: визуальная часть прогресса.
                  Ширина задаётся через inline-стиль для динамического обновления.
                  В indeterminate-режиме width не задаётся (управляется через CSS-анимацию).
                -->
        <div
          :class="bem('value')"
          :style="{ width: mode === 'determinate' ? currentProgress : undefined }"
        >
          <div
            v-if="mode === 'determinate' && (showValue || $slots.default !== undefined)"
            :class="bem('label')"
          >
            <!-- 
                          Fallback-контент: если слот не передан, показываем вычисленное значение в %.
                          Если слот передан — отображаем его содержимое.
                        -->
            <template v-if="!$slots.default">
              {{ currentProgress }}
            </template>
            <slot v-else> </slot>
          </div>
        </div>
      </div>
    </slot>
  </div>
</template>

<script setup lang="ts">
/**
 * Атом: Индикатор прогресса
 *
 * Отображает визуальный прогресс выполнения задачи.
 * Поддерживает два режима:
 * - `determinate`: известное значение (полоска заполняется на X%)
 * - `indeterminate`: неизвестная длительность (бесконечная анимация)
 *
 * Компонент следует методологии БЭМ и принципам атомарного дизайна:
 * - Не содержит доменной логики (только отображение прогресса)
 * - Гибко настраивается через слоты и CSS-переменные
 * - Типизирован для безопасного использования в TypeScript
 *
 * @example
 * ```vue
 * <!-- Базовое использование: 75% заполнения -->
 * <ProgressBar :value="75" :max="100" mode="determinate" />
 *
 * <!-- Indeterminate-режим: бесконечная анимация (например, загрузка) -->
 * <ProgressBar mode="indeterminate" />
 *
 * <!-- Кастомный визуал через слот -->
 * <ProgressBar :value="score" :max="4">
 *   <template #custom="{ progress }">
 *     <div class="my-bar" :style="{ width: progress + '%' }" />
 *   </template>
 * </ProgressBar>
 *
 * <!-- Переопределение цвета через CSS-переменную -->
 * <ProgressBar
 *   :value="50"
 *   :style="{ '--pb-fill-bg': 'var(--success-500)' }"
 * />
 * ```
 *
 * @slot custom - Полная замена визуальной части. Получает: { progress: number, value: number | null, max: number }
 * @slot default - Кастомный контент внутри текстовой метки (проценты, иконки)
 */

/**
 * Интерфейс пропсов компонента
 */
interface Props {
  /**
   * Текущее значение прогресса.
   *
   * Поведение в зависимости от режима:
   * - `determinate`: должно быть числом от 0 до max. Если null/undefined — warning + fallback к 0.
   * - `indeterminate`: значение игнорируется (можно передавать null).
   *
   * @default null
   */
  value: number | null
  /**
   * Максимальное значение (верхняя граница шкалы).
   * Используется для расчёта процентов: (value / max) * 100.
   * @default 100
   */
  max: number
  /**
   * Показывать ли текстовое значение (проценты) внутри прогресс-бара.
   * Если передан слот `default`, текст игнорируется в пользу слота.
   * @default true
   */
  showValue: boolean
  /**
   * Режим отображения прогресса:
   * - `determinate`: известное значение, полоска заполняется пропорционально value/max
   * - `indeterminate`: неизвестная длительность, показывается бесконечная анимация
   * @default 'determinate'
   */
  mode: 'indeterminate' | 'determinate'
}

const props = withDefaults(defineProps<Partial<Props>>(), {
  value: null,
  max: 100,
  showValue: true,
  mode: 'determinate',
})

const i18Path = 'progressBar'

const { t } = useI18n()

// Валидация props
watch(
  [() => props.value, () => props.max, () => props.mode],
  ([val, maxVal, modeVal]) => {
    // 1. Проверка max
    if (!Number.isFinite(maxVal) || maxVal <= 0) {
      console.warn(t(`${i18Path}.positiveNumberWarning`))
    }

    // 2. Проверка value (только в determinate-режиме)
    if (modeVal === 'determinate') {
      if (val === null || val === undefined) {
        console.warn(t(`${i18Path}.zeroingWarning`))
      } else if (typeof val !== 'number' || !Number.isFinite(val)) {
        console.warn(t(`${i18Path}.typeWarning`))
      } else if (maxVal && val > maxVal) {
        console.warn(t(`${i18Path}.outOfRangeWarning`))
      }
    }
  },
  { immediate: true }, // Запускается сразу при подключении компонента + следит за изменениями
)

const bem = appBEM('progress-bar')

/**
 * Вычисляет классы для корневого элемента по БЭМ.
 *
 * Формирует:
 * - Блок: 'progress-bar'
 * - Модификатор: 'progress-bar--determinate' или 'progress-bar--indeterminate'
 *
 * @returns Array<string> - Массив CSS-классов
 */
const progressClasses = computed(() =>
  bem({
    mode: props.mode,
  }),
)
/**
 * Вычисляет ширину заполнения в процентах для inline-стиля.
 *
 * Формула: (normalizedValue / max) * 100, округлённая до целого.
 * Возвращает строку вида "75%" для использования в :style="{ width: ... }".
 *
 * @returns ComputedRef<string> - Строка с процентом и символом '%'
 */
const currentProgress = computed(() => `${(normalizedValue.value / props.max) * 100}%`)

/**
 * Нормализует значение прогресса с учётом режима и валидации.
 *
 * Логика:
 * 1. В indeterminate-режиме всегда возвращает 0 (значение не используется)
 * 2. В determinate-режиме:
 *    - Если value === null/undefined → warning + fallback к 0
 *    - Иначе → ограничивает значение диапазоном [0, max] (clamp)
 *
 * @returns ComputedRef<number> - Нормализованное значение от 0 до max
 */
const normalizedValue = computed(() => {
  if (props.mode === 'indeterminate') {
    return 0
  }

  if (props.value === null || props.value === undefined) {
    console.warn(t(`${i18Path}.zeroingWarning`))
    return 0
  }

  return Math.max(0, Math.min(props.value, props.max))
})
</script>

<style lang="scss" scoped>
/**
 * Стили компонента по методологии БЭМ.
 * 
 * Структура:
 * .progress-bar                   — Блок (корневой элемент)
 * .progress-bar__track            — Элемент: фон (незаполненная часть)
 * .progress-bar__value            — Элемент: заполнение (анимированная часть)
 * .progress-bar__label            — Элемент: текстовая метка
 * .progress-bar--determinate      — Модификатор: режим с известным значением
 * .progress-bar--indeterminate    — Модификатор: режим с бесконечной анимацией
 * 
 * Кастомизация через CSS-переменные (хуки):
 * --pb-fill-bg    — цвет заполнения (по умолчанию: var(--primary-500))
 */

.hh-progress-bar {
  --pb-fill-bg: var(--primary-500);
  height: 1.25rem;
  border-radius: calc(var(--ui-radius) * 1.5);

  &__track {
    border-radius: inherit;
    display: block;
    position: relative;
    overflow: hidden;
    background: var(--border-primary);
    height: 100%;
  }

  &--mode-determinate &__value {
    height: 100%;
    width: 0%;
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    overflow: hidden;
    transition:
      width 0.3s ease-out,
      background-color 0.3s ease-in-out;
    min-width: fit-content;
  }

  &--mode-determinate &__label {
    display: inline-flex;
  }

  &--mode-indeterminate &__value {
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    width: 40%;
    animation: progress-slide 2.1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
  }

  &__value {
    margin: 0;
    background: var(--pb-fill-bg);
  }

  &__label {
    color: var(--text-inverse);
    font-size: 0.75rem;
    font-weight: 600;
    margin-inline: 0.5rem;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  @keyframes progress-slide {
    0% {
      transform: translateX(-100%);
    }

    50% {
      transform: translateX(250%);
    }

    50.1% {
      /* Мгновенный «перескок» для бесшовного цикла */
      transform: translateX(-100%);
    }

    100% {
      transform: translateX(250%);
    }
  }
}
</style>
