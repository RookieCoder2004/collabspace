import { cn, getInitials } from '@/lib/utils';
import Image from 'next/image';

interface Props {
  name: string;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const sizes = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-7 h-7 text-xs',
  md: 'w-8 h-8 text-sm',
  lg: 'w-10 h-10 text-base',
};

const pxSizes = { xs: 24, sm: 28, md: 32, lg: 40 };

export function Avatar({ name, avatarUrl, size = 'sm', className }: Props) {
  const base = cn('rounded-full flex items-center justify-center font-medium flex-shrink-0', sizes[size], className);

  if (avatarUrl) {
    return (
      <div className={cn(base, 'overflow-hidden bg-gray-100')}>
        <Image src={avatarUrl} alt={name} width={pxSizes[size]} height={pxSizes[size]} className="object-cover" />
      </div>
    );
  }

  return (
    <div className={cn(base, 'bg-brand-50 text-brand-600')}>
      {getInitials(name)}
    </div>
  );
}
