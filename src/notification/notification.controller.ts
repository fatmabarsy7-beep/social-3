import type {NextFunction,Response} from "express";
import type {AuthRequest} from "../middleware/auth.middleware.js";
import notificationService from "./notification.service.js";
class NotificationController {
 getMine=async(req:AuthRequest,res:Response,next:NextFunction)=>{try{const data=await notificationService.getMine(req.user!.userId,req.query.page,req.query.limit);res.json({success:true,data});}catch(error){next(error);}};
 markAsRead=async(req:AuthRequest,res:Response,next:NextFunction)=>{try{const data=await notificationService.markAsRead(req.params.id,req.user!.userId);res.json({success:true,message:"Notification marked as read",data});}catch(error){next(error);}};
 markAllAsRead=async(req:AuthRequest,res:Response,next:NextFunction)=>{try{const data=await notificationService.markAllAsRead(req.user!.userId);res.json({success:true,message:"All notifications marked as read",data});}catch(error){next(error);}};
}
export default new NotificationController();
