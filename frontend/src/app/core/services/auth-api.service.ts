import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { BaseApiService } from './base-api.service';
import { User } from '../models/user.model';
import { APP_CONSTANTS } from '../constants/app.constants';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name?: string;
}

export interface LoginResponse {
  token: string;
  user: User;
  success?: boolean;
  message?: string;
}

export interface RegisterResponse {
  message: string;
}

export interface UserStatusResponse {
  isBlocked: boolean;
  email?: string;
}

/**
 * Auth API Service
 * Handles authentication-related API calls
 */
@Injectable({
  providedIn: 'root'
})
export class AuthApiService extends BaseApiService {
  login(payload: LoginPayload): Observable<LoginResponse> {
    return this.post<LoginResponse>(APP_CONSTANTS.API_ENDPOINTS.AUTH_LOGIN, payload).pipe(
      map((response) => {
        // Check if backend returned success: false with BLOCKED_USER message
        if (response.success === false && response.message === 'BLOCKED_USER') {
          throw new Error('BLOCKED_USER');
        }
        return response;
      }),
      catchError((error) => {
        // Re-throw BLOCKED_USER error to be handled by login component
        if (error.message === 'BLOCKED_USER') {
          return throwError(() => new Error('BLOCKED_USER'));
        }
        return throwError(() => error);
      })
    );
  }

  register(payload: RegisterPayload): Observable<RegisterResponse> {
    return this.post<RegisterResponse>(APP_CONSTANTS.API_ENDPOINTS.AUTH_REGISTER, payload);
  }

  checkUserStatus(): Observable<UserStatusResponse> {
    return this.get<UserStatusResponse>(APP_CONSTANTS.API_ENDPOINTS.AUTH_CHECK_STATUS);
  }
}


