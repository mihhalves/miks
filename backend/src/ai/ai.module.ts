import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { MetricsModule } from '../metrics/metrics.module';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [MetricsModule, ConfigModule],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}
