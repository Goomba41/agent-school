import { getZxcvbn } from '~/lib/security/zxcvbn'

export default defineNuxtPlugin(() => {
  // Прогрев: словари и матчеры строятся один раз при старте приложения,
  // чтобы первый ввод пароля не ждал инициализацию
  getZxcvbn()
})
