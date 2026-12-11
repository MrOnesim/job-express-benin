import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger'
import { SkillsService } from './skills.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { UserRole } from '@prisma/client'

@ApiTags('Skills')
@Controller('skills')
export class SkillsController {
  constructor(private skillsService: SkillsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all skills with pagination' })
  @ApiResponse({ status: 200, description: 'Skills retrieved successfully' })
  @ApiQuery({ name: 'category', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 50
  ) {
    return this.skillsService.findAll(category, search, page, limit)
  }

  @Get('flat')
  @ApiOperation({ summary: 'Get all skills (flat list for autocomplete)' })
  @ApiResponse({ status: 200, description: 'Skills retrieved successfully' })
  async findAllFlat() {
    return this.skillsService.findAllFlat()
  }

  @Get('categories')
  @ApiOperation({ summary: 'Get all skill categories' })
  @ApiResponse({ status: 200, description: 'Categories retrieved successfully' })
  async getCategories() {
    return this.skillsService.getCategories()
  }

  @Get('popular')
  @ApiOperation({ summary: 'Get most popular skills' })
  @ApiResponse({ status: 200, description: 'Popular skills retrieved successfully' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getPopular(@Query('limit') limit = 20) {
    return this.skillsService.getPopular(limit)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get skill by ID' })
  @ApiResponse({ status: 200, description: 'Skill retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Skill not found' })
  async findOne(@Param('id') id: string) {
    return this.skillsService.findOne(id)
  }

  @Get('slug/:slug')
  @ApiOperation({ summary: 'Get skill by slug' })
  @ApiResponse({ status: 200, description: 'Skill retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Skill not found' })
  async findBySlug(@Param('slug') slug: string) {
    return this.skillsService.findBySlug(slug)
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create skill (Admin only)' })
  @ApiResponse({ status: 201, description: 'Skill created successfully' })
  @ApiResponse({ status: 409, description: 'Slug already exists' })
  async create(@Body() data: { name: string; slug: string; category?: string }) {
    return this.skillsService.create(data)
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update skill (Admin only)' })
  @ApiResponse({ status: 200, description: 'Skill updated successfully' })
  @ApiResponse({ status: 404, description: 'Skill not found' })
  async update(@Param('id') id: string, @Body() data: { name?: string; category?: string }) {
    return this.skillsService.update(id, data)
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete skill (Admin only)' })
  @ApiResponse({ status: 200, description: 'Skill deleted successfully' })
  @ApiResponse({ status: 404, description: 'Skill not found' })
  @ApiResponse({ status: 409, description: 'Cannot delete skill with associations' })
  async delete(@Param('id') id: string) {
    return this.skillsService.delete(id)
  }
}