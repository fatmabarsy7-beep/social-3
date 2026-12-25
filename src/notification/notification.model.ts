import { model, Schema, Types } from "mongoose";
import type { NotificationType } from "./notification.interface.js";
export interface INotification { recipientId:Types.ObjectId; senderId:Types.ObjectId; type:NotificationType; targetId:Types.ObjectId; isRead:boolean; createdAt:Date; updatedAt:Date; }
const schema=new Schema<INotification>({
 recipientId:{type:Schema.Types.ObjectId,ref:"User",required:true,index:true},
 senderId:{type:Schema.Types.ObjectId,ref:"User",required:true},
 type:{type:String,enum:["follow","follow_request","comment"],required:true},
 targetId:{type:Schema.Types.ObjectId,required:true},
 isRead:{type:Boolean,default:false,required:true}
},{timestamps:true,versionKey:false});
schema.index({recipientId:1,createdAt:-1});
export const Notification=model<INotification>("Notification",schema);
