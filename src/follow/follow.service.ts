import { AppError } from "../lib/error/error.js";
import notificationService from "../notification/notification.service.js";
import {Follow} from "./follow.model.js";
import {User} from "../user/user.model.js";
class FollowService{
  async follow(follower:string,following:string){
    if(follower===following) throw new AppError("You cannot follow yourself",400);
    const target=await User.findById(following);
    if(!target || target.isDeleted) throw new AppError("User not found",404);
    const existing=await Follow.findOne({follower,following});
    if(existing) throw new AppError("Already following or requested",409);
    const status=target.isPrivate?"pending":"accepted";
    const followRecord=await Follow.create({follower,following,status});
    await notificationService.create({recipientId:following,senderId:follower,type:status==="pending"?"follow_request":"follow",targetId:String(followRecord._id)});
    return {message:status==="pending"?"Follow request sent":"Followed successfully",status};
  }
  async unfollow(follower:string,following:string){
    await Follow.deleteOne({follower,following});
    return {message:"Unfollowed successfully"};
  }
  async respond(owner:string,follower:string,accept:boolean){
    const request=await Follow.findOne({follower,following:owner,status:"pending"});
    if(!request) throw new AppError("Follow request not found",404);
    if(accept){request.status="accepted";await request.save();}else await request.deleteOne();
    return {message:accept?"Follow request accepted":"Follow request rejected"};
  }
}
export default new FollowService();
