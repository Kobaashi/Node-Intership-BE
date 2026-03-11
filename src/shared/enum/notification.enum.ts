export enum NotificationCategory {
  USER_JOIN_REQUEST = 'user_join_request',
  USER_INVITED = 'user_invited',

  REQUEST_ACCEPTED = 'request_accepted',
  REQUEST_DECLINED = 'request_declined',
  REQUEST_CANCELED = 'request_canceled',

  INVITATION_ACCEPTED = 'invitation_accepted',
  INVITATION_DECLINED = 'invitation_declined',
  INVITATION_CANCELED = 'invitation_canceled',

  COMPANY_DELETED = 'company_deleted',
  USER_LEFT_COMPANY = 'user_left_company',
  USER_REMOVED_FROM_COMPANY = 'user_removed_from_company',

  QUIZ_CREATED = 'quiz_created',
  QUIZ_REMINDER = 'quiz_reminder',
  QUIZ_UPDATED = 'quiz_updated`,',
  QUIZ_DELETED = 'quiz_deleted',
  QUIZ_AVAILABLE = 'quiz_available',

  SEND_INVITATION = 'send_invatation',
  SEND_REQUEST = 'send_request',
}

export enum NotificationType {
  INSTANT = 'instant',
  SCHEDULED = 'scheduled',
}
