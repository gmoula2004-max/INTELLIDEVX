import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'secondary' | 'interactive';
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  className = '',
  ...props
}) => {
  const baseStyles = 'rounded-xl transition-all border';

  const variantStyles = {
    default: 'bg-app-panel border-app-standard text-app-primary shadow-sm',
    elevated: 'bg-app-panel border-app-standard text-app-primary shadow-md',
    secondary: 'bg-app-elevated border-app-subtle text-app-secondary',
    interactive: 'bg-app-panel border-app-standard hover:border-indigo-500/50 hover:bg-app-hover cursor-pointer'
  };

  return (
    <div className={`${baseStyles} ${variantStyles[variant]} ${className}`} {...props}>
      {children}
    </div>
  );
};
