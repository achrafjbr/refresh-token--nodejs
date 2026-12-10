import { hash, compare } from "bcrypt";
import User from "../models/user.model.js";
import Session from "../models/session.model.js";

import {
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} from "../utils/generation.js";
import mongoose from "mongoose";

const register = async (req, res, next) => {
  // Steps:
  const { name, email, password } = req.body;
  try {
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return next({ message: "Email already exists", statusCode: 409 });
    }

    const hashedPassword = await hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });
    return res.status(201).json({
      message: "User registered successfully",
      id: user._id,
      name: user.name,
      email: user.email,
    });
  } catch (error) {
    next({ message: error.message, statusCode: 451 });
  }
};

const login = async (req, res, next) => {
  const { email, password } = req.body;
  console.log(email);
  console.log(password);
  try {
    // Find user.
    const user = await User.findOne({ email });
    // Verify credentials.
    if (!user) {
      return next({ message: "Invalid email or password", statusCode: 401 });
    }

    if (!(await compare(password, user.password))) {
      return next({
        message: "Invalid email or password",
        statusCode: 401,
      });
    }

    // Generate tokens:[A.token | R.token].
    const accessToken = generateAccessToken({ sub: user.id });
    const refreshToken = generateRefreshToken();
    // hash R.token.
    const tokenHash = hashRefreshToken(refreshToken);
    // Create session.
    const familyId = new mongoose.Types.ObjectId();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await Session.create({
      userId: user._id,
      familyId,
      tokenHash,
      expiresAt,
    });
    // Store R.token in cookies.
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      secure: process.env.MODE == "developement" ? false : true,
      path: "/auth",
    });
    // Return A.token.
    return res.status(200).json({
      accessToken,
    });
  } catch (error) {
    next({ message: error.message, statusCode: 500 });
  }
};

export { register, login };
