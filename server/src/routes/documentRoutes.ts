import { Router } from "express";
import { protect } from "../middleware/auth";
import { upload } from "../middleware/upload";
import { deleteDocument, getDocument, getDocuments, inviteCollaboraor, RemoveCollaborator, saveDocument, uploadDocument } from "../controllers/documentController";

// app._router.stack.forEach((r: any) => {
//   if (r.route) {
//     console.log(r.route.path)
//   } else if (r.handle?.stack) {
//     r.handle.stack.forEach((s: any) => {
//       if (s.route) console.log(s.route.path)
//     })
//   }
// })

const documentRouter = Router()

// All document routes require authentication
documentRouter.use(protect)

documentRouter.post('/upload', upload.single('file'), uploadDocument)  // 'file' = form field name
documentRouter.get('/', getDocuments)
documentRouter.get('/:id', getDocument)
documentRouter.put('/:id', saveDocument)
documentRouter.delete('/:id', deleteDocument)

// ── Collaboration routes ──────────────────────────────────
documentRouter.post('/:id/invite', inviteCollaboraor)
documentRouter.delete('/:id/collaborator/:userId', RemoveCollaborator)

export default documentRouter
