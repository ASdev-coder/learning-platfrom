import { Module } from '@nestjs/common';

import { CatalogModule } from '../catalog/catalog.module';
import { RosterController } from './roster.controller';
import { RosterRepository } from './roster.repository';
import { RosterService } from './roster.service';

@Module({
  imports: [CatalogModule],
  controllers: [RosterController],
  providers: [RosterRepository, RosterService],
})
export class RosterModule {}
