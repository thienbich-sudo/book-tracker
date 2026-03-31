import { useState, useEffect } from 'react';
import type { Book, BookStatus } from '../types/book';
import { useBooks } from '../contexts/BookContext';
import { fetchCalibreBooks } from '../utils/calibreApi';
import { Layout } from './Layout';
import { Button } from './Button';
import { Modal } from './Modal';
import { Input } from './Input';
import { BookCard } from './BookCard';
import { BookDetailModal } from './BookDetailModal';
import { Plus, BookOpen, Clock, CheckCircle, Search as SearchIcon, Loader2, Sparkles } from 'lucide-react';
import { searchBooksAPI, type BookSearchResult } from '../utils/api';
import { useDebounce } from '../hooks/useDebounce';

export function Dashboard() {
    const { books, addBook, updateBookStatus, syncCalibreBooks } = useBooks();

    // Add Book Modal State
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newAuthor, setNewAuthor] = useState('');
    const [newCoverUrl, setNewCoverUrl] = useState('');

    // Calibre Sync State
    const [isSyncOpen, setIsSyncOpen] = useState(false);
    const [calibreUrl, setCalibreUrl] = useState('http://localhost:8080');
    const [isSyncing, setIsSyncing] = useState(false);
    const [syncMessage, setSyncMessage] = useState('');

    // Prologue State
    const [isPrologueOpen, setIsPrologueOpen] = useState(false);

    useEffect(() => {
        const hasSeenPrologue = localStorage.getItem('prologueSeen');
        if (!hasSeenPrologue) {
            setIsPrologueOpen(true);
        }
    }, []);

    const closePrologue = () => {
        localStorage.setItem('prologueSeen', 'true');
        setIsPrologueOpen(false);
    };

    // Selected book state
    const [selectedBook, setSelectedBook] = useState<Book | null>(null);

    // Drag state
    const [draggedBookId, setDraggedBookId] = useState<string | null>(null);

    // Smart Search State
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<BookSearchResult[]>([]);
    const [showResults, setShowResults] = useState(false);
    const debouncedSearchQuery = useDebounce(searchQuery, 700);

    // Filter books by status
    const toReadBooks = books.filter((b) => b.status === 'TO_READ');
    const readingBooks = books.filter((b) => b.status === 'CURRENTLY_READING');
    const readBooks = books.filter((b) => b.status === 'READ');

    const handleDisplayResultClick = (result: BookSearchResult) => {
        setNewTitle(result.title);
        setNewAuthor(result.author || 'Tác giả ẩn danh');
        if (result.coverUrl) {
            setNewCoverUrl(result.coverUrl);
        }
        setShowResults(false);
        setSearchQuery('');
    };

    // Trigger API search when debounced value changes
    useEffect(() => {
        const fetchBooks = async () => {
            if (!debouncedSearchQuery.trim()) {
                setSearchResults([]);
                setShowResults(false);
                setIsSearching(false);
                return;
            }

            setIsSearching(true);
            setShowResults(true);
            const results = await searchBooksAPI(debouncedSearchQuery);
            setSearchResults(results);
            setIsSearching(false);
        };

        fetchBooks();
    }, [debouncedSearchQuery]);

    const handleAddBook = (e: React.FormEvent) => {
        e.preventDefault();
        if (newTitle.trim() && newAuthor.trim()) {
            addBook(newTitle, newAuthor, newCoverUrl);
            setIsAddOpen(false);
            setNewTitle('');
            setNewAuthor('');
            setNewCoverUrl('');
            setSearchQuery('');
            setShowResults(false);
        }
    };

    const handleSyncCalibre = async () => {
        if (!calibreUrl) return;
        setIsSyncing(true);
        setSyncMessage('Đang kết nối tới Calibre Server...');

        try {
            const result = await fetchCalibreBooks();
            if (result.error) {
                setSyncMessage(`Lỗi: ${result.error}`);
            } else if (result.books.length === 0) {
                setSyncMessage('Không tìm thấy sách nào trên Server này.');
            } else {
                syncCalibreBooks(result.books);
                setSyncMessage(`Thành công! Đã đồng bộ ${result.books.length}/${result.total} quyển sách.`);
                setTimeout(() => {
                    setIsSyncOpen(false);
                    setSyncMessage('');
                }, 3000);
            }
        } catch (err: any) {
            setSyncMessage(`Lỗi kết nối: ${err.message}`);
        } finally {
            setIsSyncing(false);
        }
    };

    // Drag and drop handlers
    const handleDragStart = (e: React.DragEvent, id: string) => {
        setDraggedBookId(id);
        // Needed for Firefox
        e.dataTransfer.setData('text/plain', id);
        e.currentTarget.classList.add('opacity-50');
    };

    const handleDragEnd = (e: React.DragEvent) => {
        setDraggedBookId(null);
        e.currentTarget.classList.remove('opacity-50');
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault(); // Necessary to allow dropping
    };

    const handleDrop = (e: React.DragEvent, status: BookStatus) => {
        e.preventDefault();
        if (draggedBookId) {
            updateBookStatus(draggedBookId, status);
        }
        setDraggedBookId(null);
    };

    const renderColumn = (title: string, status: BookStatus, columnBooks: Book[], icon: React.ReactNode, count: number) => {
        return (
            <div
                className="animate-fade-in flex-1 glass"
                style={{
                    borderRadius: 'var(--radius-xl)',
                    display: 'flex',
                    flexDirection: 'column',
                    height: '100%',
                    overflow: 'hidden',
                    boxShadow: 'var(--shadow-lg)'
                }}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, status)}
            >
                <div style={{
                    padding: '1.25rem',
                    borderBottom: '1px solid rgba(var(--border-color), 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: 'rgba(var(--bg-primary), 0.5)'
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{
                            color: status === 'TO_READ' ? 'var(--status-to-read)' :
                                status === 'CURRENTLY_READING' ? 'var(--status-reading)' : 'var(--status-read)'
                        }}>
                            {icon}
                        </span>
                        <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>{title}</h2>
                    </div>
                    <span style={{
                        backgroundColor: 'var(--bg-tertiary)',
                        color: 'var(--text-secondary)',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '9999px',
                        fontSize: '0.875rem',
                        fontWeight: 500
                    }}>
                        {count}
                    </span>
                </div>

                <div style={{
                    padding: '1.25rem',
                    flexGrow: 1,
                    overflowY: 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1rem',
                    backgroundColor: 'transparent'
                }}>
                    {columnBooks.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                            {columnBooks.map(book => (
                                <div
                                    key={book.id}
                                    draggable
                                    onDragStart={(e) => handleDragStart(e, book.id)}
                                    onDragEnd={handleDragEnd}
                                >
                                    <BookCard book={book} onClick={setSelectedBook} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'var(--text-tertiary)',
                            textAlign: 'center',
                            padding: '2rem 1rem',
                            border: '1px dashed rgba(var(--border-color), 0.5)',
                            borderRadius: 'var(--radius-lg)'
                        }}>
                            <BookOpen size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
                            <p>Kéo thả sách vào đây</p>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <Layout>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h2 style={{ fontSize: '2.25rem', marginBottom: '0.25rem', fontWeight: 700 }} className="responsive-title">Thư viện của bạn (v2.0)</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', marginBottom: '0.5rem' }}>Quản lý và đồng bộ sách trực tuyến.</p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.25rem' }}>
                        <div className="slogan" style={{ marginTop: 0 }}>"Change your attitude, change your life."</div>
                        <button
                            onClick={() => setIsPrologueOpen(true)}
                            style={{ color: 'var(--accent-primary)', padding: '6px', borderRadius: '50%', display: 'flex', backgroundColor: 'var(--bg-secondary)', border: '1px solid rgba(var(--border-color), 0.3)' }}
                            title="Đọc Lời Tựa"
                            className="hover-lift"
                        >
                            <Sparkles size={16} />
                        </button>
                    </div>
                    <style>{`@media (min-width: 768px) { .responsive-title { font-size: 2.5rem !important; } }`}</style>
                </div>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                    <Button
                        onClick={() => setIsSyncOpen(true)}
                        className="btn-secondary"
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            fontWeight: 600,
                            padding: '0.75rem 1.5rem',
                            backgroundColor: 'white',
                            color: 'var(--accent-primary)',
                            border: '1px solid var(--accent-primary)',
                            boxShadow: 'var(--shadow-md)'
                        }}
                    >
                        <Sparkles size={18} />
                        Đồng bộ Calibre
                    </Button>
                    <Button onClick={() => setIsAddOpen(true)} icon={<Plus size={18} />} style={{ whiteSpace: 'nowrap', boxShadow: 'var(--shadow-md)' }}>
                        Thêm sách
                    </Button>
                </div>
            </div>

            <div className="dashboard-grid">
                <style>{`
          .dashboard-grid {
            display: grid;
            gap: 1.5rem;
            grid-template-columns: 1fr;
            min-height: 600px;
          }
          @media (min-width: 768px) {
            .dashboard-grid {
              grid-template-columns: repeat(3, 1fr);
              height: calc(100vh - 250px);
              align-items: stretch;
            }
          }
        `}</style>
                {renderColumn('Sẽ đọc', 'TO_READ', toReadBooks, <Clock size={20} />, toReadBooks.length)}
                {renderColumn('Đang đọc', 'CURRENTLY_READING', readingBooks, <BookOpen size={20} />, readingBooks.length)}
                {renderColumn('Đã đọc', 'READ', readBooks, <CheckCircle size={20} />, readBooks.length)}
            </div>

            {/* Add Book Modal */}
            <Modal
                isOpen={isAddOpen}
                onClose={() => {
                    setIsAddOpen(false);
                    setNewTitle('');
                    setNewAuthor('');
                    setNewCoverUrl('');
                    setSearchQuery('');
                    setShowResults(false);
                }}
                title="Thêm Sách Mới"
            >
                <div style={{ padding: '0 0.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>

                    {/* Smart Search Bar section */}
                    <div style={{ position: 'relative', marginBottom: '1rem' }}>
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                            🔎 Tìm kiếm sách tự động
                        </label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="text"
                                autoComplete="off"
                                placeholder="Gõ tên sách (vd: Đắc Nhân Tâm, Harry Potter,...)"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setShowResults(true);
                                }}
                                className="form-input"
                                style={{
                                    width: '100%',
                                    padding: '0.75rem 1rem 0.75rem 2.5rem',
                                    borderRadius: '8px',
                                    border: '1px solid var(--border-color)',
                                    backgroundColor: 'var(--bg-secondary)',
                                    color: 'var(--text-primary)',
                                    fontSize: '0.95rem'
                                }}
                            />
                            <SearchIcon
                                size={18}
                                style={{
                                    position: 'absolute',
                                    left: '12px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    color: 'var(--text-tertiary)'
                                }}
                            />
                            {isSearching && (
                                <Loader2
                                    size={18}
                                    style={{
                                        position: 'absolute',
                                        right: '12px',
                                        top: '50%',
                                        transform: 'translateY(-50%)',
                                        color: 'var(--accent-primary)',
                                        animation: 'spin 1s linear infinite'
                                    }}
                                />
                            )}
                        </div>

                        {/* Dropdown Results */}
                        {showResults && searchQuery && (
                            <div style={{
                                position: 'absolute',
                                top: '100%',
                                left: 0,
                                right: 0,
                                marginTop: '4px',
                                backgroundColor: 'var(--bg-primary)',
                                border: '1px solid var(--border-color)',
                                borderRadius: '8px',
                                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                                zIndex: 50,
                                maxHeight: '300px',
                                overflowY: 'auto'
                            }}>
                                {isSearching ? (
                                    <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                                        Đang tìm kiếm...
                                    </div>
                                ) : searchResults.length > 0 ? (
                                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                                        {searchResults.map((result) => (
                                            <div
                                                key={result.id}
                                                onClick={() => handleDisplayResultClick(result)}
                                                style={{
                                                    padding: '0.75rem 1rem',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    gap: '1rem',
                                                    cursor: 'pointer',
                                                    transition: 'background-color 0.15s ease',
                                                    borderBottom: '1px solid var(--border-color)',
                                                }}
                                                onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                                                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                            >
                                                <div style={{
                                                    width: '40px',
                                                    height: '60px',
                                                    backgroundColor: 'var(--bg-tertiary)',
                                                    borderRadius: '4px',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    flexShrink: 0,
                                                    overflow: 'hidden'
                                                }}>
                                                    {result.thumbnailUrl ? (
                                                        <img
                                                            src={result.thumbnailUrl}
                                                            alt="Cover thumbnail"
                                                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                                        />
                                                    ) : (
                                                        <BookOpen size={20} color="var(--text-tertiary)" />
                                                    )}
                                                </div>
                                                <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                                                    <span style={{ fontWeight: 600, color: 'var(--text-primary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                                        {result.title}
                                                    </span>
                                                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                                                        {result.author}
                                                        {result.year ? ` (${result.year})` : ''}
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                                        Không tìm thấy sách nào khớp với "{searchQuery}"
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ height: '1px', backgroundColor: 'var(--border-color)', flex: 1 }}></div>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>Hoặc tự nhập tay</span>
                        <div style={{ height: '1px', backgroundColor: 'var(--border-color)', flex: 1 }}></div>
                    </div>

                    {/* Standard Add Book Form */}
                    <form id="add-book-form" onSubmit={handleAddBook}>
                        <div style={{ display: 'grid', gap: '1rem', paddingTop: '0.5rem' }}>
                            <Input
                                label="Tên sách"
                                value={newTitle}
                                onChange={(e) => setNewTitle(e.target.value)}
                                required
                                fullWidth
                            />
                            <Input
                                label="Tác giả"
                                value={newAuthor}
                                onChange={(e) => setNewAuthor(e.target.value)}
                                required
                                fullWidth
                            />
                            <Input
                                label="URL Ảnh bìa (Không bắt buộc)"
                                value={newCoverUrl}
                                onChange={(e) => setNewCoverUrl(e.target.value)}
                                type="url"
                                fullWidth
                                hint="Ví dụ: https://example.com/cover.jpg"
                            />
                        </div>
                    </form>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '2rem' }}>
                    <Button variant="ghost" onClick={() => setIsAddOpen(false)}>
                        Huỷ
                    </Button>
                    <Button type="submit" form="add-book-form" disabled={!newTitle.trim() || !newAuthor.trim()}>
                        Thêm Sách Tự Động
                    </Button>
                </div>
            </Modal>
            {/* Book Detail Modal */}
            {selectedBook && (
                <BookDetailModal
                    book={books.find(b => b.id === selectedBook.id) || selectedBook} // Use fresh data
                    isOpen={!!selectedBook}
                    onClose={() => setSelectedBook(null)}
                />
            )}

            {/* Prologue Modal */}
            {isPrologueOpen && (
                <div className="modal-overlay" style={{ zIndex: 1000, animation: 'fadeIn 0.5s ease-out forwards', backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}>
                    <div style={{
                        maxWidth: '750px',
                        width: '100%',
                        textAlign: 'center',
                        position: 'relative'
                    }}>
                        <style>{`
                            .prologue-text {
                                font-family: 'Playfair Display', serif;
                                font-size: 1.2rem;
                                line-height: 1.8;
                                color: rgba(255, 255, 255, 0.9);
                                margin-bottom: 1.5rem;
                                animation: fadeIn 1.5s ease-out forwards;
                                opacity: 0;
                            }
                            .prologue-modal-inner {
                                background-color: rgba(15, 23, 42, 0.95);
                                border-radius: var(--radius-xl);
                                padding: 3.5rem 2.5rem;
                                box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
                                border: 1px solid rgba(255, 255, 255, 0.1);
                                position: relative;
                                overflow: hidden;
                            }
                            .prologue-modal-inner::before {
                                content: '';
                                position: absolute;
                                top: 0;
                                left: 0;
                                right: 0;
                                height: 4px;
                                background: linear-gradient(90deg, transparent, #fbbf24, transparent);
                            }
                        `}</style>
                        <div className="prologue-modal-inner glass">
                            <h2 style={{ fontFamily: 'Playfair Display', fontSize: '2.5rem', marginBottom: '2.5rem', color: 'var(--accent-primary)', fontWeight: 700 }}>
                                Lời Tựa
                            </h2>
                            <p className="prologue-text" style={{ animationDelay: '0.5s' }}>
                                Chào bạn đến với góc mọt sách của tôi.
                            </p>
                            <p className="prologue-text" style={{ animationDelay: '1.5s' }}>
                                Xây dựng chốn này giống như dọn lại một căn phòng bừa bộn: ban đầu chỉ mong có chỗ cất sách cho gọn, nhưng càng làm lại càng thấy yên bình.
                            </p>
                            <p className="prologue-text" style={{ animationDelay: '3s' }}>
                                Và thế là thư viện này ra đời, trọn vẹn như một khoảng lặng. Không cần chứng tỏ, không cần cạnh tranh, chỉ có bạn đối diện với những điều lấp lánh thu nhặt được từ trang giấy.
                            </p>
                            <p className="prologue-text" style={{ animationDelay: '4.5s', fontStyle: 'italic', fontWeight: 'bold', color: 'var(--accent-primary)', fontSize: '1.4rem', margin: '2.5rem 0' }}>
                                "Change your attitude, change your life."
                            </p>
                            <p className="prologue-text" style={{ animationDelay: '6s' }}>
                                Khi tâm trí cởi mở, cuộc đời tự nhiên sẽ thênh thang. Mời bạn khép lại những ồn ào của thế giới, ngồi xuống đây và để từng trang sách vỗ về tâm trí bạn.
                            </p>

                            <div style={{
                                marginTop: '3rem',
                                animation: 'fadeIn 2s ease-out forwards',
                                animationDelay: '8s',
                                opacity: 0,
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '1rem'
                            }}>
                                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                                    <Button onClick={closePrologue} variant="ghost" style={{ padding: '0.75rem 2rem', fontSize: '1.1rem' }}>
                                        Bỏ qua
                                    </Button>
                                    <Button onClick={closePrologue} style={{ padding: '0.75rem 2rem', fontSize: '1.1rem' }}>
                                        Khám phá Thư viện
                                    </Button>
                                </div>
                                <span style={{ fontSize: '0.85rem', color: 'var(--text-tertiary)' }}>
                                    (Lời tựa này sẽ tự động ẩn đi trong những lần truy cập sau)
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Sync Calibre Modal */}
            <Modal isOpen={isSyncOpen} onClose={() => setIsSyncOpen(false)} title="Đồng bộ kho sách Calibre">
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1rem' }}>
                    <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                        Nhập địa chỉ máy chủ nội bộ (Content Server) của phần mềm Calibre đang chạy trên máy tính của bạn.
                        Hệ thống sẽ quét tự động và cập nhật toàn bộ thư viện sách vào trang web này!
                    </p>

                    <div>
                        <Input
                            label="Địa chỉ máy chủ (Ví dụ: http://localhost:8080)"
                            value={calibreUrl}
                            onChange={(e) => setCalibreUrl(e.target.value)}
                            placeholder="http://192.168.x.x:8080"
                            autoFocus
                        />
                    </div>

                    {syncMessage && (
                        <div style={{
                            padding: '1rem',
                            backgroundColor: syncMessage.includes('Lỗi') ? 'rgba(239, 68, 68, 0.1)' : 'rgba(34, 197, 94, 0.1)',
                            color: syncMessage.includes('Lỗi') ? '#ef4444' : '#22c55e',
                            borderRadius: 'var(--radius-md)',
                            border: `1px solid ${syncMessage.includes('Lỗi') ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.2)'}`
                        }}>
                            {syncMessage}
                        </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem', marginTop: '1rem' }}>
                        <Button
                            onClick={() => setIsSyncOpen(false)}
                            className="bg-transparent"
                            style={{ color: 'var(--text-secondary)' }}
                            disabled={isSyncing}
                        >
                            Đóng
                        </Button>
                        <Button
                            onClick={handleSyncCalibre}
                            disabled={isSyncing || !calibreUrl}
                            style={{ minWidth: '120px', display: 'flex', justifyContent: 'center' }}
                        >
                            {isSyncing ? <Loader2 size={20} className="animate-spin" /> : 'Bắt đầu quét'}
                        </Button>
                    </div>
                </div>
            </Modal>
        </Layout>
    );
}
