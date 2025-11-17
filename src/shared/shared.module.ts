import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { CacheModule } from '@nestjs/cache-manager';
import { MusicBrainzService } from './services/musicbrainz.service';
import { CacheService } from './services/cache.service';

@Module({
  imports: [
    HttpModule.register({
      timeout: 10000,
      maxRedirects: 3,
    }),
    CacheModule.register(),
  ],
  providers: [MusicBrainzService, CacheService],
  exports: [MusicBrainzService, CacheService],
})
export class SharedModule {}
