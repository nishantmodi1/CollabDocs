import bcrypt from "bcryptjs";
import mongoose, { Document, Schema } from "mongoose";

export interface IUser extends Document {
  name:string
  email:string
  password:string
  refreshToken?:string
  createdAt: Date
  comparePassword: (candidatePassword: string) => Promise<boolean>
}

const UserSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Name is Required"],
      trim: true
    },
    email:{
      type: String,
      required: [true, "email is required"],
      unique: true,
      lowercase: true,
      trim: true
    },
    password:{
      type: 'String',
      required: [true, 'Password is required'],
      minlength: 4,
      select: false // never return password in queries
    },
    refreshToken:{
      type: 'String',
      select: false,
    }
  },
  { timestamps: true }
)

// hash password before saving
UserSchema.pre('save', async function () {
  if(!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password as string, salt)
})

// method to compare password
UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password)
}

export default mongoose.model<IUser>('User', UserSchema)