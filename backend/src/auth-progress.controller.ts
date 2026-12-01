import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthCredentialsDto, UpdateProgressDto } from './auth-progress.dto';
import { AuthProgressService, AuthUser } from './auth-progress.service';
import { UserAuthGuard } from './user-auth.guard';

type AuthenticatedRequest = { user: AuthUser };

@ApiTags('3. Auth - Tài khoản')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthProgressService) {}

  @Post('register')
  @ApiCreatedResponse({ description: 'Tài khoản đã tạo và phiên đăng nhập được cấp.' })
  @ApiConflictResponse({ description: 'Email này đã được đăng ký.' })
  register(@Body() input: AuthCredentialsDto) {
    return this.auth.register(input.email, input.password);
  }

  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ description: 'Đăng nhập thành công.' })
  @ApiUnauthorizedResponse({ description: 'Email hoặc mật khẩu không đúng.' })
  login(@Body() input: AuthCredentialsDto) {
    return this.auth.login(input.email, input.password);
  }
}

@ApiTags('4. Progress - Đồng bộ tiến độ')
@ApiBearerAuth('user-token')
@ApiUnauthorizedResponse({ description: 'Thiếu token hoặc phiên đăng nhập không hợp lệ.' })
@Controller('progress')
@UseGuards(UserAuthGuard)
export class ProgressController {
  constructor(private readonly auth: AuthProgressService) {}

  @Get()
  @ApiOkResponse({ description: 'Tiến độ của tài khoản hiện tại.' })
  get(@Req() request: AuthenticatedRequest) {
    return this.auth.getProgress(request.user.id);
  }

  @Put()
  @HttpCode(200)
  @ApiOkResponse({ description: 'Tiến độ đã được cập nhật.' })
  update(
    @Req() request: AuthenticatedRequest,
    @Body() input: UpdateProgressDto,
  ) {
    return this.auth.updateProgress(request.user.id, input.progress);
  }

  @Delete()
  @HttpCode(200)
  clear(@Req() request: AuthenticatedRequest) {
    return this.auth.clearProgress(request.user.id).then(() => ({ deleted: true }));
  }
}
