import type { Book } from '../types/book';
import { Card, CardBody } from './Card';
import { Image as ImageIcon, BookOpen, Quote as QuoteIcon } from 'lucide-react';

interface BookCardProps {
    book: Book;
    onClick: (book: Book) => void;
}

export function BookCard({ book, onClick }: BookCardProps) {
    return (
        <Card
            hoverable
            onClick={() => onClick(book)}
            style={{ cursor: 'pointer', height: '100%', display: 'flex', flexDirection: 'column' }}
            className="animate-fade-in"
        >
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                {book.coverUrl ? (
                    <div style={{
                        height: '160px',
                        width: '100%',
                        backgroundImage: `url(${book.coverUrl})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        borderBottom: '1px solid var(--border-color)'
                    }} />
                ) : (
                    <div style={{
                        height: '160px',
                        width: '100%',
                        backgroundColor: 'var(--bg-tertiary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderBottom: '1px solid var(--border-color)',
                        color: 'var(--text-tertiary)'
                    }}>
                        <ImageIcon size={40} opacity={0.5} />
                    </div>
                )}

                <CardBody style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                    <h3 style={{
                        fontSize: '1.125rem',
                        marginBottom: '0.25rem',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                    }}>
                        {book.title}
                    </h3>
                    <p style={{
                        fontSize: '0.875rem',
                        color: 'var(--text-secondary)',
                        marginBottom: '1rem'
                    }}>
                        {book.author}
                    </p>

                    <div style={{ marginTop: 'auto', display: 'flex', gap: '0.5rem' }}>
                        {book.notes && (
                            <span style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                fontSize: '0.75rem',
                                color: 'var(--accent-primary)',
                                backgroundColor: 'var(--accent-light)',
                                padding: '0.25rem 0.5rem',
                                borderRadius: 'var(--radius-sm)'
                            }}>
                                <BookOpen size={12} /> Có ghi chú
                            </span>
                        )}
                        {book.quotes && book.quotes.length > 0 && (
                            <span style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.25rem',
                                fontSize: '0.75rem',
                                color: '#8b5cf6',
                                backgroundColor: '#ede9fe',
                                padding: '0.25rem 0.5rem',
                                borderRadius: 'var(--radius-sm)'
                            }}>
                                <QuoteIcon size={12} /> {book.quotes.length}
                            </span>
                        )}
                    </div>
                </CardBody>
            </div>
        </Card>
    );
}
