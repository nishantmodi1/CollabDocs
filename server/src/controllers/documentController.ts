import { Response } from 'express';
import { AuthRequest } from "../middleware/auth"
import mammoth from 'mammoth';
import { v4 as uuidv4 } from 'uuid'
import DocModel from '../models/Documents'
import User from '../models/User';

// ── Upload Document ────────────────────────────────────────
// POST /api/docs/upload
export const uploadDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // multer puts the file in req.file
    if(!req.file){
      res.status(400).json({ message: 'No file uploaded' })
      return
    }

    // Extract plain text from .docx buffer using mammoth
    // mammoth converts Word document XML into readable text
    const result = await mammoth.extractRawText({ buffer: req.file.buffer })
    const content = result.value // plain text content

    // Create a unique room ID for this document
    // This is used by Socket.io so all editors join the same "room"
    const roomId = uuidv4()

    // Save document metadata + content to MongoDB
    const doc = await DocModel.create({
      title: req.file.originalname.replace(/\.(doc|docx)$/, ''),  // remove extension
      content,
      owner: req.userId,
      roomId,
      fileSize: req.file.size,
    })
    res.status(201).json({
      success: true,
      document: {
        id: doc._id,
        title: doc.title,
        roomId: doc.roomId,
        fileSize: doc.fileSize,
        createdAt: doc.createdAt,
      },
    })
  } catch (error) {
    console.error('Upload error:', error)
    res.status(500).json({ message: 'Upload failed', error })
  }
}

// ── Get All Documents (for current user) ──────────────────
// GET /api/docs
export const getDocuments = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Find docs where user is owner OR a collaborator
    const docs = await DocModel.find({
      $or: [
        { owner: req.userId }, // docs you uploaded
        { collaborators: req.userId }, // docs you were invited to
      ]
    })
    .select('-content')    // don't return content in list — too heavy
    .sort({ updatedAt: -1 })  // most recently updated first
    .populate('owner', 'name email')  // include owner name/email
    .populate('collaborators', 'name email') // include collaborator details

    res.status(200).json({ success: true, documents: docs })
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch documents', error })
  }
}


// ── Get Single Document ────────────────────────────────────
// GET /api/docs/:id
export const getDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const doc = await DocModel.findById(req.params.id)
      .populate('owner', 'name email')
      .populate('collaborators', 'name email')

    if (!doc) {
      res.status(404).json({ message: 'Document not found' })
      return
    }

    // Check if user has access (owner or collaborator)
    // Check access — must be owner OR collaborator
    const isOwner = doc.owner._id.toString() === req.userId
    const isCollaborator = doc.collaborators.map((c: any) => c._id.toString())
    .includes(req.userId!)

    if(!isOwner && !isCollaborator) {
      res.status(403).json({message:'Access denied'})
      return
    }
    // const hasAccess =
    //   doc.owner._id.toString() === req.userId ||
    //   doc.collaborators.map(c => c.toString()).includes(req.userId!)

    // if (!hasAccess) {
    //   res.status(403).json({ message: 'Access denied' })
    //   return
    // }

    // Tell frontend what role this user has
    // Used to enable/disable edit features
    const role = isOwner ? 'owner' : 'collaborator'

    res.status(200).json({ success: true, document: doc, role })
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch document', error })
  }
}

// ── Save Document Content ──────────────────────────────────
// PUT /api/docs/:id
// Called periodically to persist the latest content to MongoDB
export const saveDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { content } = req.body

    const doc = await DocModel.findByIdAndUpdate(
      req.params.id,
      { content },
      { new: true }    // return updated document
    )

    if (!doc) {
      res.status(404).json({ message: 'Document not found' })
      return
    }

    res.status(200).json({ success: true, document: doc })
  } catch (error) {
    res.status(500).json({ message: 'Save failed', error })
  }
}

// ── Delete Document ────────────────────────────────────────
// DELETE /api/docs/:id
export const deleteDocument = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const doc = await DocModel.findById(req.params.id)

    if (!doc) {
      res.status(404).json({ message: 'Document not found' })
      return
    }

    // Only owner can delete — collaborators cannot
    if (doc.owner.toString() !== req.userId) {
      res.status(403).json({ message: 'Only the owner can delete this document' })
      return
    }

    await doc.deleteOne()
    res.status(200).json({ success: true, message: 'Document deleted' })
  } catch (error) {
    res.status(500).json({ message: 'Delete failed', error })
  }
}

// ── Invite Collaborator ────────────────────────────────────
// POST /api/docs/:id/invite
// Only owner can invite
export const inviteCollaboraor = async (req: AuthRequest, res: Response) : Promise<void> => {
  try {
    const { email } = req.body

    // find the document
    const doc=await DocModel.findById(req.params.id)
    if(!doc){
      res.status(404).json({ message: 'document not found'})
      return
    }

    // Only owner can invite people
    if(doc.owner.toString() !== req.userId) {
      res.status(403).json({ message: 'Only the owner can invite collaborators' })
      return
    }

    //can't invite yourself
    if(email === req.userId){
      res.status(400).json({ message: 'You are already the owner' })
      return
    }

    // Find the user being invited by their email
    const invitedUser = await User.findOne({ email })
    if(!invitedUser){
      res.status(404).json({ message: 'No user found with this email' })
      return
    }

    // check if already a collaborator
    if(doc.collaborators.map(c=> c.toString()).includes(invitedUser._id.toString())){
      res.status(400).json({ message: 'User is already a collaborator'})
      return
    }

    // Add to collaborators using $addToSet (prevents duplicates)
    const updatedDoc = await DocModel.findByIdAndUpdate(
      req.params.id,
      { $addToSet: {collaborators: invitedUser._id}},
      {new: true}
    ).populate('owner', 'name email')
    .populate('collaborators', 'name email')

    res.status(200).json({
      success: true,
      message: `${invitedUser.name} added as collaborator`,
      document: updatedDoc
    })
  } catch (error) {
    res.status(500).json({ message: 'invite fail', error})
  }
}

// ── Remove Collaborator ────────────────────────────────────
// DELETE /api/docs/:id/collaborator/:userId
// Only owner can remove
export const RemoveCollaborator = async(req:AuthRequest, res: Response): Promise<void> => {
  try {
    const doc = await DocModel.findById(req.params.id)
    if(!doc){
      res.status(404).json({message: 'Document not found' })
      return
    }

    if(doc.owner.toString() !== req.userId) {
      res.status(403).json({ message: 'Only the owner can remove the collaborator'})
      return
    }

    //$pull - remove from array
    const updatedDoc = await DocModel.findByIdAndUpdate(
      req.params.id,
      {$pull: {collaborators: req.params.id}},
      {new:true}
    ).populate('owner', 'name email')
    .populate('collaborators', 'name email')

    res.status(200).json({success:true, document: updatedDoc})
  } catch (error) {
    res.status(500).json({ message: 'Remove Failed', error})
  }
}