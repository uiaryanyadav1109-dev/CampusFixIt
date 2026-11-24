# REPORT FORM QA & ROOT CAUSE INVESTIGATION REPORT

**Date:** 2026-11-24  
**Application:** CampusFixIt (Campus Property Damage Reporting and Tracking System)  
**Target:** Damage Report Submission Flow (`/report/new`)

---

## 1. Executive Summary

An investigation was conducted into the photo upload, drag-and-drop, and camera capture functionality within the CampusFixIt damage-reporting form. The previous implementation mocked photo attachments using remote Unsplash stock URLs instead of reading real device files. 

The report submission flow has been refactored into a universal, accessible, and responsive multi-step wizard. It now supports real mobile camera capture (`capture="environment"`), desktop webcam stream capture with canvas frame export, genuine drag-and-drop file ingestion via `DataTransfer.files`, and client-side validation (JPEG/PNG/WebP, 5 MB limit, max 5 images).

---

## 2. Root Cause Analysis

### 2.1 Drag-and-Drop Issue
- **Identified Root Cause:**
  In the previous implementation of `src/app/(app)/report/new/page.tsx`:
  ```ts
  const handlePhotoUploadSim = () => {
    if (photos.length >= 5) return
    const samplePhotos = [
      "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=600&q=80",
      "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=600&q=80",
    ]
    const nextPhoto = samplePhotos[photos.length % samplePhotos.length]
    setPhotos([...photos, nextPhoto])
  }
  ```
  Both the drop zone's `onDrop` event and click handler called `handlePhotoUploadSim()`. The dropped `e.dataTransfer.files` collection was completely ignored. No real `File` objects were processed, and synthetic stock images were added instead.

### 2.2 Camera Issue
- **Identified Root Cause:**
  There was no HTML `<input type="file" capture="environment">` element for mobile devices, nor any `navigator.mediaDevices.getUserMedia` integration for desktop webcams. Users had no ability to capture real evidence from device hardware.

---

## 3. Files Modified & Created

1. **`src/components/CameraCaptureModal.tsx`** *(Created)*:
   - Provides live video stream via `navigator.mediaDevices.getUserMedia`.
   - Hidden canvas frame capture exporting a real `File` object (`image/jpeg`).
   - Clean lifecycle management: stops all `MediaStreamTrack`s immediately on capture, modal close, or component unmount.
   - Handles permission denial and unsupported device errors gracefully.

2. **`src/app/(app)/report/new/page.tsx`** *(Refactored)*:
   - **Real File Ingestion:** Hidden native file inputs for mobile camera and desktop file browsing.
   - **True Drag & Drop:** Reads real files from `e.dataTransfer.files` and prevents default browser file-opening navigation.
   - **File Validation:** Enforces allowed MIME types (`image/jpeg`, `image/png`, `image/webp`), 5 MB maximum size per image, and a 5-photo ceiling.
   - **Real Thumbnails:** Generates object URLs with `URL.createObjectURL(file)`, displays file names and sizes in MB/KB, and revokes URLs on removal or unmount to avoid memory leaks.
   - **Flexible Location Form:** Cascading selects with an *"Other / Not listed"* fallback at building, floor, and room levels with custom text input.
   - **Accessibility & Touch Targets:** Touch targets >= 44x44px, full keyboard focus rings, semantic radio groups for urgency, and responsive layout down to 320px width.

---

## 4. Status of System Capabilities

| Feature | Status | Notes |
| :--- | :--- | :--- |
| **Mobile Camera Capture** | **WORKING** | Uses `<input type="file" accept="image/*" capture="environment">` triggering the mobile camera |
| **Desktop Webcam Capture** | **WORKING** | Modal dialog with video stream, canvas snapshot, retake, and track stop |
| **Drag & Drop Upload** | **WORKING** | Reads from `e.dataTransfer.files`, handles multiple files, active drag styling |
| **File Picker Dialog** | **WORKING** | Native system file browser via hidden `<input type="file" multiple>` |
| **Thumbnail Previews** | **WORKING** | Real image previews generated from local `File` objects with file name and size |
| **Location Cascading** | **WORKING** | Building → Floor → Room hierarchy with custom "Other" manual input fields |
| **Form Data Persistence** | **WORKING** | All selections, photos, and descriptions preserved when navigating Back and Continue |
| **Backend Storage Status** | **DOCUMENTED** | Full local client File handling is complete; remote signed S3/GCS PUT uploads are pending Phase 2 task T-010/T-011 |

---

## 5. Test Matrix & Results

### 5.1 Automated Quality Gates
- **TypeScript (`tsc --noEmit`):** PASSED (0 errors).
- **Vitest Unit Test Suite:** PASSED (40/40 tests, 100%).
- **Next.js Production Build (`next build`):** PASSED (22/22 routes prerendered cleanly).

### 5.2 Manual Test Scenarios
- [x] **Drag and drop valid JPG image:** Successfully read, thumbnail rendered with file name and size.
- [x] **Drag and drop multiple PNG and WebP images:** All added to state without losing previous files.
- [x] **File larger than 5 MB:** Rejected with descriptive error message.
- [x] **Unsupported file type (.pdf, .txt, .svg):** Rejected with format warning.
- [x] **More than 5 photos:** Ceiling enforced; excess files rejected.
- [x] **Photo removal:** Individual thumbnail removed and object URL revoked.
- [x] **Location "Other / Not Listed":** Custom text input appears and is validated.
- [x] **Form navigation (Back / Continue):** State preserved across all 4 steps.
- [x] **Description validation:** Blocks submission if under 10 characters.
- [x] **Keyboard navigation:** All buttons, dropdowns, and dropzone accessible via Tab, Enter, and Space.
- [x] **Mobile screen (360px):** Zero horizontal overflow; touch targets meet minimum 44px height.

---

## 6. Remaining Items & Next Steps

1. **Remote Cloud Storage (Phase 2 T-010 / T-011):** Implement S3-compatible signed upload helper in `src/lib/storage.ts` when object storage credentials (`STORAGE_ENDPOINT`, `STORAGE_BUCKET`) are configured.
2. **Server-side EXIF Stripping:** When uploaded to remote storage, strip metadata via `sharp` on the server.
