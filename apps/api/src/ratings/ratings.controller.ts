import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common'
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger'
import { RatingsService } from './ratings.service'
import { CreateRatingDto } from './dto/create-rating.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { RatingType } from '@prisma/client'

@ApiTags('Ratings')
@Controller('ratings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RatingsController {
  constructor(private ratingsService: RatingsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a rating' })
  @ApiResponse({ status: 201, description: 'Rating created successfully' })
  @ApiResponse({ status: 400, description: 'Invalid rating request' })
  @ApiResponse({ status: 409, description: 'Already rated this item' })
  async create(@CurrentUser('id') raterId: string, @Body() dto: CreateRatingDto) {
    return this.ratingsService.create(raterId, dto)
  }

  @Get('user/:userId')
  @ApiOperation({ summary: 'Get user ratings' })
  @ApiResponse({ status: 200, description: 'Ratings retrieved successfully' })
  @ApiQuery({ name: 'type', required: false, enum: RatingType })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async findAll(
    @Param('userId') userId: string,
    @Query('type') type?: RatingType,
    @Query('page') page = 1,
    @Query('limit') limit = 20
  ) {
    return this.ratingsService.findAll(userId, type, page, limit)
  }

  @Get('user/:userId/stats')
  @ApiOperation({ summary: 'Get user rating statistics' })
  @ApiResponse({ status: 200, description: 'Rating stats retrieved successfully' })
  async getStats(@Param('userId') userId: string) {
    return this.ratingsService.getStats(userId)
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get rating by ID' })
  @ApiResponse({ status: 200, description: 'Rating retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Rating not found' })
  async findOne(@Param('id') id: string) {
    return this.ratingsService.findOne(id)
  }
}