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

const refresh = async (req, res, next) => {
  const cookieRefereshToken = req.cookie("refreshtoken");
  if (!cookieRefereshToken) {
    return next({
      message: "Refresh token missing",
      statusCode: 401,
    });
  }
  const tokenHash = hashRefreshToken(cookieRefereshToken);
  const session = await Session.findOne({ tokenHash });
  if (!session) {
    return next({
      message: "Token expired or invalid",
      statusCode: 401,
    });
  }
  if (session.revokedAt != null) {
    // revoke all session.
    await Session.updateMany(
      { familyId: session.familyId },
      { revokedAt: new Date() },
    );
    return next({
      messsage: "Refresh token reuse detected. Please login again.",
      statusCode: 401,
    });
  }
  if (session.expiresAt <= new Date()) {
    return next({
      message: "Invalid or expired refresh token",
      statusCode: 401,
    });
  }

  //* Token rotation:
  // - revoke the current token.
  await session.updateOne({ expiresAt: new Date() });
  // - generate new R.token.
  const refreshToken = generateRefreshToken();
  // - store the original R.token in cookie, Then hash it for the new session.
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/auth",
  });
  const hashedToken = hashRefreshToken(refreshToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await Session.create({
    tokenHash: hashedToken,
    expiresAt,
    familyId: session.familyId,
    userId: session.userId,
  });
  // - generate A.token the return it.
  const accessToken = generateAccessToken({ sub: session.userId });
  return res.status(200).json({ accessToken });
};

export { register, login, refresh };
