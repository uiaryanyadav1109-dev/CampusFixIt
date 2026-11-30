import { PrismaClient, type Role, type Priority, type ReportStatus } from '@prisma/client'
import * as dotenv from 'dotenv'

dotenv.config()

async function verifyPersistence() {
  console.log('🧪 Starting Live Database Persistence Verification...')
  console.log('==================================================')

  // Step 1: Connect fresh client
  let prisma = new PrismaClient()
  await prisma.$connect()

  // 1. Fetch or create a test reporter user
  const testEmail = 'persistence.test@college.edu'
  const user = await prisma.user.upsert({
    where: { email: testEmail },
    update: {},
    create: {
      name: 'Integration Test Reporter',
      email: testEmail,
      role: 'REPORTER' as Role,
    },
  })
  console.log(`👤 1. Verified Reporter User: ${user.name} (${user.id})`)

  // 2. Fetch master category and location
  const category = await prisma.category.findFirst({ where: { name: 'Electrical' } })
  const location = await prisma.location.findFirst({ where: { building: 'Academic Block A' } })
  const department = await prisma.department.findFirst({ where: { name: 'Electrical & Maintenance' } })

  if (!category || !location || !department) {
    throw new Error('Master data (category/location/department) missing in live database!')
  }
  console.log(`🏛️  2. Loaded Institutional Master Data: Category="${category.name}", Location="${location.building} ${location.room}"`)

  // 3. Create a genuine Report record in PostgreSQL
  const testTicketNo = `CPD-TEST-${Date.now().toString().slice(-5)}`
  const createdReport = await prisma.report.create({
    data: {
      ticketNo: testTicketNo,
      reporterId: user.id,
      categoryId: category.id,
      locationId: location.id,
      departmentId: department.id,
      description: 'Automated database integration test report: Broken ceiling light fixture.',
      priority: 'HIGH' as Priority,
      status: 'SUBMITTED' as ReportStatus,
    },
  })
  console.log(`📝 3. Created Report in PostgreSQL: Ticket #${createdReport.ticketNo} (ID: ${createdReport.id})`)

  // 4. Create initial StatusHistory
  await prisma.statusHistory.create({
    data: {
      reportId: createdReport.id,
      fromStatus: null,
      toStatus: 'SUBMITTED',
      changedById: user.id,
      note: 'Initial report submission for persistence verification.',
    },
  })
  console.log('📜 4. Created Initial StatusHistory row in PostgreSQL')

  // Step 2 & 3: Simulate application restart by completely disconnecting and creating a brand new client
  console.log('🔄 5. Disconnecting client to simulate application restart...')
  await prisma.$disconnect()

  prisma = new PrismaClient()
  await prisma.$connect()

  const fetchedReport = await prisma.report.findUnique({
    where: { id: createdReport.id },
    include: {
      history: true,
      category: true,
      location: true,
    },
  })

  if (!fetchedReport) {
    throw new Error(`Report ${createdReport.id} did not persist after client restart!`)
  }
  console.log(`✅ 6. Verified Report persisted in PostgreSQL across restart! (Status: ${fetchedReport.status})`)

  // Step 4 & 5: Update status and verify status history persistence
  const updatedReport = await prisma.report.update({
    where: { id: createdReport.id },
    data: { status: 'VERIFIED' as ReportStatus },
  })

  await prisma.statusHistory.create({
    data: {
      reportId: createdReport.id,
      fromStatus: 'SUBMITTED',
      toStatus: 'VERIFIED',
      changedById: user.id,
      note: 'Verified by department admin in automated test.',
    },
  })

  const historyEntries = await prisma.statusHistory.findMany({
    where: { reportId: createdReport.id },
    orderBy: { createdAt: 'asc' },
  })

  if (historyEntries.length < 2) {
    throw new Error('StatusHistory did not record the status transition!')
  }
  console.log(`✅ 7. Status updated to ${updatedReport.status} and verified ${historyEntries.length} StatusHistory records persisted.`)

  // Step 6, 7 & 8: Create a community post and comment, restart client, and verify persistence
  const communityPost = await prisma.communityPost.create({
    data: {
      authorId: user.id,
      title: 'Database Persistence Verification Discussion',
      description: 'Verifying real PostgreSQL storage for community discussions and comments.',
      category: 'Electrical Issues',
      building: 'Academic Block A',
      locationDetails: 'Room A-101',
      status: 'ACTIVE',
    },
  })

  const postComment = await prisma.postComment.create({
    data: {
      postId: communityPost.id,
      authorId: user.id,
      body: 'Persistence test comment confirming foreign key relational integrity.',
      status: 'ACTIVE',
    },
  })
  console.log(`💬 8. Created CommunityPost (${communityPost.id}) and PostComment (${postComment.id})`)

  // Restart client again
  console.log('🔄 9. Disconnecting client again...')
  await prisma.$disconnect()

  prisma = new PrismaClient()
  await prisma.$connect()

  const persistedPost = await prisma.communityPost.findUnique({
    where: { id: communityPost.id },
    include: {
      comments: true,
      author: { select: { name: true, email: true } },
    },
  })

  if (!persistedPost || persistedPost.comments.length === 0) {
    throw new Error('Community post or comments did not persist across client restart!')
  }

  console.log(`✅ 10. Community Discussion & ${persistedPost.comments.length} Comment(s) verified persistent in PostgreSQL!`)

  // Clean up test records
  console.log('🧹 11. Cleaning up verification test records...')
  await prisma.postComment.deleteMany({ where: { postId: communityPost.id } })
  await prisma.communityPost.delete({ where: { id: communityPost.id } })
  await prisma.statusHistory.deleteMany({ where: { reportId: createdReport.id } })
  await prisma.report.delete({ where: { id: createdReport.id } })
  await prisma.user.delete({ where: { id: user.id } })
  console.log('✨ 12. Cleanup complete.')

  console.log('==================================================')
  console.log('🎉 ALL DATABASE PERSISTENCE TESTS PASSED (100% SUCCESS)!')
  await prisma.$disconnect()
  process.exit(0)
}

verifyPersistence().catch((err) => {
  console.error('\n❌ Persistence test failed:', err)
  process.exit(1)
})
