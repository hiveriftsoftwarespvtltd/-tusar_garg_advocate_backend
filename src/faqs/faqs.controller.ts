import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { FaqsService } from './faqs.service';

@Controller(['faqs', 'api/faqs'])
export class FaqsController {
  constructor(private readonly faqsService: FaqsService) {}

  @Get()
  async getPublic(
    @Query('placement') placement?: string,
    @Query('slug') slug?: string,
  ) {
    return this.faqsService.findPublic(placement, slug);
  }

  @Get('admin/all')
  async getAllAdmin() {
    return this.faqsService.findAllAdmin();
  }

  @Get(':id')
  async getOne(@Param('id') id: string) {
    return this.faqsService.findOne(id);
  }

  @Post()
  async create(@Body() body: any) {
    return this.faqsService.create(body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.faqsService.update(id, body);
  }

  @Patch(':id/status')
  async toggleStatus(@Param('id') id: string) {
    return this.faqsService.toggleStatus(id);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.faqsService.delete(id);
  }
}
