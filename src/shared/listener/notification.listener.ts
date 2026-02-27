import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { NotificationService } from 'src/app/notification/notification.service';
import { Quiz } from 'src/db/entity/quizzes.entity';
import { NotificationCategory, NotificationType } from '../enum/notification.enum';
import { InvitationService } from 'src/app/company/company_actions/invitation/invitation.service';
import { SendDto } from '../dto/invitation/send_invatation.dto';
import { UserInvitationService } from 'src/app/user/actions/user_invitation/user_invitation.service';
import { UserRequestService } from 'src/app/user/actions/user_request/user_request.service';
import { UserFromJwt } from '../interface/userFromJwt.interface';
import { RequestService } from 'src/app/company/company_actions/request/request.service';
import { UserService } from 'src/app/user/user.service';

@Injectable()
export class NotificationListener {
  private readonly logger = new Logger(NotificationListener.name);

  constructor(
    private readonly notificationService: NotificationService,
    private readonly inviteService: InvitationService,
    private readonly userInviteService: UserInvitationService,
    private readonly userService: UserService,
    private readonly userRequest: UserRequestService,
    private readonly companyRequest: RequestService,
  ) {}

  @OnEvent('quiz.created')
  async handleQuizCreatedEvent(payload: { quiz: Quiz; companyId: string; createdById: string }) {
    const userIds = await this.notificationService.getCompanyUserIds(
      payload.createdById,
      payload.companyId,
    );

    if (userIds.length === 0) {
      this.logger.warn(' No users to notify - maybe only creator exists in company?');
      return;
    }

    await this.notificationService.notificationCompanyUser(userIds, {
      text: `New quiz "${payload.quiz.title}" is available!`,
      category: NotificationCategory.QUIZ_CREATED,
      type: NotificationType.INSTANT,
      companyId: payload.companyId,
      initiatorId: payload.createdById,
      referenceId: payload.quiz.id,
    });
  }

  @OnEvent('quiz.updated')
  async handleQuizUpdatedEvent(payload: { quiz: Quiz; companyId: string; updatedById: string }) {
    const userIds = await this.notificationService.getCompanyUserIds(
      payload.updatedById,
      payload.companyId,
    );

    if (userIds.length === 0) {
      this.logger.warn('No users to notify for quiz update');
      return;
    }

    const updater = await this.userService.getUserByIdOrAuth0Id(payload.updatedById);

    if (!updater) {
      this.logger.warn(
        `Cannot find user with id ${payload.updatedById} for quiz update notification`,
      );
      return;
    }

    await this.notificationService.notificationCompanyUser(userIds, {
      text: `Quiz "${payload.quiz.title}" was updated by ${updater.firstName} ${updater.secondName}`,
      category: NotificationCategory.QUIZ_UPDATED,
      type: NotificationType.INSTANT,
      companyId: payload.companyId,
      initiatorId: payload.updatedById,
      referenceId: payload.quiz.id,
    });
  }

  @OnEvent('quiz.deleted')
  async handleQuizDeletedEvent(payload: { quiz: Quiz; companyId: string; deletedById: string }) {
    const userIds = await this.notificationService.getCompanyUserIds(
      payload.deletedById,
      payload.companyId,
    );

    if (userIds.length === 0) {
      this.logger.warn('No users to notify for quiz deletion');
      return;
    }

    const deleter = await this.userService.getUserByIdOrAuth0Id(payload.deletedById);

    if (!deleter) {
      this.logger.warn(
        `Cannot find user with id ${payload.deletedById} for quiz update notification`,
      );
      return;
    }

    await this.notificationService.notificationCompanyUser(userIds, {
      text: `Quiz "${payload.quiz.title}" was deleted by ${deleter.firstName} ${deleter.secondName}`,
      category: NotificationCategory.QUIZ_DELETED,
      type: NotificationType.INSTANT,
      companyId: payload.companyId,
      initiatorId: payload.deletedById,
      referenceId: payload.quiz.id,
    });
  }

  @OnEvent('company.send.invitation')
  async handleSendInvatation(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    await this.notificationService.createNotification({
      userId: payload.userId,
      text: `Company "${payload.companyName}" invite you`,
      category: NotificationCategory.SEND_INVITATION,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.initiatorId,
      referenceId: payload.referenceId,
    });

    this.logger.log(`Invitation notification sent to user ${payload.userId}`);
  }

  @OnEvent('company.cancel.invitation')
  async handleCancelInviation(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    await this.notificationService.createNotification({
      userId: payload.userId,
      text: `Your invitation to company "${payload.companyName}" was cancelled.`,
      category: NotificationCategory.INVITATION_CANCELED,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.userId,
      referenceId: payload.companyName,
    });
  }

  @OnEvent('user.accept.invitation')
  async handleUserAccepteInvitation(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    userFirstName: string;
    userSecondName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    const notificationText = `User ${payload.userFirstName} ${payload.userSecondName} accepted invite to your company "${payload.companyName}"`;

    await this.notificationService.createNotification({
      userId: payload.initiatorId,
      text: notificationText,
      category: NotificationCategory.INVITATION_ACCEPTED,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.userId,
      referenceId: payload.referenceId,
    });
  }

  @OnEvent('user.decline.invitation')
  async handleUserDeclineInvitation(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    userFirstName: string;
    userSecondName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    const notificationText = `User ${payload.userFirstName} ${payload.userSecondName} decline invite to your company "${payload.companyName}"`;

    await this.notificationService.createNotification({
      userId: payload.initiatorId,
      text: notificationText,
      category: NotificationCategory.INVITATION_DECLINED,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.userId,
      referenceId: payload.referenceId,
    });
  }

  @OnEvent('user.send.request')
  async handleSendRequest(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    userFirstName: string;
    userSecondName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    const notificationText = `User ${payload.userFirstName} ${payload.userSecondName} send request to your company "${payload.companyName}"`;

    await this.notificationService.createNotification({
      userId: payload.initiatorId,
      text: notificationText,
      category: NotificationCategory.SEND_REQUEST,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.userId,
      referenceId: payload.referenceId,
    });
  }

  @OnEvent('user.cancel.request')
  async handleCancelRequest(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    userFirstName: string;
    userSecondName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    const notificationText = `User ${payload.userFirstName} ${payload.userSecondName} cancel request to your company "${payload.companyName}"`;

    await this.notificationService.createNotification({
      userId: payload.initiatorId,
      text: notificationText,
      category: NotificationCategory.REQUEST_CANCELED,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.userId,
      referenceId: payload.referenceId,
    });
  }

  @OnEvent('company.accept.request')
  async handleCompanyAccepteRequest(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    await this.notificationService.createNotification({
      userId: payload.userId,
      text: `Company ${payload.companyName} accept your request`,
      category: NotificationCategory.REQUEST_ACCEPTED,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.initiatorId,
      referenceId: payload.referenceId,
    });
  }

  @OnEvent('company.decline.request')
  async handleCompanyDeclineRequest(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    await this.notificationService.createNotification({
      userId: payload.userId,
      text: `Company ${payload.companyName} decline your request`,
      category: NotificationCategory.REQUEST_DECLINED,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.initiatorId,
      referenceId: payload.referenceId,
    });
  }

  @OnEvent('fire.user')
  async handleFireUser(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    await this.notificationService.createNotification({
      userId: payload.userId,
      text: `You fire from company ${payload.companyName}`,
      category: NotificationCategory.USER_REMOVED_FROM_COMPANY,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.initiatorId,
      referenceId: payload.referenceId,
    });
  }

  @OnEvent('user.leave')
  async handleLeaveCompany(payload: {
    userId: string;
    initiatorId: string;
    referenceId: string;
    companyName: string;
    userFirstName: string;
    userSecondName: string;
    text?: string;
  }) {
    if (!payload.userId) {
      this.logger.warn(`Cannot send invitation notification: userId is missing`);
      return;
    }

    const notificationText = `User ${payload.userFirstName} ${payload.userSecondName} leave your company "${payload.companyName}"`;

    await this.notificationService.createNotification({
      userId: payload.initiatorId,
      text: notificationText,
      category: NotificationCategory.INVITATION_ACCEPTED,
      type: NotificationType.INSTANT,
      companyName: payload.companyName,
      initiatorId: payload.userId,
      referenceId: payload.referenceId,
    });
  }
}
