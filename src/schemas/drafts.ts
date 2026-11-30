import { z } from "zod"
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES, MAX_REPORT_IMAGES } from "@/lib/file-validation"

export const draftAttachmentInputSchema = z.object({
  key: z.string().min(1),
  filename: z.string().min(1).max(200),
  mimeType: z.string().refine(
    (t) => (ALLOWED_MIME_TYPES as readonly string[]).includes(t.toLowerCase()),
    { message: "Only JPEG, PNG, and WebP images are supported" }
  ),
  sizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
})

export const upsertDraftSchema = z.object({
  title: z.string().max(150).optional().nullable(),
  description: z.string().max(1000).optional().nullable(),
  categoryId: z.string().max(100).optional().nullable(),
  categoryName: z.string().max(100).optional().nullable(),
  building: z.string().max(120).optional().nullable(),
  floor: z.string().max(80).optional().nullable(),
  room: z.string().max(80).optional().nullable(),
  locationDirections: z.string().max(200).optional().nullable(),
  facilityDetails: z.string().max(200).optional().nullable(),
  priority: z.enum(["NORMAL", "HIGH", "CRITICAL"]).optional(),
  currentStep: z.number().int().min(1).max(4).optional(),
  duplicateWarningReviewed: z.boolean().optional(),
  expectedVersion: z.number().int().positive().optional(),
  attachments: z.array(draftAttachmentInputSchema).max(MAX_REPORT_IMAGES).optional(),
})

export type UpsertDraftInput = z.infer<typeof upsertDraftSchema>
