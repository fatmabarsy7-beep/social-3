import { AppError } from "../lib/error/error.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {randomInt,randomBytes} from "node:crypto";
import {OAuth2Client} from "google-auth-library";
import userRepository from "../user/user.repository.js";
import {Otp} from "./models/otp.model.js";
import {RefreshToken} from "./models/refreshToken.model.js";
import {sendEmail} from "../lib/db/email.js";
import {provider,Gender} from "../lib/enum/enum.js";

class AuthService{
  private accessSecret=()=>{if(!process.env.JWT_ACCESS_SECRET) throw new AppError("JWT_ACCESS_SECRET is missing",500); return process.env.JWT_ACCESS_SECRET;};
  private refreshSecret=()=>{if(!process.env.JWT_REFRESH_SECRET) throw new AppError("JWT_REFRESH_SECRET is missing",500); return process.env.JWT_REFRESH_SECRET;};
  private async createSession(userId:string){
    const accessToken=jwt.sign({userId},this.accessSecret(),{expiresIn:(process.env.ACCESS_TOKEN_EXPIRES||"15m") as jwt.SignOptions["expiresIn"]});
    const refreshToken=jwt.sign({userId,jti:randomBytes(16).toString("hex")},this.refreshSecret(),{expiresIn:`${Number(process.env.REFRESH_TOKEN_DAYS||7)}d`});
    const expiresAt=new Date(Date.now()+Number(process.env.REFRESH_TOKEN_DAYS||7)*86400000);
    await RefreshToken.create({userId,token:refreshToken,expiresAt});
    return {accessToken,refreshToken};
  }
  async register(data:{userName:string;email:string;password:string;gender?:Gender}){
    const email=data.email.toLowerCase();
    if(await userRepository.findByEmail(email)) throw new AppError("Email already exists",409);
    const password=await bcrypt.hash(data.password,12);
    const user=await userRepository.create({userName:data.userName,email,password,provider:provider.LOCAL,gender:data.gender??Gender.MAILE,isVerified:false,isDeleted:false,isPrivate:false});
    const code=String(randomInt(100000,1000000));
    await Otp.deleteMany({email,purpose:"verify"});
    await Otp.create({email,code,purpose:"verify",expiresAt:new Date(Date.now()+Number(process.env.OTP_EXPIRES_MINUTES||5)*60000)});
    await sendEmail(email,"Verify your Social App account",`Your verification code is: ${code}`);
    return {id:user._id,email:user.email,message:"Verification code sent"};
  }
  async verifyEmail(email:string,code:string){
    const otp=await Otp.findOne({email:email.toLowerCase(),code,purpose:"verify",expiresAt:{$gt:new Date()}});
    if(!otp) throw new AppError("Invalid or expired OTP",400);
    const user=await userRepository.update({email:email.toLowerCase()},{isVerified:true} as any);
    await Otp.deleteMany({email:email.toLowerCase(),purpose:"verify"});
    if(!user) throw new AppError("User not found",404);
    return {message:"Email verified successfully"};
  }
  async login(email:string,password:string){
    const user=await userRepository.findByEmail(email.toLowerCase());
    if(!user || user.isDeleted || !user.password) throw new AppError("Invalid email or password",401);
    if(!user.isVerified) throw new AppError("Please verify your email first",403);
    if(!await bcrypt.compare(password,user.password)) throw new AppError("Invalid email or password",401);
    return {user:{id:user._id,userName:user.userName,email:user.email},tokens:await this.createSession(String(user._id))};
  }
  async refresh(token:string){
    const saved=await RefreshToken.findOne({token,revoked:false,expiresAt:{$gt:new Date()}});
    if(!saved) throw new AppError("Refresh token revoked or expired",401);
    const payload=jwt.verify(token,this.refreshSecret()) as {userId:string};
    saved.revoked=true; await saved.save();
    return this.createSession(payload.userId);
  }
  async logout(token:string){
    await RefreshToken.updateOne({token},{revoked:true});
    return {message:"Logged out successfully"};
  }
  async forgotPassword(email:string){
    const user=await userRepository.findByEmail(email.toLowerCase());
    if(!user || user.isDeleted) return {message:"If the account exists, an OTP was sent"};
    const code=String(randomInt(100000,1000000));
    await Otp.deleteMany({email:user.email,purpose:"reset"});
    await Otp.create({email:user.email,code,purpose:"reset",expiresAt:new Date(Date.now()+Number(process.env.OTP_EXPIRES_MINUTES||5)*60000)});
    await sendEmail(user.email,"Password reset code",`Your password reset code is: ${code}`);
    return {message:"If the account exists, an OTP was sent"};
  }
  async resetPassword(email:string,code:string,newPassword:string){
    const normalized=email.toLowerCase();
    const otp=await Otp.findOne({email:normalized,code,purpose:"reset",expiresAt:{$gt:new Date()}});
    if(!otp) throw new AppError("Invalid or expired OTP",400);
    const password=await bcrypt.hash(newPassword,12);
    await userRepository.update({email:normalized},{password} as any);
    await Otp.deleteMany({email:normalized,purpose:"reset"});
    await RefreshToken.updateMany({userId:(await userRepository.findByEmail(normalized))?._id},{revoked:true});
    return {message:"Password reset successfully"};
  }
  async googleSignIn(idToken:string){
    if(!process.env.GOOGLE_CLIENT_ID) throw new AppError("Google sign-in is not configured",500);
    const client=new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    const ticket=await client.verifyIdToken({idToken,audience:process.env.GOOGLE_CLIENT_ID});
    const payload=ticket.getPayload();
    if(!payload?.email || !payload.email_verified) throw new AppError("Google email is not verified",401);
    let user=await userRepository.findByEmail(payload.email.toLowerCase());
    if(!user) user=await userRepository.create({userName:payload.name||payload.email.split("@")[0],email:payload.email.toLowerCase(),provider:provider.GOOGLE,gender:Gender.MAILE,isVerified:true,isDeleted:false,isPrivate:false});
    if(user.isDeleted) throw new AppError("Account is deleted",403);
    return {user:{id:user._id,userName:user.userName,email:user.email},tokens:await this.createSession(String(user._id))};
  }
}
export default new AuthService();
