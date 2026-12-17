// composables/shared/useNetwork.ts
import { ref, onMounted, onUnmounted } from 'vue'

export function useNetwork() {
  // Инициализируем true, на сервере считаем что сеть есть
  const isOnline = ref(true)
  const isOffline = computed(() => !isOnline.value)
  const isHttps = ref(false)
  const isHttp = computed(() => !isHttps.value)

  const { t } = useI18n()
  const i18nPath = 'system.network'

  const updateStatus = () => {
    if (navigator.onLine) {
      console.info(t(`${i18nPath}.online`))
    } else {
      console.warn(t(`${i18nPath}.offline`))
    }
    isOnline.value = navigator.onLine
    // В insecure-контексте crypto.subtle отсутствует (типы DOM этого не отражают)
    isHttps.value = 'subtle' in window.crypto && window.isSecureContext
  }

  // Подписка только на клиенте
  if (import.meta.client) {
    onMounted(() => {
      updateStatus() // Начальное значение
      window.addEventListener('online', updateStatus)
      window.addEventListener('offline', updateStatus)
    })

    onUnmounted(() => {
      window.removeEventListener('online', updateStatus)
      window.removeEventListener('offline', updateStatus)
    })
  }

  return {
    isOnline: shallowRef(isOnline),
    isOffline: shallowRef(isOffline),
    isHttp: shallowRef(isHttp),
    isHttps: shallowRef(isHttps),
  }
}
