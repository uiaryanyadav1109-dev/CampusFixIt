import { z } from 'zod'
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES, MAX_REPORT_IMAGES } from '@/lib/file-validation'
import { MediaKindEnum, PriorityEnum, ReportStatusEnum } from './enums'

export const createReportSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  building: z.string().min(1, 'Building is required'),
  floor: z.string().min(1, 'Floor is required'),
  room: z.string().min(1, 'Room is required'),
  locationDirections: z.string().max(200).optional().nullable(),
  description: z.string().min(10, 'Description must be at least 10 characters').max(1000, 'Description cannot exceed 1000 characters'),
  priority: z.enum(['NORMAL', 'HIGH', 'CRITICAL']).default('NORMAL'),
  mediaKeys: z.array(z.string()).max(MAX_REPORT_IMAGES, `Maximum ${MAX_REPORT_IMAGES} photographs allowed`).default([]),
})

export type CreateReportInput = z.infer<typeof createReportSchema>

export const addCommentSchema = z.object({
  body: z.string().min(1, 'Comment cannot be empty').max(1000, 'Comment cannot exceed 1000 characters').trim(),
  isInternal: z.boolean().default(false),
})

export type AddCommentInput = z.infer<typeof addCommentSchema>

export const uploadSignSchema = z.object({
  filename: z.string().min(1, 'Filename is required').trim(),
  mimeType: z.string().refine(
    (type) => (ALLOWED_MIME_TYPES as readonly string[]).includes(type.toLowerCase()),
    { message: 'Only JPEG, PNG and WebP files are accepted' }
  ),
  sizeBytes: z.number().positive().max(MAX_FILE_SIZE_BYTES, 'File exceeds the 5 MB limit'),
})

export type UploadSignInput = z.infer<typeof uploadSignSchema>

export const transitionReportSchema = z.object({
  toStatus: ReportStatusEnum,
  note: z.string().max(1000).optional(),
  assigneeId: z.string().min(1).optional(),
  priority: PriorityEnum.optional(),
})

export type TransitionReportInput = z.infer<typeof transitionReportSchema>

export const attachMediaSchema = z.object({
  key: z.string().min(1, 'Storage key is required'),
  kind: MediaKindEnum.default('AFTER'),
  mimeType: z.string().default('image/jpeg'),
  sizeBytes: z.number().int().positive().default(1024),
})

export type AttachMediaInput = z.infer<typeof attachMediaSchema>

