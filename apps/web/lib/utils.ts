import { clsx, type ClassValue } from 'clsx';
import { formatDistanceToNow, format, isPast } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function timeAgo(date: string | Date) {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatDate(date: string | Date) {
  return format(new Date(date), 'MMM d, yyyy');
}

export function isOverdue(date: string | Date | null) {
  if (!date) return false;
  return isPast(new Date(date));
}

export function getInitials(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export const LABEL_COLORS = [
  { label: 'Engineering', bg: 'bg-teal-50',   text: 'text-teal-700',   border: 'border-teal-200' },
  { label: 'Design',      bg: 'bg-purple-50',  text: 'text-purple-700', border: 'border-purple-200' },
  { label: 'Growth',      bg: 'bg-amber-50',   text: 'text-amber-700',  border: 'border-amber-200' },
  { label: 'Bug',         bg: 'bg-red-50',     text: 'text-red-700',    border: 'border-red-200' },
  { label: 'Done',        bg: 'bg-green-50',   text: 'text-green-700',  border: 'border-green-200' },
] as const;
