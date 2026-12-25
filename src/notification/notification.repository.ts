import { Types } from "mongoose";
import { AbstractRepository } from "../lib/db/abstracts.repository.js";
import { Notification, INotification } from "./notification.model.js";
import type { CreateNotificationDto } from "./notification.interface.js";
export class NotificationRepository extends AbstractRepository<INotification> {
 constructor(){super(Notification);}
 createNotification(data:CreateNotificationDto){return Notification.create({...data,recipientId:new Types.ObjectId(data.recipientId),senderId:new Types.ObjectId(data.senderId),targetId:new Types.ObjectId(data.targetId)});}
 findForRecipient(recipientId:string,page:number,limit:number){return Notification.find({recipientId}).populate("senderId","userName profileImage").sort({createdAt:-1}).skip((page-1)*limit).limit(limit);}
 markAsRead(id:string,recipientId:string){return Notification.findOneAndUpdate({_id:id,recipientId},{isRead:true},{new:true,runValidators:true});}
 markAllAsRead(recipientId:string){return Notification.updateMany({recipientId,isRead:false},{isRead:true});}
}
export default new NotificationRepository();
