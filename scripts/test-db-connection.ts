import { PrismaClient } from '@prisma/client'
import * as dotenv from 'dotenv'

dotenv.config()

async function testConnection() {
  const databaseUrl = process.env.DATABASE_URL

  console.log('🔍 Testing PostgreSQL Database Connection...')
  console.log('--------------------------------------------------')

  if (!databaseUrl) {
    console.error('❌ Error: DATABASE_URL is not defined in .env')
    process.exit(1)
  }

  // Mask credentials for secure logging
  try {
    const url = new URL(databaseUrl)
    const sanitizedUrl = `${url.protocol}//${url.username}:****@${url.host}${url.pathname}${url.search}`
    console.log(`📌 Target URL: ${sanitizedUrl}`)
    console.log(`📌 Host: ${url.hostname}`)
    console.log(`📌 Port: ${url.port || '5432'}`)
    console.log(`📌 Database: ${url.pathname.replace(/^\//, '')}`)
  } catch {
    console.log('📌 Target URL format: (Non-standard URL structure)')
  }

  const prisma = new PrismaClient({
    log: ['error'],
  })

  try {
    const start = Date.now()
    await prisma.$connect()
    const latency = Date.now() - start

    console.log(`✅ Successfully connected to PostgreSQL in ${latency}ms`)

    // Query database version
    const versionResult = await prisma.$queryRaw<Array<{ version: string }>>`SELECT version();`
    console.log(`📋 PostgreSQL Version: ${versionResult[0]?.version?.split(' on ')[0] || 'Unknown'}`)

    // Query existing tables in public schema
    const tables = await prisma.$queryRaw<Array<{ table_name: string }>>`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `

    console.log(`📊 Existing tables in 'public' schema (${tables.length}):`)
    if (tables.length === 0) {
      console.log('   (No tables found. Ready for initial migration: `npm run db:migrate` or `npx prisma migrate deploy`)')
    } else {
      tables.forEach((t) => console.log(`   - ${t.table_name}`))
    }

    // Check if _prisma_migrations table exists
    const hasMigrationsTable = tables.some((t) => t.table_name === '_prisma_migrations')
    if (hasMigrationsTable) {
      const appliedMigrations = await prisma.$queryRaw<Array<{ migration_name: string; finished_at: Date }>>`
        SELECT migration_name, finished_at 
        FROM _prisma_migrations 
        ORDER BY finished_at ASC;
      `
      console.log(`\n📑 Applied Migrations (${appliedMigrations.length}):`)
      appliedMigrations.forEach((m) => console.log(`   - ${m.migration_name} (applied: ${m.finished_at})`))
    } else {
      console.log('\n⚠️  Prisma migrations table (_prisma_migrations) does not exist yet.')
    }

    console.log('--------------------------------------------------')
    console.log('✅ Connection test completed successfully.')
    await prisma.$disconnect()
    process.exit(0)
  } catch (err: any) {
    console.error('\n❌ Failed to connect to PostgreSQL:')
    console.error(`   Message: ${err.message || err}`)
    if (err.code) {
      console.error(`   Prisma Error Code: ${err.code}`)
    }
    console.log('--------------------------------------------------')
    await prisma.$disconnect()
    process.exit(1)
  }
}

testConnection()
