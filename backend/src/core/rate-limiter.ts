export interface QueuedRequest<T> {
  execute: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (error: Error) => void;
  priority: number;
  timestamp: number;
}

export class RateLimiter {
  private queue: QueuedRequest<any>[] = [];
  private processing = false;
  private requestCount = 0;
  private windowStart = Date.now();
  private readonly maxRequestsPerMinute: number;
  private readonly windowMs = 60000; // 1 minute

  constructor(maxRequestsPerMinute = 200) {
    this.maxRequestsPerMinute = maxRequestsPerMinute;
  }

  async enqueue<T>(
    execute: () => Promise<T>,
    priority: number = 0
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({
        execute,
        resolve,
        reject,
        priority,
        timestamp: Date.now(),
      });

      // Sort by priority (higher first), then by timestamp (older first)
      this.queue.sort((a, b) => {
        if (a.priority !== b.priority) {
          return b.priority - a.priority;
        }
        return a.timestamp - b.timestamp;
      });

      this.processQueue();
    });
  }

  private async processQueue(): Promise<void> {
    if (this.processing || this.queue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.queue.length > 0) {
      // Reset window if needed
      const now = Date.now();
      if (now - this.windowStart >= this.windowMs) {
        this.requestCount = 0;
        this.windowStart = now;
      }

      // Check if we've hit the rate limit
      if (this.requestCount >= this.maxRequestsPerMinute) {
        const waitTime = this.windowMs - (now - this.windowStart);
        await new Promise((resolve) => setTimeout(resolve, waitTime));
        this.requestCount = 0;
        this.windowStart = Date.now();
      }

      const request = this.queue.shift();
      if (!request) break;

      try {
        this.requestCount++;
        const result = await request.execute();
        request.resolve(result);
      } catch (error) {
        request.reject(error as Error);
      }

      // Small delay between requests to spread them out
      await new Promise((resolve) => setTimeout(resolve, 300));
    }

    this.processing = false;
  }

  getStats() {
    return {
      queueLength: this.queue.length,
      requestCount: this.requestCount,
      windowStart: this.windowStart,
      maxRequests: this.maxRequestsPerMinute,
    };
  }
}

export const rateLimiter = new RateLimiter(200);
