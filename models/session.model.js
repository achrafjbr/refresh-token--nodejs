import mongoose, { mongo } from "mongoose";

const sessionSchema = new mongoose.Schema({
  expiresAt: {
    type: Date,
    required: true,
  },
  revokedAt: {
    type: Date,
    default: null,
  },
  tokenHash: {
    type: String,
    required: true,
  },
  familyId: mongoose.Types.ObjectId,
  userId: {
    type: mongoose.Types.ObjectId,
    ref: "User",
  },
});

const SessionModel = new mongoose.model("Session", sessionSchema);
export default SessionModel;
