import { Body, Controller, HttpCode, Inject, Post, Req } from '@nestjs/common';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  checkAccountSchema,
  loginSchema,
  registerSchema,
  type CheckAccountInput,
  type LoginInput,
  type RegisterInput,
} from './auth.schema.js';
import {
  AuthService,
  type AuthSessionResponse,
  type CheckAccountResponse,
} from './auth.service.js';
import { Public } from './public.decorator.js';

interface IncomingRequest {
  ip?: string;
  socket?: { remoteAddress?: string };
}

@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  @Public()
  @Post('check-account')
  @HttpCode(200)
  checkAccount(
    @Body(new ZodValidationPipe(checkAccountSchema)) body: CheckAccountInput,
    @Req() request: IncomingRequest,
  ): Promise<CheckAccountResponse> {
    const ip = (request.ip ?? request.socket?.remoteAddress ?? 'unknown').slice(0, 64);
    return this.auth.checkAccount(body, ip);
  }

  @Public()
  @Post('register')
  @HttpCode(201)
  register(
    @Body(new ZodValidationPipe(registerSchema)) body: RegisterInput,
    @Req() request: IncomingRequest,
  ): Promise<AuthSessionResponse> {
    const ip = (request.ip ?? request.socket?.remoteAddress ?? 'unknown').slice(0, 64);
    return this.auth.register(body, ip);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Req() request: IncomingRequest,
  ): Promise<AuthSessionResponse> {
    const ip = (request.ip ?? request.socket?.remoteAddress ?? 'unknown').slice(0, 64);
    return this.auth.login(body, ip);
  }
}
