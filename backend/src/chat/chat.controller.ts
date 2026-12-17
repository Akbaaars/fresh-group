import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import { Roles, RolesGuard } from '../auth/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  openChatThreadSchema,
  sendChatMessageSchema,
  type OpenChatThreadInput,
  type SendChatMessageInput,
} from './chat.schema.js';
import { ChatService, type ChatMessageDto, type ChatThreadSummary } from './chat.service.js';

@Controller('chats')
@UseGuards(RolesGuard)
@Roles('customer')
export class ChatController {
  constructor(@Inject(ChatService) private readonly chat: ChatService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
  ): Promise<{ threads: ChatThreadSummary[]; totalUnread: number }> {
    return this.chat.listCustomerThreads(user);
  }

  @Post()
  open(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(openChatThreadSchema)) body: OpenChatThreadInput,
  ): Promise<{ thread: ChatThreadSummary }> {
    return this.chat.openOrCreateThread(user, body);
  }

  @Get(':threadId/messages')
  messages(
    @CurrentUser() user: AuthUser,
    @Param('threadId', ParseUUIDPipe) threadId: string,
  ): Promise<{ thread: ChatThreadSummary; messages: ChatMessageDto[] }> {
    return this.chat.getCustomerMessages(user, threadId);
  }

  @Post(':threadId/messages')
  send(
    @CurrentUser() user: AuthUser,
    @Param('threadId', ParseUUIDPipe) threadId: string,
    @Body(new ZodValidationPipe(sendChatMessageSchema)) body: SendChatMessageInput,
  ): Promise<{ message: ChatMessageDto }> {
    return this.chat.sendCustomerMessage(user, threadId, body);
  }
}

@Controller('admin/chats')
@UseGuards(RolesGuard)
@Roles('branch_admin')
export class AdminChatController {
  constructor(@Inject(ChatService) private readonly chat: ChatService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
  ): Promise<{ threads: ChatThreadSummary[]; totalUnread: number }> {
    return this.chat.listAdminThreads(user);
  }

  @Get(':threadId/messages')
  messages(
    @CurrentUser() user: AuthUser,
    @Param('threadId', ParseUUIDPipe) threadId: string,
  ): Promise<{ thread: ChatThreadSummary; messages: ChatMessageDto[] }> {
    return this.chat.getAdminMessages(user, threadId);
  }

  @Post(':threadId/messages')
  send(
    @CurrentUser() user: AuthUser,
    @Param('threadId', ParseUUIDPipe) threadId: string,
    @Body(new ZodValidationPipe(sendChatMessageSchema)) body: SendChatMessageInput,
  ): Promise<{ message: ChatMessageDto }> {
    return this.chat.sendAdminMessage(user, threadId, body);
  }
}
