import { Types } from "mongoose";
import { AppError } from "../lib/error/error.js";
import { Notification } from "./notification.model.js";
import notificationRepository from "./notification.repository.js";
import type { CreateNotificationDto } from "./notification.interface.js";
class NotificationService {
 create=async(data:CreateNotificationDto)=>{
  if(!Types.ObjectId.isValid(data.recipientId)||!Types.ObjectId.isValid(data.senderId)||!Types.ObjectId.isValid(data.targetId)) throw new AppError("Invalid notification reference ID",400);
  if(data.recipientId===data.senderId)return null;
  return notificationRepository.createNotification(data);
 };
 getMine=async(userId:string,pageValue:unknown,limitValue:unknown)=>{
  const page=Math.max(1,Number(pageValue)||1),limit=Math.min(50,Math.max(1,Number(limitValue)||20));
  const [notifications,total]=await Promise.all([notificationRepository.findForRecipient(userId,page,limit),Notification.countDocuments({recipientId:userId})]);
  return {notifications,pagination:{page,limit,total,pages:Math.ceil(total/limit)}};
 };
 markAsRead=async(id:string,userId:string)=>{
  if(!Types.ObjectId.isValid(id))throw new AppError("Invalid notification ID",400);
  const item=await notificationRepository.markAsRead(id,userId);
  if(!item)throw new AppError("Notification not found",404);
  return item;
 };
 markAllAsRead=async(userId:string)=>{const result=await notificationRepository.markAllAsRead(userId);return {modifiedCount:result.modifiedCount};};
}
export default new NotificationService();
