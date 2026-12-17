import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'

import Button from '~/components/shared/ui/atoms/Button.vue'

describe('Компонент «Кнопка»', () => {
  it('Отображается со свойствами по умолчанию', async () => {
    // Монтируем компонент с дефолтными пропсами
    const wrapper = await mountSuspended(Button)

    // Проверяем, что компонент рендерится
    expect(wrapper.exists()).toBe(true)

    // Базовый класс блока: пространство имён 'hh-' + имя блока 'button' (см. lib/bem.app.config.ts)
    const primeButton = wrapper.find('.hh-button')
    expect(primeButton.exists()).toBe(true)

    // Модификаторы по умолчанию: severity: 'primary', size: 'md'
    // (формат модификатора со значением: блок--ключ-значение, см. lib/bem.ts)
    expect(primeButton.classes()).toContain('hh-button--severity-primary')
    expect(primeButton.classes()).toContain('hh-button--size-md')
  })
})
