import { Test, TestingModule } from '@nestjs/testing';
import { Logger } from '@nestjs/common';
import axios from 'axios';
import { MusicBrainzService, MusicBrainzNotFoundError } from './musicbrainz.service';
import { ExternalServiceException, ValidationException, RateLimitException } from '../exceptions';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('MusicBrainzService', () => {
  let service: MusicBrainzService;
  let logger: jest.Mocked<Logger>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [MusicBrainzService],
    }).compile();

    service = module.get<MusicBrainzService>(MusicBrainzService);
    logger = { log: jest.fn(), warn: jest.fn(), error: jest.fn() } as any;
    (service as any).logger = logger;
    jest.clearAllMocks();
  });

  describe('getTracklist', () => {
    const validMbid = '12345678-1234-1234-1234-123456789012';
    const mockResponse = {
      data: {
        id: validMbid,
        title: 'Test Album',
        media: [
          {
            tracks: [
              { recording: { title: 'Track 1', length: 180000 }, position: 1 },
              { recording: { title: 'Track 2', length: 200000 }, position: 2 },
            ],
          },
        ],
      },
    };

    it('should return track titles for valid MBID', async () => {
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.getTracklist(validMbid);

      expect(result).toEqual(['Track 1', 'Track 2']);
      expect(logger.log).toHaveBeenCalledWith(`Successfully fetched 2 tracks for MBID: ${validMbid}`);
    });

    it('should return empty array on error and log warning', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Network error'));

      jest.spyOn(global, 'setTimeout').mockImplementation((callback: any) => {
        callback();
        return {} as any;
      });

      const result = await service.getTracklist(validMbid);

      expect(result).toEqual([]);
      expect(logger.warn).toHaveBeenLastCalledWith(
        `Failed to fetch tracklist for MBID ${validMbid}`,
        expect.objectContaining({ 
          error: expect.stringContaining('Network error while fetching MBID'), 
          mbid: validMbid, 
          stack: expect.any(String) 
        }),
      );
    });
  });

  describe('getTracklistDetailed', () => {
    const validMbid = '12345678-1234-1234-1234-123456789012';
    const mockResponse = {
      data: {
        id: validMbid,
        title: 'Test Album',
        media: [
          {
            tracks: [
              { recording: { title: 'Track 1', length: 180000 }, position: 1 },
              { recording: { title: 'Track 2', length: 200000 }, position: 2 },
            ],
          },
        ],
      },
    };

    it('should return detailed track information', async () => {
      mockedAxios.get.mockResolvedValue(mockResponse);

      const result = await service.getTracklistDetailed(validMbid);

      expect(result).toEqual([
        { title: 'Track 1', position: 1, length: 180000 },
        { title: 'Track 2', position: 2, length: 200000 },
      ]);
    });

    it('should throw ValidationException for invalid MBID', async () => {
      const invalidMbid = 'invalid';

      await expect(service.getTracklistDetailed(invalidMbid)).rejects.toThrow(ValidationException);
    });

    it('should throw ValidationException for empty MBID', async () => {
      await expect(service.getTracklistDetailed('')).rejects.toThrow(ValidationException);
    });

    it('should throw ValidationException for null MBID', async () => {
      await expect(service.getTracklistDetailed(null as any)).rejects.toThrow(ValidationException);
    });
  });

  describe('error handling', () => {
    const validMbid = '12345678-1234-1234-1234-123456789012';

    it('should throw MusicBrainzNotFoundError for 404 response', async () => {
      mockedAxios.get.mockRejectedValue({
        response: { status: 404 },
        message: 'Not found',
      });

      jest.spyOn(global, 'setTimeout').mockImplementation((callback: any) => {
        callback();
        return {} as any;
      });

      await expect(service.getTracklistDetailed(validMbid)).rejects.toThrow(MusicBrainzNotFoundError);
    });

    it('should throw RateLimitException for 429 response', async () => {
      mockedAxios.get.mockRejectedValue({
        response: {
          status: 429,
          headers: { 'retry-after': '60' },
        },
        message: 'Rate limited',
      });

      jest.spyOn(global, 'setTimeout').mockImplementation((callback: any) => {
        callback();
        return {} as any;
      });

      await expect(service.getTracklistDetailed(validMbid)).rejects.toThrow(RateLimitException);
    });

    it('should throw ExternalServiceException for 503 response', async () => {
      mockedAxios.get.mockRejectedValue({
        response: { status: 503 },
        message: 'Service unavailable',
      });

      jest.spyOn(global, 'setTimeout').mockImplementation((callback: any) => {
        callback();
        return {} as any;
      });

      await expect(service.getTracklistDetailed(validMbid)).rejects.toThrow(ExternalServiceException);
    });

    it('should throw ExternalServiceException for network errors', async () => {
      mockedAxios.get.mockRejectedValue({
        message: 'Network error',
      });

      jest.spyOn(global, 'setTimeout').mockImplementation((callback: any) => {
        callback();
        return {} as any;
      });

      await expect(service.getTracklistDetailed(validMbid)).rejects.toThrow(ExternalServiceException);
    });
  });

  describe('retry mechanism', () => {
    const validMbid = '12345678-1234-1234-1234-123456789012';

    it('should retry on failure and eventually succeed', async () => {
      const mockResponse = {
        data: {
          id: validMbid,
          title: 'Test Album',
          media: [{ tracks: [{ recording: { title: 'Track 1' }, position: 1 }] }],
        },
      };

      mockedAxios.get
        .mockRejectedValueOnce({ response: { status: 503 } })
        .mockRejectedValueOnce({ response: { status: 503 } })
        .mockResolvedValue(mockResponse);

      jest.spyOn(global, 'setTimeout').mockImplementation((callback: any) => {
        callback();
        return {} as any;
      });

      const result = await service.getTracklistDetailed(validMbid);

      expect(result).toEqual([{ title: 'Track 1', position: 1, length: undefined }]);
      expect(mockedAxios.get).toHaveBeenCalledTimes(3);
    });

    it('should respect retry-after header for 429 responses', async () => {
      mockedAxios.get.mockRejectedValue({
        response: {
          status: 429,
          headers: { 'retry-after': '1' },
        },
      });

      jest.spyOn(global, 'setTimeout').mockImplementation((callback: any) => {
        callback();
        return {} as any;
      });

      await expect(service.getTracklistDetailed(validMbid)).rejects.toThrow(RateLimitException);

      expect(mockedAxios.get).toHaveBeenCalledTimes(4);
    }, 10000);
  });

  describe('response parsing', () => {
    const validMbid = '12345678-1234-1234-1234-123456789012';

    it('should handle empty media array', async () => {
      mockedAxios.get.mockResolvedValue({
        data: {
          id: validMbid,
          title: 'Test Album',
          media: [],
        },
      });

      const result = await service.getTracklistDetailed(validMbid);

      expect(result).toEqual([]);
    });

    it('should handle missing tracks in media', async () => {
      mockedAxios.get.mockResolvedValue({
        data: {
          id: validMbid,
          title: 'Test Album',
          media: [{}],
        },
      });

      const result = await service.getTracklistDetailed(validMbid);

      expect(result).toEqual([]);
    });

    it('should skip tracks without recording titles', async () => {
      mockedAxios.get.mockResolvedValue({
        data: {
          id: validMbid,
          title: 'Test Album',
          media: [
            {
              tracks: [
                { recording: { title: 'Valid Track' }, position: 1 },
                { recording: {}, position: 2 },
                { position: 3 },
              ],
            },
          ],
        },
      });

      const result = await service.getTracklistDetailed(validMbid);

      expect(result).toEqual([{ title: 'Valid Track', position: 1, length: undefined }]);
    });

    it('should handle invalid response structure gracefully', async () => {
      mockedAxios.get.mockResolvedValue({
        data: null,
      });

      const result = await service.getTracklistDetailed(validMbid);

      expect(result).toEqual([]);
      expect(logger.warn).toHaveBeenCalledWith(
        `Invalid response structure for MBID ${validMbid}`,
        expect.objectContaining({ data: null }),
      );
    });

    it('should handle parsing errors gracefully', async () => {
      mockedAxios.get.mockResolvedValue({
        data: {
          id: validMbid,
          title: 'Test Album',
          media: [
            {
              tracks: [
                { 
                  recording: { 
                    get title() { 
                      throw new Error('Parse error'); 
                    } 
                  }, 
                  position: 1 
                },
              ],
            },
          ],
        },
      });

      const result = await service.getTracklistDetailed(validMbid);

      expect(result).toEqual([]);
      expect(logger.error).toHaveBeenCalledWith(
        `Failed to parse tracklist response for MBID ${validMbid}`,
        expect.objectContaining({ error: 'Parse error', mbid: validMbid }),
      );
    });
  });

  describe('healthCheck', () => {
    it('should return healthy status on successful request', async () => {
      mockedAxios.get.mockResolvedValue({ data: { status: 'ok' } });

      let callCount = 0;
      jest.spyOn(Date, 'now').mockImplementation(() => {
        callCount++;
        return callCount === 1 ? 1000 : 1100; // 100ms difference
      });

      const result = await service.healthCheck();

      expect(result.status).toBe('healthy');
      expect(result.responseTime).toBe(100);
    });

    it('should return unhealthy status on failed request', async () => {
      mockedAxios.get.mockRejectedValue(new Error('Service down'));

      const result = await service.healthCheck();

      expect(result.status).toBe('unhealthy');
      expect(result.responseTime).toBeUndefined();
      expect(logger.warn).toHaveBeenCalledWith(
        'MusicBrainz health check failed',
        expect.objectContaining({ error: 'Service down' }),
      );
    });
  });

  describe('backoff calculation', () => {
    it('should calculate exponential backoff delay', () => {
      const calculateBackoffDelay = (service as any).calculateBackoffDelay.bind(service);

      const delay1 = calculateBackoffDelay(1, { response: { status: 500 } });
      const delay2 = calculateBackoffDelay(2, { response: { status: 500 } });
      const delay3 = calculateBackoffDelay(3, { response: { status: 500 } });

      expect(delay1).toBeGreaterThan(1000);
      expect(delay2).toBeGreaterThan(delay1);
      expect(delay3).toBeGreaterThan(delay2);
      expect(delay3).toBeLessThanOrEqual(30000);
    });

    it('should use retry-after header for 429 responses', () => {
      const calculateBackoffDelay = (service as any).calculateBackoffDelay.bind(service);

      const delay = calculateBackoffDelay(1, {
        response: {
          status: 429,
          headers: { 'retry-after': '120' },
        },
      });

      expect(delay).toBeGreaterThan(120000);
      expect(delay).toBeLessThan(122000);
    });

    it('should use default retry-after when header is missing', () => {
      const calculateBackoffDelay = (service as any).calculateBackoffDelay.bind(service);

      const delay = calculateBackoffDelay(1, {
        response: {
          status: 429,
          headers: {},
        },
      });

      expect(delay).toBeGreaterThan(60000);
      expect(delay).toBeLessThan(62000);
    });
  });
});