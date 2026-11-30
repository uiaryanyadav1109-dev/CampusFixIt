/**
 * scripts/verify-s3-storage.ts
 * Verifies S3-compatible cloud object storage integration with Neon using standard AWS SigV4 signed URLs.
 * Uses zero external SDK dependencies (native Node.js crypto + fetch).
 */
import 'dotenv/config'
import { getSignedUploadUrl, getSignedDownloadUrl } from '../src/lib/storage'

async function main() {
  console.log('--- Verifying Neon S3 Object Storage Integration ---')

  const endpoint = process.env.STORAGE_ENDPOINT || process.env.AWS_ENDPOINT_URL_S3
  const bucket = process.env.STORAGE_BUCKET || 'assets'
  const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID
  const region = process.env.STORAGE_REGION || process.env.AWS_REGION || 'ap-southeast-1'

  console.log(`Endpoint:   ${endpoint}`)
  console.log(`Bucket:     ${bucket}`)
  console.log(`Region:     ${region}`)
  console.log(`Access Key: ${accessKeyId ? accessKeyId.slice(0, 8) + '...' : 'MISSING'}`)

  if (!endpoint || !accessKeyId) {
    throw new Error('Missing storage environment variables!')
  }

  const testKey = `test-verifications/test-upload-${Date.now()}.txt`
  const testContent = `CampusFixIt Neon Storage Verification at ${new Date().toISOString()}`

  console.log(`\n1. Generating SigV4 presigned upload URL for key '${testKey}'...`)
  const signUploadRes = await getSignedUploadUrl(testKey, 'text/plain')
  console.log(`   ✓ Upload URL: ${signUploadRes.uploadUrl.slice(0, 90)}...`)
  console.log(`   ✓ Expires in: ${signUploadRes.expiresIn} seconds`)

  console.log('\n2. Testing client PUT upload via presigned URL to Neon S3 storage...')
  const putRes = await fetch(signUploadRes.uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': 'text/plain',
    },
    body: testContent,
  })

  if (!putRes.ok) {
    const errorBody = await putRes.text()
    console.error(`Upload error response: ${errorBody}`)
    throw new Error(`Failed to upload to S3 presigned URL: ${putRes.status} ${putRes.statusText}`)
  }
  console.log('   ✓ Cloud PUT upload succeeded (HTTP 200/201)!')

  console.log('\n3. Generating SigV4 presigned download URL...')
  const downloadUrl = await getSignedDownloadUrl(testKey)
  console.log(`   ✓ Download URL: ${downloadUrl.slice(0, 90)}...`)

  console.log('\n4. Fetching uploaded content via presigned download URL...')
  const getRes = await fetch(downloadUrl)
  if (!getRes.ok) {
    throw new Error(`Failed to download via presigned URL: ${getRes.status} ${getRes.statusText}`)
  }
  const fetchedText = await getRes.text()
  if (fetchedText !== testContent) {
    throw new Error(`Content mismatch! Expected "${testContent}", got "${fetchedText}"`)
  }
  console.log(`   ✓ Content verified successfully: "${fetchedText}"`)

  console.log('\n=== ALL S3/NEON OBJECT STORAGE TESTS PASSED SUCCESSFULLY! ===\n')
}

main().catch((err) => {
  console.error('\n❌ Neon S3 Verification Failed:', err)
  process.exit(1)
})
