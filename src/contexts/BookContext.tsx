import { createContext, useContext, type ReactNode } from 'react';
import type { Book, BookStatus, Quote } from '../types/book';
import { useLocalStorage } from '../hooks/useLocalStorage';

interface BookContextType {
    books: Book[];
    addBook: (title: string, author: string, coverUrl?: string) => void;
    updateBookStatus: (id: string, status: BookStatus) => void;
    deleteBook: (id: string) => void;
    updateBookNotes: (id: string, notes: string) => void;
    addQuote: (bookId: string, text: string, page?: string) => void;
    deleteQuote: (bookId: string, quoteId: string) => void;
    updateBookCover: (id: string, coverUrl: string) => void;
    syncCalibreBooks: (calibreBooks: any[]) => void;
    addChapter: (bookId: string, title: string, summary: string) => void;
    updateChapter: (bookId: string, chapterId: string, title: string, summary: string) => void;
    deleteChapter: (bookId: string, chapterId: string) => void;
    loading: boolean;
}

const BookContext = createContext<BookContextType | undefined>(undefined);

export function BookProvider({ children }: { children: ReactNode }) {
    const [books, setBooks] = useLocalStorage<Book[]>('book-tracker-data', []);

    const addBook = (title: string, author: string, coverUrl?: string) => {
        const newBook: Book = {
            id: crypto.randomUUID(),
            title,
            author,
            coverUrl,
            status: 'TO_READ',
            notes: '',
            quotes: [],
            dateAdded: Date.now(),
        };
        setBooks([...books, newBook]);
    };

    const syncCalibreBooks = (calibreBooks: any[]) => {
        const newBooks = [...books];
        let addedCount = 0;

        calibreBooks.forEach(cb => {
            // Check if we already have this calibre ID
            const existingIndex = newBooks.findIndex(b => b.calibreId === cb.id);

            if (existingIndex === -1) {
                // New book
                newBooks.push({
                    id: crypto.randomUUID(),
                    title: cb.title,
                    author: cb.authors && cb.authors.length > 0 ? cb.authors.join(', ') : 'Unknown',
                    coverUrl: cb.coverUrl,
                    status: 'TO_READ',
                    notes: '',
                    quotes: [],
                    dateAdded: Date.now(),
                    calibreId: cb.id,
                    epubUrl: cb.epubUrl,
                });
                addedCount++;
            } else {
                // Existing book - update missing metadata like epubUrl
                const existingBook = newBooks[existingIndex];
                let updated = false;

                if (!existingBook.epubUrl && cb.epubUrl) {
                    existingBook.epubUrl = cb.epubUrl;
                    updated = true;
                }
                if (!existingBook.coverUrl && cb.coverUrl) {
                    existingBook.coverUrl = cb.coverUrl;
                    updated = true;
                }

                if (updated) {
                    newBooks[existingIndex] = { ...existingBook };
                    addedCount++; // piggyback on addedCount to force state update check
                }
            }
        });

        if (addedCount > 0) {
            setBooks(newBooks);
        }
        return addedCount;
    };

    const updateBookStatus = (id: string, status: BookStatus) => {
        setBooks(
            books.map((book) => {
                if (book.id === id) {
                    return {
                        ...book,
                        status,
                        dateCompleted: status === 'READ' && book.status !== 'READ' ? Date.now() : book.dateCompleted,
                    };
                }
                return book;
            })
        );
    };

    const deleteBook = (id: string) => {
        setBooks(books.filter((book) => book.id !== id));
    };

    const updateBookNotes = (id: string, notes: string) => {
        setBooks(
            books.map((book) => (book.id === id ? { ...book, notes } : book))
        );
    };

    const addQuote = (bookId: string, text: string, page?: string) => {
        const newQuote: Quote = {
            id: crypto.randomUUID(),
            text,
            page,
            createdAt: Date.now(),
        };
        setBooks(
            books.map((book) =>
                book.id === bookId
                    ? { ...book, quotes: [...book.quotes, newQuote] }
                    : book
            )
        );
    };

    const deleteQuote = (bookId: string, quoteId: string) => {
        setBooks(
            books.map((book) =>
                book.id === bookId
                    ? { ...book, quotes: book.quotes.filter((q) => q.id !== quoteId) }
                    : book
            )
        );
    };

    const updateBookCover = (id: string, coverUrl: string) => {
        setBooks(
            books.map((book) => (book.id === id ? { ...book, coverUrl } : book))
        );
    };

    const addChapter = (bookId: string, title: string, summary: string) => {
        setBooks(
            books.map((book) => {
                if (book.id === bookId) {
                    const newChapter = {
                        id: crypto.randomUUID(),
                        title,
                        summary,
                        order: (book.chapters?.length || 0) + 1,
                    };
                    return {
                        ...book,
                        chapters: [...(book.chapters || []), newChapter],
                    };
                }
                return book;
            })
        );
    };

    const updateChapter = (bookId: string, chapterId: string, title: string, summary: string) => {
        setBooks(
            books.map((book) => {
                if (book.id === bookId) {
                    return {
                        ...book,
                        chapters: book.chapters?.map(ch =>
                            ch.id === chapterId ? { ...ch, title, summary } : ch
                        ),
                    };
                }
                return book;
            })
        );
    };

    const deleteChapter = (bookId: string, chapterId: string) => {
        setBooks(
            books.map((book) => {
                if (book.id === bookId) {
                    return {
                        ...book,
                        chapters: book.chapters?.filter(ch => ch.id !== chapterId),
                    };
                }
                return book;
            })
        );
    };

    return (
        <BookContext.Provider
            value={{
                books,
                addBook,
                updateBookStatus,
                deleteBook,
                updateBookNotes,
                addQuote,
                deleteQuote,
                updateBookCover,
                syncCalibreBooks,
                addChapter,
                updateChapter,
                deleteChapter,
                loading: false
            }}
        >
            {children}
        </BookContext.Provider>
    );
}

export function useBooks() {
    const context = useContext(BookContext);
    if (context === undefined) {
        throw new Error('useBooks must be used within a BookProvider');
    }
    return context;
}
