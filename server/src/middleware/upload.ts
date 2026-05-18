import multer from "multer";
import path from "node:path";

// Store file in memory (buffer) — we don't save to disk,
// we extract content and save to MongoDB instead

const storage = multer.memoryStorage()

const fileFilter = (
  req: Express.Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowedExtension = ['.doc', '.docx']
  const ext = path.extname(file.originalname).toLowerCase()

  if(allowedExtension.includes(ext)) {
    cb(null, true) // ✅ accept file
  }else{
    cb(new Error('Only .doc and .docx files are allowed'))
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10*1024*1024 // 10MB
  }
})