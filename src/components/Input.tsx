import React, { type InputHTMLAttributes, forwardRef } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    hint?: string;
    fullWidth?: boolean;
    icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ className = '', label, error, hint, fullWidth = true, id, icon, ...props }, ref) => {
        const generatedId = id || React.useId();

        return (
            <div className={`form-group ${fullWidth ? 'w-full' : ''}`}>
                {label && (
                    <label htmlFor={generatedId} className="form-label">
                        {label}
                        {props.required && <span style={{ color: '#ef4444', marginLeft: '0.25rem' }}>*</span>}
                    </label>
                )}

                <div style={{ position: 'relative' }}>
                    {icon && (
                        <div style={{
                            position: 'absolute',
                            left: '12px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: 'var(--text-tertiary)',
                            display: 'flex',
                            alignItems: 'center',
                            pointerEvents: 'none'
                        }}>
                            {icon}
                        </div>
                    )}
                    <input
                        id={generatedId}
                        ref={ref}
                        className={`form-input ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''} ${className}`}
                        style={{
                            ...error ? { borderColor: '#ef4444' } : {},
                            ...(icon ? { paddingLeft: '2.5rem' } : {})
                        }}
                        {...props}
                    />
                </div>

                {error && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        {error}
                    </p>
                )}

                {hint && !error && (
                    <p style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        {hint}
                    </p>
                )}
            </div>
        );
    }
);

Input.displayName = 'Input';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string;
    error?: string;
    hint?: string;
    fullWidth?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className = '', label, error, hint, fullWidth = true, id, ...props }, ref) => {
        const generatedId = id || React.useId();

        return (
            <div className={`form-group ${fullWidth ? 'w-full' : ''}`}>
                {label && (
                    <label htmlFor={generatedId} className="form-label">
                        {label}
                        {props.required && <span style={{ color: '#ef4444', marginLeft: '0.25rem' }}>*</span>}
                    </label>
                )}

                <textarea
                    id={generatedId}
                    ref={ref}
                    className={`form-input ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-200' : ''} ${className}`}
                    style={{ minHeight: '100px', resize: 'vertical', ...(error ? { borderColor: '#ef4444' } : {}) }}
                    {...props}
                />

                {error && (
                    <p style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        {error}
                    </p>
                )}

                {hint && !error && (
                    <p style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                        {hint}
                    </p>
                )}
            </div>
        );
    }
);

Textarea.displayName = 'Textarea';
