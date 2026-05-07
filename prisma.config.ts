import path from 'node:path'
import { defineConfig } from 'prisma/config'
import { config } from 'dotenv'

config() // ← add this at the top

export default defineConfig({
  earlyAccess: true,
  schema: path.join('prisma', 'schema.prisma'),
  migrate: {
    async adapter() {
      const { PrismaPg } = await import('@prisma/adapter-pg')
      return new PrismaPg({
        connectionString: process.env.DATABASE_URL,
      })
    },
  },
  datasource: {
    url: process.env.DATABASE_URL!,
  },
})