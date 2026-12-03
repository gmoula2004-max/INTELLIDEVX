import React from 'react';
import { Badge } from './Badge';

export interface StatusBadgeProps {
  status: string;
  size?: 'xs' | 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const normalized = status.toLowerCase();

  if (normalized.includes('active') || normalized.includes('good') || normalized.includes('passed') || normalized.includes('completed') || normalized.includes('healthy') || normalized.includes('optimal') || normalized.includes('success')) {
    return <Badge variant="emerald" size={size} dot>{status}</Badge>;
  }
  if (normalized.includes('processing') || normalized.includes('running') || normalized.includes('in progress')) {
    return <Badge variant="cyan" size={size} dot>{status}</Badge>;
  }
  if (normalized.includes('warning') || normalized.includes('medium') || normalized.includes('in review') || normalized.includes('draft') || normalized.includes('pending') || normalized.includes('needs review') || normalized.includes('queued')) {
    return <Badge variant="amber" size={size} dot>{status}</Badge>;
  }
  if (normalized.includes('critical') || normalized.includes('failed') || normalized.includes('error') || normalized.includes('high')) {
    return <Badge variant="rose" size={size} dot>{status}</Badge>;
  }
  if (normalized.includes('simulated') || normalized.includes('ai')) {
    return <Badge variant="purple" size={size} dot>{status}</Badge>;
  }
  if (normalized.includes('low') || normalized.includes('idle') || normalized.includes('planned')) {
    return <Badge variant="blue" size={size} dot>{status}</Badge>;
  }

  return <Badge variant="slate" size={size}>{status}</Badge>;
};
