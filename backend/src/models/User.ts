import { Schema, model, HydratedDocument } from "mongoose";
import { USER_ROLES, UserRole } from "../constants/enums";

export interface IUser {
  name: string;
  email: string;
  role: UserRole;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    role: {
      type: String,
      required: [true, "Role is required"],
      enum: {
        values: USER_ROLES,
        message: "Role must be one of: Admin, Support, User",
      },
    },
  },
  {
    timestamps: true,
  },
);

userSchema.index({ email: 1 }, { unique: true });

const User = model<IUser>("User", userSchema);

export default User;
