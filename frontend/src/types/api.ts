import type { ComponentType } from 'react';

export interface ApiHealthResponse {
  status: string;
  service: string;
  version: string;
  details: string;
}

export interface ApiError {
  status: number;
  message: string;
  raw?: unknown;
}

export interface NavItem {
  name: string;
  path: string;
  icon: ComponentType<{ className?: string }>;
}

