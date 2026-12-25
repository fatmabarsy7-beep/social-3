import express, { NextFunction, Request, Response } from "express";
import authRouter from "./auth/auth.route.js";
import userRouter from "./user/user.route.js";
import followRouter from "./follow/follow.route.js";
import postRouter from "./post/post.route.js";
import commentRouter from "./comment/comment.route.js";
import notificationRouter from "./notification/notification.route.js";
import { AppError } from "./lib/error/error.js";

const app = express();
app.use(express.json());
app.use("/auth", authRouter);
app.use("/users", userRouter);
app.use("/follow", followRouter);
app.use("/posts", postRouter);
app.use("/comments", commentRouter);
app.use("/notifications", notificationRouter);

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  const dbError = err as Error & { code?: number };
  const statusCode = err instanceof AppError ? err.statusCode :
    err.name === "ValidationError" || err.name === "CastError" ? 400 :
    dbError.code === 11000 ? 409 :
    err.name === "JsonWebTokenError" || err.name === "TokenExpiredError" ? 401 : 500;
  const message = statusCode === 500 ? "Internal server error" : dbError.code === 11000 ? "A record with this value already exists" : err.message;
  res.status(statusCode).json({ success: false, message });
});
export default app;
