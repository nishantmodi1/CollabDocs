import mongoose, { Document, Schema } from "mongoose";

export interface IDocument extends Document {
  title: string // filename shown in UI
  content: string // plain text content (extracted from .docx)
  owner: mongoose.Types.ObjectId //user who uploaded
  collaborators: mongoose.Types.ObjectId[] // other users with access
  roomId: string // unique ID used for socket room
  fileSize: number // in bytes
  createdAt: Date
  updatedAt: Date
}

const DocumentSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true
    },
    content: {
      type: String,
      default: '' // starts empty, filled after .docx parsing
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User', // reference to User model
      required: true
    },
    collaborators: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    roomId: {
      type: String,
      required: true,
      unique: true   // each doc has its own unique room
    },
    fileSize: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
)

export default mongoose.model<IDocument>('Document', DocumentSchema)