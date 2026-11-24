/**
 * scripts/db-check.ts
 *
 * Non-destructive database connectivity and health diagnostic script.
 * Usage: npx tsx scripts/db-check.ts
 */

import { db } from '../src/lib/db'
import { env } from '../src/lib/env'

async function checkDatabase() {
  console.log('🔍 Testing database connection...')
  console.log(`   Target URL: ${env.DATABASE_URL.replace(/:[^:@]+@/, ':****@')}`)

  try {
    const startTime = Date.now()
    const result = await db.$queryRaw<Array<{ connected: number; database: string; version: string }>>`
      SELECT 1 as connected, current_database() as database, version() as version
    `
    const duration = Date.now() - startTime

    console.log(`✅ Successfully connected to PostgreSQL in ${duration}ms!`)
    if (result && result.length > 0) {
      console.log(`   Database Name : ${result[0].database}`)
      console.log(`   Server Version: ${result[0].version.split(' on ')[0]}`)
    }

    // Inspect table counts
    const [deptCount, userCount, locCount, catCount, repCount] = await Promise.all([
      db.department.count(),
      db.user.count(),
      db.location.count(),
      db.category.count(),
      db.report.count(),
    ])

    console.log('\n📊 Database Row Summary:')
    console.log(`   Departments: ${deptCount}`)
    console.log(`   Users      : ${userCount}`)
    console.log(`   Locations  : ${locCount}`)
    console.log(`   Categories : ${catCount}`)
    console.log(`   Reports    : ${repCount}`)

    await db.$disconnect()
    process.exit(0)
  } catch (error: unknown) {
    console.error('\n❌ Database connection check failed!')
    if (error && typeof error === 'object' && 'code' in error) {
      const prismaErr = error as { code: string; message: string }
      console.error(`   Prisma Error Code: ${prismaErr.code}`)
      if (prismaErr.code === 'P1001') {
        console.error('   Reason: Database server is unreachable. Check that PostgreSQL is running and port 5432 is accessible.')
      } else if (prismaErr.code === 'P1000') {
        console.error('   Reason: Authentication failed. Verify username and password in DATABASE_URL.')
      } else if (prismaErr.code === 'P1003') {
        console.error('   Reason: Database does not exist on the server.')
      } else {
        console.error(`   Message: ${prismaErr.message}`)
      }
    } else {
      console.error('   Error:', error)
    }

    await db.$disconnect()
    process.exit(1)
  }
}

checkDatabase()
