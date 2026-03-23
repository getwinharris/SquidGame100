const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('squidgame_token', token);
    } else {
      localStorage.removeItem('squidgame_token');
    }
  }

  getToken(): string | null {
    if (!this.token) {
      this.token = localStorage.getItem('squidgame_token');
    }
    return this.token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    const token = this.getToken();
    if (token) {
      (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('API Error:', error);
      return { success: false, error: 'Network error' };
    }
  }

  async register(phone: string): Promise<ApiResponse<{ message: string; otp?: string }>> {
    return this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  }

  async login(phone: string, otp: string): Promise<ApiResponse<{ user: any; token: string }>> {
    const response = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone, otp }),
    });

    if (response.success && response.data?.token) {
      this.setToken(response.data.token);
    }

    return response;
  }

  async getMe(): Promise<ApiResponse<any>> {
    return this.request('/api/user/me');
  }

  async updateUpi(upiId: string): Promise<ApiResponse<void>> {
    return this.request('/api/user/upi', {
      method: 'PUT',
      body: JSON.stringify({ upi_id: upiId }),
    });
  }

  async getBalance(): Promise<ApiResponse<{ balance: number }>> {
    return this.request('/api/wallet/balance');
  }

  async createTopup(amount: number): Promise<ApiResponse<any>> {
    return this.request('/api/wallet/topup', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  }

  async requestWithdrawal(amount: number): Promise<ApiResponse<any>> {
    return this.request('/api/wallet/withdraw', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  }

  async getActivePool(entryFee?: number): Promise<ApiResponse<any>> {
    const query = entryFee ? `?entry_fee=${entryFee}` : '';
    return this.request(`/api/pools/active${query}`);
  }

  async getPoolDetails(poolId: string): Promise<ApiResponse<any>> {
    return this.request(`/api/pools/${poolId}`);
  }

  async bookSeat(poolId: string, seatNumber: number): Promise<ApiResponse<any>> {
    return this.request('/api/pools/book', {
      method: 'POST',
      body: JSON.stringify({ pool_id: poolId, seat_number: seatNumber }),
    });
  }

  async getPoolHistory(): Promise<ApiResponse<any[]>> {
    return this.request('/api/pools/history');
  }

  async getAdminStats(): Promise<ApiResponse<any>> {
    return this.request('/api/admin/stats');
  }

  logout() {
    this.setToken(null);
  }
}

export const api = new ApiClient();
