import { Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  requestOtpSchema,
  verifyOtpSchema,
  type RequestOtpInput,
  type VerifyOtpInput,
} from './otp.schema.js';
import { OtpService, type RequestOtpResponse, type VerifyOtpResponse } from './otp.service.js';

interface IncomingRequest {
  ip?: string;
  socket?: { remoteAddress?: string };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly otp: OtpService) {}

  @Post('request-otp')
  @HttpCode(200)
  requestOtp(
    @Body(new ZodValidationPipe(requestOtpSchema)) body: RequestOtpInput,
    @Req() request: IncomingRequest,
  ): Promise<RequestOtpResponse> {
    const ip = (request.ip ?? request.socket?.remoteAddress ?? 'unknown').slice(0, 64);
    return this.otp.request(body.phone_number, ip);
  }

  @Post('verify-otp')
  @HttpCode(200)
  verifyOtp(
    @Body(new ZodValidationPipe(verifyOtpSchema)) body: VerifyOtpInput,
  ): Promise<VerifyOtpResponse> {
    return this.otp.verify(body.phone_number, body.code);
  }
}
