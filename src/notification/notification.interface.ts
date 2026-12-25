export type NotificationType = "follow" | "follow_request" | "comment";
export interface CreateNotificationDto { recipientId:string; senderId:string; type:NotificationType; targetId:string; }
