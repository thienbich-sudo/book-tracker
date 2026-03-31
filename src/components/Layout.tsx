import React, { useState } from 'react';
import { BookOpen, Search, Settings } from 'lucide-react';
import { SettingsModal } from './SettingsModal';

interface LayoutProps {
    children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            <header className="app-header">
                <div className="container" style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="app-title" style={{ gap: '0.5rem' }}>
                        <BookOpen size={24} strokeWidth={2.5} color="var(--accent-primary)" />
                        <h1 style={{ fontSize: '1.25rem', margin: 0, display: 'none' }} className="md-block">Luminescence</h1>
                        <style>{`.md-block { display: block !important; } @media (max-width: 640px) { .md-block { display: none !important; } }`}</style>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1, maxWidth: '400px', margin: '0 1rem' }}>
                        <div style={{ position: 'relative', width: '100%' }}>
                            <Search
                                size={16}
                                style={{
                                    position: 'absolute',
                                    left: '12px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    color: 'var(--text-tertiary)'
                                }}
                            />
                            <input
                                type="text"
                                placeholder="Tìm tựa sách..."
                                className="form-input"
                                style={{
                                    paddingLeft: '2.5rem',
                                    borderRadius: '999px',
                                    paddingTop: '0.5rem',
                                    paddingBottom: '0.5rem',
                                    backgroundColor: 'var(--bg-tertiary)',
                                    border: 'none',
                                    width: '100%',
                                    fontSize: '0.875rem'
                                }}
                            />
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button
                            onClick={() => setIsSettingsOpen(true)}
                            style={{
                                color: 'var(--text-secondary)',
                                padding: '8px',
                                borderRadius: '50%',
                                display: 'flex',
                                backgroundColor: 'transparent',
                                border: 'none',
                                cursor: 'pointer',
                                transition: 'color 0.2s, background-color 0.2s'
                            }}
                            className="hover-lift"
                            title="Cài đặt hệ thống"
                            onMouseOver={(e) => {
                                e.currentTarget.style.color = 'var(--text-primary)';
                                e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                            }}
                            onMouseOut={(e) => {
                                e.currentTarget.style.color = 'var(--text-secondary)';
                                e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                        >
                            <Settings size={20} />
                        </button>
                    </div>
                </div>
            </header>

            <main className="main-content container animate-fade-in" style={{ flexGrow: 1 }}>
                {children}
            </main>

            <footer style={{
                padding: '2rem 0',
                borderTop: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--text-secondary)',
                textAlign: 'center',
                fontSize: '0.875rem'
            }}>
                <div className="container">
                    <p>© {new Date().getFullYear()} Luminescence Book Tracker. Thiết kế với React & Vite.</p>
                </div>
            </footer>

            <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
        </div>
    );
}
