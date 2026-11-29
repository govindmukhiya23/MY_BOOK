import bcrypt from "bcryptjs";
import { Router } from "express";
import { cookieOptions, requireAuth, signToken, TOKEN_COOKIE } from "../middleware/auth.js";
import { User } from "../models/User.js";

const router = Router();

router.post("/signup", async (req, res) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const name = typeof req.body.name === "string" ? req.body.name.trim() : undefined;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Enter a valid email address" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email, passwordHash, name: name || undefined });

    const session = { userId: user._id.toString(), email: user.email, name: user.name };
    const token = await signToken(session);
    res.cookie(TOKEN_COOKIE, token, cookieOptions());
    return res.status(201).json({ user: session });
  } catch {
    return res.status(500).json({ error: "Could not create account" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const session = { userId: user._id.toString(), email: user.email, name: user.name };
    const token = await signToken(session);
    res.cookie(TOKEN_COOKIE, token, cookieOptions());
    return res.json({ user: session });
  } catch {
    return res.status(500).json({ error: "Could not sign in" });
  }
});

router.post("/logout", (_req, res) => {
  res.cookie(TOKEN_COOKIE, "", cookieOptions(0));
  return res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

export default router;
