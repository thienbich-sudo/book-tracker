export interface BookSearchResult {
    id: string;
    title: string;
    author?: string;
    coverUrl?: string;     // High res
    thumbnailUrl?: string; // Low res for dropdown
    year?: string;
}

export const searchBooksAPI = async (query: string): Promise<BookSearchResult[]> => {
    if (!query) return [];

    let results: BookSearchResult[] = [];

    // 1. Try Google Books first (Best for Vietnamese, but has strict rate limits)
    try {
        const googleRes = await fetch(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=5`);
        const googleData = await googleRes.json();

        if (googleData.items && googleData.items.length > 0) {
            results = googleData.items.map((item: any) => {
                const info = item.volumeInfo;
                let coverUrl = '';
                let thumbnailUrl = '';

                if (info.imageLinks) {
                    thumbnailUrl = info.imageLinks.smallThumbnail?.replace('http:', 'https:') || '';
                    coverUrl = info.imageLinks.thumbnail?.replace('http:', 'https:') || thumbnailUrl;
                }

                return {
                    id: `google-${item.id}`,
                    title: info.title,
                    author: info.authors ? info.authors.join(', ') : 'Tác giả ẩn danh',
                    coverUrl,
                    thumbnailUrl,
                    year: info.publishedDate ? info.publishedDate.substring(0, 4) : undefined
                };
            });
        }
    } catch (error) {
        console.error("Google Books search failed, falling back...", error);
    }

    // 2. Fallback to iTunes API (No rate limits, decent international support)
    // Only trigger if Google returned 0 results (either due to 429 Error or no match)
    if (results.length === 0) {
        try {
            const itunesRes = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=ebook&limit=5`);
            const itunesData = await itunesRes.json();

            if (itunesData.results && itunesData.results.length > 0) {
                results = itunesData.results.map((item: any) => {
                    const thumbnailUrl = item.artworkUrl100 || '';
                    const coverUrl = thumbnailUrl.replace('100x100bb', '600x600bb');

                    return {
                        id: `itunes-${item.trackId?.toString() || Math.random().toString()}`,
                        title: item.trackName,
                        author: item.artistName || 'Tác giả ẩn danh',
                        coverUrl,
                        thumbnailUrl,
                        year: item.releaseDate ? item.releaseDate.substring(0, 4) : undefined
                    };
                });
            }
        } catch (error) {
            console.error("iTunes search failed:", error);
        }
    }

    // 3. Absolute Fallback to Open Library (Best for english classics)
    if (results.length === 0) {
        try {
            const olRes = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=5`);
            const olData = await olRes.json();

            if (olData.docs) {
                results = olData.docs.map((doc: any) => ({
                    id: `ol-${doc.key}`,
                    title: doc.title,
                    author: doc.author_name ? doc.author_name.join(', ') : 'Tác giả ẩn danh',
                    coverUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : '',
                    thumbnailUrl: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-S.jpg` : '',
                    year: doc.first_publish_year?.toString()
                }));
            }
        } catch (e) {
            console.error("OL search failed:", e)
        }
    }

    return results;
};

export const getBookCoverUrl = (coverId?: number, size: 'S' | 'M' | 'L' = 'M') => {
    if (!coverId) return undefined;
    return `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
};
