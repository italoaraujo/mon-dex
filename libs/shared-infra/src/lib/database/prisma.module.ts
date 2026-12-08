import { Global, Module } from '@nestjs/common';
import { HttpExceptionFilter } from '../filters/http-exception.filter';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService, HttpExceptionFilter],
  exports: [PrismaService, HttpExceptionFilter],
})
export class PrismaModule {}
