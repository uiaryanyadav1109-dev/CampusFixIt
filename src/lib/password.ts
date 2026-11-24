import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt)

/**
 * Hashes a plain-text password using scrypt with a random 16-byte salt.
 * Returns salt:hash format.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex')
  const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer
  return `${salt}:${derivedKey.toString('hex')}`
}

/**
 * Constant-time comparison between input password and stored hash.
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!password || !storedHash) return false
  const [salt, key] = storedHash.split(':')
  if (!salt || !key) return false

  try {
    const keyBuffer = Buffer.from(key, 'hex')
    const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer
    if (keyBuffer.length !== derivedKey.length) return false
    return timingSafeEqual(keyBuffer, derivedKey)
  } catch {
    return false
  }
}
