// Загрузка локальных переменных окружения без mise. Файл не обязателен,
// существующие переменные окружения (например, из mise) не перезаписываются.
import 'dotenv/config'
import { existsSync, readFileSync } from 'node:fs'

import type { FastifyServerOptions } from 'fastify'

import { buildApp } from './app'

const sslCert = process.env.SSL_CERT
const sslKey = process.env.SSL_KEY

// Локальные сертификаты mkcert: если оба файла существуют — поднимаем https,
// иначе обычный http.
const httpsOptions =
  sslCert && sslKey && existsSync(sslCert) && existsSync(sslKey)
    ? { key: readFileSync(sslKey), cert: readFileSync(sslCert) }
    : undefined

async function bootstrap() {
  const options: FastifyServerOptions = {
    logger: true,
    ...(httpsOptions ? { https: httpsOptions } : {}),
  }
  const app = buildApp(options)

  const close = async (signal: string) => {
    app.log.info({ signal }, 'Stopping server')
    await app.close()
    process.exit(0)
  }

  process.on('SIGINT', () => {
    void close('SIGINT')
  })
  process.on('SIGTERM', () => {
    void close('SIGTERM')
  })

  try {
    await app.listen({
      port: Number(process.env.PORT ?? 3001),
      host: process.env.HOST ?? '0.0.0.0',
    })
  } catch (error) {
    app.log.error(error)
    process.exit(1)
  }
}

void bootstrap()
