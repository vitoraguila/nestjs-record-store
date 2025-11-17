import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface Record {
  _id: string;
  artist: string;
  album: string;
  price: number;
  qty: number;
  format: 'Vinyl' | 'CD' | 'Cassette' | 'Digital';
  category: 'Rock' | 'Pop' | 'Jazz' | 'Indie' | 'Alternative' | 'Classical' | 'Hip-Hop';
  mbid?: string;
  tracklist?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RecordFormData {
  artist: string;
  album: string;
  price: number;
  qty: number;
  format: string;
  category: string;
  mbid?: string;
}

export interface RecordsResponse {
  data: Record[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface GetRecordsParams {
  page?: number;
  limit?: number;
  q?: string;
  artist?: string;
  album?: string;
  format?: string;
  category?: string;
}

export class RecordAPI {
  static async getRecords(params: GetRecordsParams = {}): Promise<RecordsResponse> {
    const response = await axios.get(`${API_BASE}/records`, { params });
    return response.data;
  }

  static async createRecord(data: RecordFormData): Promise<Record> {
    const response = await axios.post(`${API_BASE}/records`, data);
    return response.data;
  }

  static async updateRecord(id: string, data: Partial<RecordFormData>): Promise<Record> {
    const response = await axios.put(`${API_BASE}/records/${id}`, data);
    return response.data;
  }
}