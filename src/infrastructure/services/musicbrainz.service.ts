import { Injectable } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class MusicBrainzService {
  private readonly baseUrl = 'https://musicbrainz.org/ws/2';

  constructor(private readonly httpService: HttpService) {}

  async getTracklist(mbid: string): Promise<string[]> {
    try {
      const url = `${this.baseUrl}/release/${mbid}?inc=recordings&fmt=json`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          headers: {
            'User-Agent': 'RecordStore/1.0.0 (contact@example.com)',
          },
          timeout: 5000,
        }),
      );

      const tracks: string[] = [];
      const media = response.data?.media || [];

      for (const medium of media) {
        const trackList = medium.tracks || [];
        for (const track of trackList) {
          if (track.recording?.title) {
            tracks.push(track.recording.title);
          }
        }
      }

      return tracks;
    } catch (error) {
      console.warn(`Failed to fetch tracklist for MBID ${mbid}:`, error.message);
      return [];
    }
  }
}
