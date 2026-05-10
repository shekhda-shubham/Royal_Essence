import { Injectable } from '@angular/core';
import { ConfigService } from './config.service';

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

/**
 * Logger Service
 * Centralized logging with different log levels
 */
@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  private logLevel: LogLevel;

  constructor(private configService: ConfigService) {
    this.logLevel = this.configService.isProduction ? LogLevel.ERROR : LogLevel.DEBUG;
  }

  debug(message: string, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      console.debug(`[DEBUG] ${message}`, ...args);
    }
  }

  info(message: string, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.INFO)) {
      console.info(`[INFO] ${message}`, ...args);
    }
  }

  warn(message: string, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.WARN)) {
      console.warn(`[WARN] ${message}`, ...args);
    }
  }

  error(message: string, error?: Error | unknown, ...args: unknown[]): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      console.error(`[ERROR] ${message}`, error, ...args);
      
      // In production, you might want to send errors to an error tracking service
      if (this.configService.enableErrorReporting && this.configService.isProduction) {
        // TODO: Integrate with error tracking service (e.g., Sentry, LogRocket)
        this.reportError(message, error);
      }
    }
  }

  private shouldLog(level: LogLevel): boolean {
    return this.configService.enableLogging && level >= this.logLevel;
  }

  private reportError(message: string, error?: Error | unknown): void {
    // Placeholder for error reporting service integration
    // Example: Sentry.captureException(error);
  }
}


