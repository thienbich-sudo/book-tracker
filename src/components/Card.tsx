import { type HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    hoverable?: boolean;
    glass?: boolean;
}

export function Card({ children, className = '', hoverable = false, glass = false, style, ...props }: CardProps) {
    const baseClasses = 'bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden';
    const hoverClasses = hoverable ? 'hover-lift' : '';
    const glassClasses = glass ? 'glass' : '';

    return (
        <div
            className={`${baseClasses} ${hoverClasses} ${glassClasses} ${className}`}
            style={{
                backgroundColor: glass ? 'transparent' : 'var(--bg-secondary)',
                borderRadius: 'var(--radius-xl)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-sm)',
                overflow: 'hidden',
                ...style
            }}
            {...props}
        >
            {children}
        </div>
    );
}

export function CardHeader({ children, className = '', style, ...props }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={`px-6 py-4 border-b border-gray-100 ${className}`}
            style={{
                padding: '1.5rem',
                borderBottom: '1px solid var(--border-color)',
                ...style
            }}
            {...props}
        >
            {children}
        </div>
    );
}

export function CardBody({ children, className = '', style, ...props }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={`p-6 ${className}`}
            style={{
                padding: '1.5rem',
                ...style
            }}
            {...props}
        >
            {children}
        </div>
    );
}

export function CardFooter({ children, className = '', style, ...props }: HTMLAttributes<HTMLDivElement>) {
    return (
        <div
            className={`px-6 py-4 border-t border-gray-100 bg-gray-50/50 ${className}`}
            style={{
                padding: '1rem 1.5rem',
                borderTop: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-tertiary)',
                ...style
            }}
            {...props}
        >
            {children}
        </div>
    );
}
