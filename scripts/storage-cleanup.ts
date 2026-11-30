import { PrismaClient } from '@prisma/client'
import { listLocalFiles, deleteLocalFile } from '../src/lib/storage'
import * as dotenv from 'dotenv'

dotenv.config()

async function cleanOrphanedFiles() {
  const isDelete = process.argv.includes('--delete')
  console.log('🧹 Starting Storage Orphan Detection & Cleanup...')
  console.log(`📌 Mode: ${isDelete ? 'LIVE PURGE (--delete)' : 'DRY RUN (pass --delete to purge)'}`)
  console.log('--------------------------------------------------')

  const prisma = new PrismaClient()
  await prisma.$connect()

  // 1. Fetch all referenced keys in database (including active/submitted drafts)
  const [reportMedia, postAttachments, draftAttachments] = await Promise.all([
    prisma.reportMedia.findMany({ select: { key: true } }),
    prisma.postAttachment.findMany({ select: { key: true } }),
    prisma.draftAttachment.findMany({ select: { key: true } }),
  ])

  const referencedKeys = new Set<string>([
    ...reportMedia.map((m) => m.key),
    ...postAttachments.map((a) => a.key),
    ...draftAttachments.map((d) => d.key),
  ])

  console.log(`📊 Active references in PostgreSQL: ${referencedKeys.size} records`)

  // 2. Scan physical files in local storage
  const physicalFiles = listLocalFiles()
  console.log(`📁 Physical files found in storage: ${physicalFiles.length} files`)

  const now = Date.now()
  const RETENTION_MS = 24 * 60 * 60 * 1000 // 24 hours grace period for in-flight submissions

  let orphanedCount = 0
  let orphanedBytes = 0

  for (const file of physicalFiles) {
    const isReferenced = referencedKeys.has(file.key)
    const ageMs = now - file.createdAt.getTime()

    if (!isReferenced && ageMs > RETENTION_MS) {
      orphanedCount++
      orphanedBytes += file.size
      const ageHours = (ageMs / 3600000).toFixed(1)
      console.log(`   ⚠️  Orphaned: ${file.key} (${(file.size / 1024).toFixed(1)} KB, age: ${ageHours}h)`)

      if (isDelete) {
        deleteLocalFile(file.key)
        console.log(`      ↳ Purged from disk.`)
      }
    }
  }

  console.log('--------------------------------------------------')
  console.log(`Summary: Found ${orphanedCount} orphaned file(s) occupying ${(orphanedBytes / (1024 * 1024)).toFixed(2)} MB.`)
  if (!isDelete && orphanedCount > 0) {
    console.log('💡 Tip: Run `npx tsx scripts/storage-cleanup.ts --delete` to safely remove orphaned files.')
  }
  console.log('✅ Cleanup check finished.')

  await prisma.$disconnect()
  process.exit(0)
}

cleanOrphanedFiles().catch((err) => {
  console.error('❌ Error during cleanup:', err)
  process.exit(1)
})
