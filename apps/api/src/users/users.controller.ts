import {
  Controller,
  Get,
  Put,
  Delete,
  Post,
  Body,
  Param,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpCode,
  HttpStatus,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger'
import { UsersService } from './users.service'
import { UpdateProfileDto } from './dto/update-profile.dto'
import { ChangePasswordDto } from './dto/change-password.dto'
import { UploadAvatarDto } from './dto/upload-avatar.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { UserRole } from '@prisma/client'

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiResponse({ status: 200, description: 'User profile retrieved successfully' })
  async getProfile(@CurrentUser('id') userId: string) {
    return this.usersService.getProfile(userId)
  }

  @Put('me')
  @ApiOperation({ summary: 'Update current user profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  async updateProfile(@CurrentUser('id') userId: string, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(userId, dto)
  }

  @Put('me/password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change password' })
  @ApiResponse({ status: 200, description: 'Password changed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid current password or passwords do not match' })
  async changePassword(@CurrentUser('id') userId: string, @Body() dto: ChangePasswordDto) {
    return this.usersService.changePassword(userId, dto)
  }

  @Post('me/avatar')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload avatar' })
  @ApiResponse({ status: 200, description: 'Avatar uploaded successfully' })
  async uploadAvatar(
    @CurrentUser('id') userId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 5 * 1024 * 1024 }),
          new FileTypeValidator({ fileType: /(image\/jpeg|image\/png|image\/webp)/ }),
        ],
      })
    )
    file: Express.Multer.File
  ) {
    const avatarUrl = `/uploads/avatars/${userId}-${Date.now()}.${file.originalname.split('.').pop()}`
    return this.usersService.updateAvatar(userId, avatarUrl)
  }

  @Delete('me')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete account' })
  @ApiResponse({ status: 200, description: 'Account deleted successfully' })
  async deleteAccount(@CurrentUser('id') userId: string, @Body('password') password: string) {
    return this.usersService.deleteAccount(userId, password)
  }

  @Get('me/dashboard')
  @ApiOperation({ summary: 'Get dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard stats retrieved successfully' })
  async getDashboardStats(@CurrentUser('id') userId: string) {
    return this.usersService.getDashboardStats(userId)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID (public profile)' })
  @ApiResponse({ status: 200, description: 'User profile retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserById(@Param('id') userId: string) {
    return this.usersService.getUserById(userId)
  }

  @Get(':id/candidate')
  @ApiOperation({ summary: 'Get candidate profile with details' })
  @ApiResponse({ status: 200, description: 'Candidate profile retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 400, description: 'User is not a candidate' })
  async getCandidateProfile(@Param('id') userId: string) {
    return this.usersService.getCandidateProfile(userId)
  }

  @Get(':id/company')
  @ApiOperation({ summary: 'Get company profile with details' })
  @ApiResponse({ status: 200, description: 'Company profile retrieved successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 400, description: 'User is not a company' })
  async getCompanyProfile(@Param('id') userId: string) {
    return this.usersService.getCompanyProfile(userId)
  }

  @Post(':id/follow')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Follow a company' })
  @ApiResponse({ status: 200, description: 'Company followed successfully' })
  @ApiResponse({ status: 400, description: 'Cannot follow yourself or already following' })
  @ApiResponse({ status: 404, description: 'Company not found' })
  async followCompany(@CurrentUser('id') userId: string, @Param('id') companyId: string) {
    return this.usersService.followCompany(userId, companyId)
  }

  @Delete(':id/follow')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Unfollow a company' })
  @ApiResponse({ status: 200, description: 'Company unfollowed successfully' })
  async unfollowCompany(@CurrentUser('id') userId: string, @Param('id') companyId: string) {
    return this.usersService.unfollowCompany(userId, companyId)
  }

  @Get('me/following')
  @Roles(UserRole.CANDIDATE)
  @UseGuards(RolesGuard)
  @ApiOperation({ summary: 'Get followed companies' })
  @ApiResponse({ status: 200, description: 'Followed companies retrieved successfully' })
  async getFollowedCompanies(@CurrentUser('id') userId: string) {
    return this.usersService.getFollowedCompanies(userId)
  }
}