import { Hono } from "hono";
import { UPLOADS_DIR, MAX_FILE_SIZE_MB } from "../constants";
import { mkdir, writeFile } from "fs/promises";
import { join } from "path";

const upload = new Hono();

// Allowed file extensions
const ALLOWED_EXTENSIONS = [".h5ad", ".csv", ".txt", ".fasta", ".fa", ".fna"];

const isAllowedExtension = (filename: string): boolean => {
  const ext = filename.toLowerCase().slice(filename.lastIndexOf("."));
  return ALLOWED_EXTENSIONS.includes(ext);
};

upload.post("/:jobId", async (c) => {
  const jobId = c.req.param("jobId");

  if (!jobId) {
    return c.json({ error: "Job ID required" }, 400);
  }

  try {
    const formData = await c.req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return c.json({ error: "No file provided" }, 400);
    }

    // Validate file extension
    if (!isAllowedExtension(file.name)) {
      return c.json(
        {
          error: `Invalid file type. Allowed: ${ALLOWED_EXTENSIONS.join(", ")}`,
        },
        400,
      );
    }

    // Validate file size
    const maxSizeBytes = MAX_FILE_SIZE_MB * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return c.json(
        {
          error: `File too large. Maximum size: ${MAX_FILE_SIZE_MB}MB`,
        },
        400,
      );
    }

    // Create job-specific upload directory
    const jobUploadDir = join(UPLOADS_DIR, jobId);
    await mkdir(jobUploadDir, { recursive: true });

    // Write file to disk
    const filePath = join(jobUploadDir, file.name);
    const arrayBuffer = await file.arrayBuffer();
    await writeFile(filePath, Buffer.from(arrayBuffer));

    console.log(`File uploaded: ${filePath} (${file.size} bytes)`);

    return c.json({
      success: true,
      fileName: file.name,
      filePath,
      size: file.size,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return c.json({ error: "Upload failed" }, 500);
  }
});

export default upload;
