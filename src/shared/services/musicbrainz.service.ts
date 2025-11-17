import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { ExternalServiceException, ValidationException, RateLimitException } from '../exceptions';

export interface MusicBrainzTrack {
  title: string;
  position?: number;
  length?: number;
}

export interface MusicBrainzResponse {
  id: string;
  title: string;
  media: Array<{
    tracks: Array<{
      recording: {
        title: string;
        length?: number;
      };
      position: number;
    }>;
  }>;
}

export class MusicBrainzNotFoundError extends ExternalServiceException {
  constructor(mbid: string) {
    super('MusicBrainz', `Release with MBID ${mbid} not found`, { mbid, statusCode: 404 });
  }
}

@Injectable()
export class MusicBrainzService {
  private readonly logger = new Logger(MusicBrainzService.name);
  private readonly baseUrl = 'https://musicbrainz.org/ws/2';
  private readonly maxRetries = 3;
  private readonly baseDelay = 1000; // 1 second
  private readonly timeout = 10000; // 10 seconds
  private readonly userAgent = 'RecordStore/1.0.0 (contact@example.com)';

  constructor() {}

  async getTracklist(mbid: string): Promise<string[]> {
    try {
      const tracks = await this.getTracklistWithRetry(mbid);
      this.logger.log(`Successfully fetched ${tracks.length} tracks for MBID: ${mbid}`);
      return tracks.map(track => track.title);
    } catch (error) {
      this.logger.warn(`Failed to fetch tracklist for MBID ${mbid}`, {
        error: error.message,
        mbid,
        stack: error.stack,
      });

      // Return empty array for graceful degradation
      return [];
    }
  }

  async getTracklistDetailed(mbid: string): Promise<MusicBrainzTrack[]> {
    return this.getTracklistWithRetry(mbid);
  }

  private async getTracklistWithRetry(mbid: string): Promise<MusicBrainzTrack[]> {
    if (!mbid || typeof mbid !== 'string' || mbid.length !== 36) {
      throw new ValidationException('mbid', mbid, 'Must be a valid 36-character UUID');
    }

    const url = `${this.baseUrl}/release/${mbid}?inc=recordings&fmt=json`;

    let lastError: any;
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await axios.get<MusicBrainzResponse>(url, {
          headers: {
            'User-Agent': this.userAgent,
            Accept: 'application/json',
          },
          timeout: this.timeout,
        });

        return this.parseTracklistResponse(response.data, mbid);
      } catch (error) {
        lastError = error;

        if (attempt === this.maxRetries) {
          break; // Don't retry on last attempt
        }

        const delayTime = this.calculateBackoffDelay(attempt + 1, error);
        this.logger.warn(`Retry attempt ${attempt + 1}/${this.maxRetries} for MBID ${mbid} in ${delayTime}ms`, {
          error: error.message,
          statusCode: error.response?.status,
          mbid,
        });

        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, delayTime));
      }
    }

    // All retries failed
    if (lastError instanceof ExternalServiceException || lastError instanceof ValidationException) {
      throw lastError;
    }

    throw this.handleHttpError(lastError, mbid);
  }

  private calculateBackoffDelay(retryCount: number, error: any): number {
    // Exponential backoff with jitter
    const exponentialDelay = Math.pow(2, retryCount) * this.baseDelay;
    const jitter = Math.random() * 1000; // Add up to 1 second of jitter

    // Handle rate limiting with longer delays
    if (error.response?.status === 429) {
      const retryAfter = parseInt(error.response?.headers?.['retry-after']) || 60;
      return retryAfter * 1000 + jitter;
    }

    return Math.min(exponentialDelay + jitter, 30000); // Max 30 seconds
  }

  private handleHttpError(error: any, mbid: string): ExternalServiceException | RateLimitException {
    if (!error.response) {
      // Network error
      return new ExternalServiceException(
        'MusicBrainz',
        `Network error while fetching MBID ${mbid}: ${error.message}`,
        { mbid, isNetworkError: true },
      );
    }

    const status = error.response.status;

    switch (status) {
      case 404:
        return new MusicBrainzNotFoundError(mbid);

      case 429:
        const retryAfter = parseInt(error.response.headers?.['retry-after']) || undefined;
        return new RateLimitException('MusicBrainz', retryAfter, { mbid });

      case 503:
        return new ExternalServiceException('MusicBrainz', `Service temporarily unavailable for MBID ${mbid}`, {
          mbid,
          statusCode: 503,
        });

      default:
        return new ExternalServiceException(
          'MusicBrainz',
          `HTTP ${status} error for MBID ${mbid}: ${error.response.data?.error || error.message}`,
          { mbid, statusCode: status, responseData: error.response.data },
        );
    }
  }

  private parseTracklistResponse(data: MusicBrainzResponse, mbid: string): MusicBrainzTrack[] {
    try {
      if (!data || !Array.isArray(data.media)) {
        this.logger.warn(`Invalid response structure for MBID ${mbid}`, { data });
        return [];
      }

      const tracks: MusicBrainzTrack[] = [];

      for (const medium of data.media) {
        if (!Array.isArray(medium.tracks)) {
          continue;
        }

        for (const track of medium.tracks) {
          if (track.recording?.title) {
            tracks.push({
              title: track.recording.title,
              position: track.position,
              length: track.recording.length,
            });
          }
        }
      }

      return tracks;
    } catch (error) {
      this.logger.error(`Failed to parse tracklist response for MBID ${mbid}`, {
        error: error.message,
        mbid,
        stack: error.stack,
      });

      return [];
    }
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; responseTime?: number }> {
    const startTime = Date.now();

    try {
      // Use a well-known release for health check
      const testMbid = 'b13569d2-b4c7-4e4b-a7a7-6b4c5a0e5e5e'; // Example MBID

      await axios.get(`${this.baseUrl}/release/${testMbid}?fmt=json`, {
        headers: {
          'User-Agent': this.userAgent,
        },
        timeout: 5000,
      });

      const responseTime = Date.now() - startTime;
      return { status: 'healthy', responseTime };
    } catch (error) {
      this.logger.warn('MusicBrainz health check failed', {
        error: error.message,
        responseTime: Date.now() - startTime,
      });

      return { status: 'unhealthy' };
    }
  }
}
