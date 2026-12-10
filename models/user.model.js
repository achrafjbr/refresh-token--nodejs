import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "name is missing!"],
      trim: true,
      lowercase: true,
      minLength: [
        5,
        "name should greather than 5 and less than 256 charachters.",
      ],
      maxLength: [
        256,
        "name should less than 256 and greather than 256 charachters.",
      ],
    },
    email: {
      type: String,
      required: [true, "email is required!"],
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, "password is required!"],
      trim: true,
      lowercase: true,
    },
  },
  {
    timestamps: true,
  },
);

const UserModel = new mongoose.model("User", userSchema);

export default UserModel;
