import { useState, useEffect } from 'react';
import type { Book } from '../types/book';
import { useBooks } from '../contexts/BookContext';
import { Modal } from './Modal';
import { Button } from './Button';
import { Input, Textarea } from './Input';
import { AudioPlayer } from './AudioPlayer';
import { useSettings } from '../hooks/useSettings';
import { summarizeChapter } from '../utils/aiSummarizer';
import { extractChaptersFromEpub } from '../utils/epubParser';
import { Trash2, Edit3, Image as ImageIcon, Share2, Plus, Quote as QuoteIcon, ChevronDown, ChevronUp, BookOpen, Sparkles, Loader2, Zap } from 'lucide-react';

interface BookDetailModalProps {
    book: Book;
    isOpen: boolean;
    onClose: () => void;
}

export function BookDetailModal({ book, isOpen, onClose }: BookDetailModalProps) {
    const { updateBookStatus, updateBookNotes, addQuote, deleteQuote, updateBookCover, deleteBook, addChapter, updateChapter, deleteChapter } = useBooks();
    const { settings } = useSettings();

    const [activeTab, setActiveTab] = useState<'info' | 'chapters' | 'notes' | 'quotes'>('info');
    const [notes, setNotes] = useState(book.notes);
    const [coverUrl, setCoverUrl] = useState(book.coverUrl || '');

    // Quote form
    const [quoteText, setQuoteText] = useState('');
    const [quotePage, setQuotePage] = useState('');
    const [isAddingQuote, setIsAddingQuote] = useState(false);

    // Chapter form
    const [isAddingChapter, setIsAddingChapter] = useState(false);
    const [editingChapterId, setEditingChapterId] = useState<string | null>(null);
    const [chapterTitle, setChapterTitle] = useState('');
    const [chapterSummary, setChapterSummary] = useState('');
    const [expandedChapterId, setExpandedChapterId] = useState<string | null>(null);

    // AI Summarizer state
    const [showRawTextInput, setShowRawTextInput] = useState(false);
    const [rawChapterText, setRawChapterText] = useState('');
    const [isSummarizing, setIsSummarizing] = useState(false);

    // Bulk EPUB Summarizer state
    const [isBulkSummarizing, setIsBulkSummarizing] = useState(false);
    const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, status: '' });

    // Reset state when modal opens with new book
    useEffect(() => {
        if (isOpen) {
            setNotes(book.notes);
            setCoverUrl(book.coverUrl || '');
            setActiveTab('info');
            setIsAddingQuote(false);
            setQuoteText('');
            setQuotePage('');

            setIsAddingChapter(false);
            setEditingChapterId(null);
            setChapterTitle('');
            setChapterSummary('');
            setExpandedChapterId(null);

            setShowRawTextInput(false);
            setRawChapterText('');
            setIsSummarizing(false);

            setIsBulkSummarizing(false);
            setBulkProgress({ current: 0, total: 0, status: '' });
        }
    }, [book, isOpen]);

    const handleSaveNotes = () => {
        updateBookNotes(book.id, notes);
        // Could add a toast notification here
    };

    const handleSaveCover = () => {
        updateBookCover(book.id, coverUrl);
    };

    const handleAddQuote = (e: React.FormEvent) => {
        e.preventDefault();
        if (quoteText.trim()) {
            addQuote(book.id, quoteText, quotePage);
            setQuoteText('');
            setQuotePage('');
            setIsAddingQuote(false);
        }
    };

    const handleDelete = () => {
        if (confirm('Bạn có chắc chắn muốn xoá sách này khỏi thư viện?')) {
            deleteBook(book.id);
            onClose();
        }
    };

    const handleSaveChapter = (e: React.FormEvent) => {
        e.preventDefault();
        if (chapterTitle.trim() && chapterSummary.trim()) {
            if (editingChapterId) {
                updateChapter(book.id, editingChapterId, chapterTitle, chapterSummary);
            } else {
                addChapter(book.id, chapterTitle, chapterSummary);
            }
            setIsAddingChapter(false);
            setEditingChapterId(null);
            setChapterTitle('');
            setChapterSummary('');
        }
    };

    const handleEditChapter = (chapter: any) => {
        setEditingChapterId(chapter.id);
        setChapterTitle(chapter.title);
        setChapterSummary(chapter.summary);
        setIsAddingChapter(true);
        setExpandedChapterId(chapter.id);
        setShowRawTextInput(false);
    };

    const handleAutoSummarize = async () => {
        if (!settings.geminiApiKey) {
            alert('Vui lòng vào Cài đặt (biểu tượng bánh răng) để nhập Google Gemini API Key trước.');
            return;
        }
        if (!rawChapterText.trim() || rawChapterText.length < 50) {
            alert('Vui lòng dán nội dung chữ của chương vào khung trước khi Tóm tắt (tối thiểu 50 ký tự).');
            return;
        }
        setIsSummarizing(true);
        try {
            const result = await summarizeChapter(rawChapterText, settings.geminiApiKey);
            setChapterSummary(result);
            setShowRawTextInput(false);
            setRawChapterText('');
        } catch (error: any) {
            alert(error.message || 'Lỗi khi tóm tắt');
        } finally {
            setIsSummarizing(false);
        }
    };

    const handleBulkSummarize = async () => {
        if (!settings.geminiApiKey) {
            alert('Vui lòng vào Cài đặt để nhập Google Gemini API Key trước.');
            return;
        }
        if (!book.epubUrl) {
            alert('Cuốn sách này không có file EPUB đính kèm từ Calibre.');
            return;
        }

        setIsBulkSummarizing(true);
        setBulkProgress({ current: 0, total: 0, status: 'Đang tải và bóc tách EPUB...' });

        try {
            // 1. Download and parse epub
            const parsedChapters = await extractChaptersFromEpub(book.epubUrl);

            // 2. Filter out chapters that already exist in the book by title
            const existingTitles = new Set((book.chapters || []).map(c => c.title.toLowerCase().trim()));
            const unsummarizedChapters = parsedChapters.filter(c => !existingTitles.has(c.title.toLowerCase().trim()));

            if (unsummarizedChapters.length === 0) {
                alert('Tất cả các chương trong EPUB đã được tóm tắt trong thư viện.');
                setIsBulkSummarizing(false);
                return;
            }

            // 3. Take only the next 5 chapters to prevent API rate limits
            const chaptersToProcess = unsummarizedChapters.slice(0, 5);
            setBulkProgress({ current: 0, total: chaptersToProcess.length, status: 'Bắt đầu gửi AI...' });

            // 4. Summarize sequentially
            for (let i = 0; i < chaptersToProcess.length; i++) {
                const chapter = chaptersToProcess[i];
                setBulkProgress({ current: i + 1, total: chaptersToProcess.length, status: `Đang tóm tắt: ${chapter.title}` });

                try {
                    const summary = await summarizeChapter(chapter.text, settings.geminiApiKey);
                    // Add to context immediately so user sees progress
                    addChapter(book.id, chapter.title, summary);

                    // Small delay to be safe with rate limits (ex: 2 seconds)
                    if (i < chaptersToProcess.length - 1) {
                        await new Promise(resolve => setTimeout(resolve, 2000));
                    }
                } catch (err: any) {
                    console.error("Bulk AI Error:", err);
                    alert(`Lỗi khi tóm tắt "${chapter.title}": ${err.message}. Tiến trình sẽ dừng tại đây.`);
                    break;
                }
            }

            setBulkProgress({ current: chaptersToProcess.length, total: chaptersToProcess.length, status: 'Hoàn tất!' });
            setTimeout(() => setIsBulkSummarizing(false), 2000);

        } catch (error: any) {
            alert(error.message || 'Lỗi xử lý EPUB hàng loạt');
            setIsBulkSummarizing(false);
        }
    };

    const handleShare = async () => {
        const textToShare = `Mình đang theo dõi cuốn sách "${book.title}" của ${book.author} trên Luminescence. Đọc sách rất hay!\n\n${book.quotes.length > 0 ? `Một câu trích dẫn yêu thích:\n"${book.quotes[0].text}"` : ''
            }`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: `Sách: ${book.title}`,
                    text: textToShare,
                });
            } catch (error) {
                console.log('Error sharing:', error);
            }
        } else {
            // Fallback for browsers that don't support Web Share API
            try {
                await navigator.clipboard.writeText(textToShare);
                alert('Đã copy nội dung chia sẻ vào Clipboard!');
            } catch (err) {
                console.error('Failed to copy: ', err);
            }
        }
    };

    const tabs = [
        { id: 'info', label: 'Thông tin' },
        { id: 'chapters', label: `Chương (${book.chapters?.length || 0})` },
        { id: 'notes', label: 'Ghi chú' },
        { id: 'quotes', label: `Trích dẫn (${book.quotes?.length || 0})` },
    ];

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={book.title}
            maxWidth="700px"
            footer={
                <>
                    <Button variant="ghost" onClick={handleDelete} className="mr-auto !text-red-500 hover:!bg-red-50" icon={<Trash2 size={16} />}>
                        Xoá sách
                    </Button>
                    <Button variant="secondary" onClick={onClose}>Đóng</Button>
                    <Button variant="primary" onClick={handleShare} icon={<Share2 size={16} />}>Chia sẻ</Button>
                </>
            }
        >
            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        style={{
                            padding: '0.75rem 1.5rem',
                            fontWeight: activeTab === tab.id ? 600 : 500,
                            color: activeTab === tab.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                            borderBottom: activeTab === tab.id ? '2px solid var(--accent-primary)' : '2px solid transparent',
                            transition: 'all var(--transition-fast)'
                        }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content based on active tab */}
            {activeTab === 'info' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(150px, 1fr) 2fr', gap: '2rem' }}>
                    <div>
                        {book.coverUrl ? (
                            <img
                                src={book.coverUrl}
                                alt={`Bìa sách ${book.title}`}
                                style={{
                                    width: '100%',
                                    borderRadius: 'var(--radius-md)',
                                    boxShadow: 'var(--shadow-md)',
                                    objectFit: 'cover',
                                    aspectRatio: '2/3'
                                }}
                            />
                        ) : (
                            <div style={{
                                width: '100%',
                                aspectRatio: '2/3',
                                backgroundColor: 'var(--bg-tertiary)',
                                borderRadius: 'var(--radius-md)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'var(--text-tertiary)'
                            }}>
                                <ImageIcon size={48} opacity={0.5} />
                            </div>
                        )}

                        <div style={{ marginTop: '1rem' }}>
                            <Input
                                label="Cập nhật link ảnh bìa (URL)"
                                value={coverUrl}
                                onChange={(e) => setCoverUrl(e.target.value)}
                                placeholder="https://example.com/cover.jpg"
                            />
                            <Button
                                size="sm"
                                variant="secondary"
                                fullWidth
                                onClick={handleSaveCover}
                                disabled={coverUrl === (book.coverUrl || '')}
                            >
                                Lưu ảnh bìa
                            </Button>
                        </div>
                    </div>

                    <div>
                        <h3 style={{ fontSize: '1.5rem', marginBottom: '0.25rem', fontFamily: 'Playfair Display, serif' }}>{book.title}</h3>
                        <p style={{ fontSize: '1.125rem', color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>Bởi {book.author}</p>

                        <div style={{ marginBottom: '2rem' }}>
                            <p className="form-label" style={{ marginBottom: '0.75rem' }}>Tiến độ đọc:</p>
                            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <Button
                                    size="sm"
                                    variant={book.status === 'TO_READ' ? 'secondary' : 'ghost'}
                                    onClick={() => updateBookStatus(book.id, 'TO_READ')}
                                    style={book.status === 'TO_READ' ? { borderColor: 'var(--status-to-read)', color: 'var(--status-to-read)' } : {}}
                                >
                                    Sẽ đọc
                                </Button>
                                <Button
                                    size="sm"
                                    variant={book.status === 'CURRENTLY_READING' ? 'secondary' : 'ghost'}
                                    onClick={() => updateBookStatus(book.id, 'CURRENTLY_READING')}
                                    style={book.status === 'CURRENTLY_READING' ? { borderColor: 'var(--status-reading)', color: 'var(--status-reading)' } : {}}
                                >
                                    Đang đọc
                                </Button>
                                <Button
                                    size="sm"
                                    variant={book.status === 'READ' ? 'secondary' : 'ghost'}
                                    onClick={() => updateBookStatus(book.id, 'READ')}
                                    style={book.status === 'READ' ? { borderColor: 'var(--status-read)', color: 'var(--status-read)' } : {}}
                                >
                                    Đã đọc
                                </Button>
                            </div>
                        </div>

                        <div style={{
                            backgroundColor: 'var(--bg-tertiary)',
                            padding: '1rem',
                            borderRadius: 'var(--radius-md)',
                            fontSize: '0.875rem'
                        }}>
                            <p style={{ marginBottom: '0.5rem' }}><strong>Ngày thêm:</strong> {new Date(book.dateAdded).toLocaleDateString('vi-VN')}</p>
                            {book.dateCompleted && (
                                <p><strong>Ngày hoàn thành:</strong> {new Date(book.dateCompleted).toLocaleDateString('vi-VN')}</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'chapters' && (
                <div className="animate-fade-in">
                    {!isAddingChapter ? (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
                            {book.epubUrl && (
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    icon={isBulkSummarizing ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
                                    onClick={handleBulkSummarize}
                                    disabled={isBulkSummarizing}
                                    style={{ color: 'var(--accent-primary)', borderColor: 'var(--accent-primary)', backgroundColor: 'transparent' }}
                                >
                                    {isBulkSummarizing
                                        ? `Đang chạy (${bulkProgress.current}/${bulkProgress.total})`
                                        : '⚡ Quét EPUB & Tự Tóm Tắt (5 chương tiếp theo)'
                                    }
                                </Button>
                            )}
                            <Button
                                variant="secondary"
                                size="sm"
                                icon={<Plus size={16} />}
                                onClick={() => {
                                    setIsAddingChapter(true);
                                    setEditingChapterId(null);
                                    setChapterTitle('');
                                    setChapterSummary('');
                                }}
                                disabled={isBulkSummarizing}
                            >
                                Thêm chương mới
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={handleSaveChapter} style={{
                            backgroundColor: 'var(--bg-tertiary)',
                            padding: '1.5rem',
                            borderRadius: 'var(--radius-md)',
                            marginBottom: '2rem'
                        }}>
                            <Input
                                label="Tiêu đề chương"
                                placeholder="VD: Chương 1: Bắt đầu..."
                                value={chapterTitle}
                                onChange={(e) => setChapterTitle(e.target.value)}
                                required
                            />

                            <div style={{ marginTop: '1rem', backgroundColor: 'var(--bg-primary)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                    <label style={{ fontSize: '0.875rem', fontWeight: 500, color: 'var(--text-secondary)' }}>Tự động tóm tắt bằng AI</label>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        onClick={() => setShowRawTextInput(!showRawTextInput)}
                                        icon={<Sparkles size={14} />}
                                        style={{ color: 'var(--accent-primary)', borderColor: 'var(--accent-primary)', backgroundColor: 'transparent' }}
                                    >
                                        {showRawTextInput ? 'Ẩn màn hình nhập Text' : 'Tóm tắt từ Raw Text'}
                                    </Button>
                                </div>

                                {showRawTextInput && (
                                    <div className="animate-fade-in" style={{ marginBottom: '1rem' }}>
                                        <Textarea
                                            placeholder="Dán toàn bộ nội dung chữ (raw text) của chương sách vào đây. AI sẽ đọc và tự rút ra tóm tắt..."
                                            value={rawChapterText}
                                            onChange={(e) => setRawChapterText(e.target.value)}
                                            style={{ minHeight: '150px', fontSize: '0.875rem' }}
                                            disabled={isSummarizing}
                                        />
                                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.75rem' }}>
                                            <Button
                                                type="button"
                                                onClick={handleAutoSummarize}
                                                disabled={isSummarizing || !rawChapterText.trim()}
                                                icon={isSummarizing ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                                            >
                                                {isSummarizing ? 'Đang phân tích...' : 'Bắt đầu Tính toán'}
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div style={{ marginTop: '1rem' }}>
                                <Textarea
                                    label="Tóm tắt nội dung"
                                    placeholder="Ghi lại các ý chính của chương này..."
                                    value={chapterSummary}
                                    onChange={(e) => setChapterSummary(e.target.value)}
                                    required
                                    style={{ minHeight: '150px' }}
                                    disabled={isSummarizing}
                                />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                                <Button type="button" variant="ghost" onClick={() => {
                                    setIsAddingChapter(false);
                                    setEditingChapterId(null);
                                    setChapterTitle('');
                                    setChapterSummary('');
                                    setShowRawTextInput(false);
                                }}>Huỷ</Button>
                                <Button type="submit" disabled={isSummarizing}>{editingChapterId ? 'Cập nhật' : 'Thêm'}</Button>
                            </div>
                        </form>
                    )}

                    {/* Bulk Progress Indicator */}
                    {isBulkSummarizing && (
                        <div className="animate-fade-in" style={{
                            backgroundColor: 'var(--bg-tertiary)',
                            padding: '1rem 1.5rem',
                            borderRadius: 'var(--radius-md)',
                            marginBottom: '1.5rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.5rem'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', fontWeight: 500 }}>
                                <span>{bulkProgress.status}</span>
                                <span>{bulkProgress.current} / {bulkProgress.total}</span>
                            </div>
                            <div style={{ width: '100%', height: '6px', backgroundColor: 'var(--bg-primary)', borderRadius: '3px', overflow: 'hidden' }}>
                                <div style={{
                                    height: '100%',
                                    width: bulkProgress.total > 0 ? `${(bulkProgress.current / bulkProgress.total) * 100}%` : '0%',
                                    backgroundColor: 'var(--accent-primary)',
                                    transition: 'width 0.3s ease'
                                }} />
                            </div>
                        </div>
                    )}

                    {book.chapters && book.chapters.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                            {book.chapters.sort((a, b) => a.order - b.order).map((chapter) => (
                                <div key={chapter.id} style={{
                                    border: '1px solid var(--border-color)',
                                    borderRadius: 'var(--radius-md)',
                                    overflow: 'hidden',
                                    backgroundColor: 'var(--bg-secondary)'
                                }}>
                                    <div
                                        onClick={() => setExpandedChapterId(expandedChapterId === chapter.id ? null : chapter.id)}
                                        style={{
                                            padding: '1rem',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center',
                                            cursor: 'pointer',
                                            backgroundColor: expandedChapterId === chapter.id ? 'var(--bg-tertiary)' : 'transparent',
                                            transition: 'background-color var(--transition-fast)'
                                        }}
                                    >
                                        <h4 style={{ fontWeight: 600, fontSize: '1.05rem', margin: 0 }}>{chapter.title}</h4>
                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                                            {expandedChapterId === chapter.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                        </div>
                                    </div>

                                    {expandedChapterId === chapter.id && (
                                        <div style={{ padding: '1.5rem', borderTop: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)' }}>
                                            <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                                                {chapter.summary}
                                            </p>

                                            <div style={{ marginBottom: '1.5rem' }}>
                                                <AudioPlayer text={chapter.summary} />
                                            </div>

                                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px dashed var(--border-color)', paddingTop: '1rem' }}>
                                                <Button size="sm" variant="ghost" onClick={() => handleEditChapter(chapter)} icon={<Edit3 size={14} />}>Sửa</Button>
                                                <Button size="sm" variant="ghost" style={{ color: '#ef4444' }} onClick={() => {
                                                    if (confirm('Bạn có chắc muốn xoá tóm tắt chương này?')) {
                                                        deleteChapter(book.id, chapter.id);
                                                    }
                                                }} icon={<Trash2 size={14} />}>Xoá</Button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{
                            textAlign: 'center',
                            padding: '3rem 1rem',
                            color: 'var(--text-tertiary)',
                            border: '1px dashed var(--border-color)',
                            borderRadius: 'var(--radius-lg)'
                        }}>
                            <BookOpen size={48} style={{ margin: '0 auto 1rem auto', opacity: 0.2 }} />
                            <p>Chưa có tóm tắt chương nào.</p>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'notes' && (
                <div className="animate-fade-in">
                    <Textarea
                        label="Ghi chú về cuốn sách"
                        placeholder="Ghi lại cảm nghĩ, đánh giá hoặc tóm tắt của bạn..."
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        style={{ minHeight: '300px' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
                        <Button
                            onClick={handleSaveNotes}
                            disabled={notes === book.notes}
                            icon={<Edit3 size={16} />}
                        >
                            Lưu thay đổi
                        </Button>
                    </div>
                </div>
            )}

            {activeTab === 'quotes' && (
                <div className="animate-fade-in">
                    {!isAddingQuote ? (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
                            <Button
                                variant="secondary"
                                size="sm"
                                icon={<Plus size={16} />}
                                onClick={() => setIsAddingQuote(true)}
                            >
                                Thêm trích dẫn mới
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={handleAddQuote} style={{
                            backgroundColor: 'var(--bg-tertiary)',
                            padding: '1.5rem',
                            borderRadius: 'var(--radius-md)',
                            marginBottom: '2rem'
                        }}>
                            <Textarea
                                label="Trích dẫn"
                                placeholder="Nhập nội dung trích dẫn..."
                                value={quoteText}
                                onChange={(e) => setQuoteText(e.target.value)}
                                required
                                style={{ minHeight: '100px' }}
                            />
                            <Input
                                label="Trang (Tuỳ chọn)"
                                placeholder="VD: 42, Chương 3..."
                                value={quotePage}
                                onChange={(e) => setQuotePage(e.target.value)}
                            />
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                                <Button type="button" variant="ghost" onClick={() => setIsAddingQuote(false)}>Huỷ</Button>
                                <Button type="submit">Thêm</Button>
                            </div>
                        </form>
                    )}

                    {book.quotes && book.quotes.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {book.quotes.map((quote) => (
                                <div key={quote.id} style={{
                                    padding: '1.25rem',
                                    backgroundColor: 'var(--bg-secondary)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: 'var(--radius-lg)',
                                    position: 'relative'
                                }}>
                                    <QuoteIcon
                                        size={24}
                                        style={{
                                            position: 'absolute',
                                            top: '1rem',
                                            left: '1rem',
                                            color: 'var(--bg-tertiary)',
                                            opacity: 0.5
                                        }}
                                    />
                                    <div style={{ paddingLeft: '2rem' }}>
                                        <p style={{
                                            fontFamily: 'Playfair Display, serif',
                                            fontSize: '1.125rem',
                                            fontStyle: 'italic',
                                            lineHeight: 1.6,
                                            marginBottom: '0.75rem'
                                        }}>
                                            "{quote.text}"
                                        </p>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.875rem', color: 'var(--text-tertiary)' }}>
                                            <span>{quote.page ? `Trang ${quote.page}` : 'Không ghi rõ trang'}</span>
                                            <button
                                                onClick={() => deleteQuote(book.id, quote.id)}
                                                style={{ color: '#ef4444', padding: '0.25rem', opacity: 0.7 }}
                                                onMouseOver={(e) => e.currentTarget.style.opacity = '1'}
                                                onMouseOut={(e) => e.currentTarget.style.opacity = '0.7'}
                                            >
                                                <Trash2 size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div style={{
                            textAlign: 'center',
                            padding: '3rem 1rem',
                            color: 'var(--text-tertiary)',
                            border: '1px dashed var(--border-color)',
                            borderRadius: 'var(--radius-lg)'
                        }}>
                            <QuoteIcon size={48} style={{ margin: '0 auto 1rem auto', opacity: 0.2 }} />
                            <p>Chưa có trích dẫn nào được lưu cho cuốn sách này.</p>
                        </div>
                    )}
                </div>
            )}
        </Modal>
    );
}
