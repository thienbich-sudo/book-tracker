// utils/calibreApi.ts

export interface CalibreBook {
    id: number;
    title: string;
    authors: string[];
    series?: string;
    coverUrl?: string;
    epubUrl?: string; // TBD if epub gets extracted
    formats: string[];
}

export interface CalibreSyncResult {
    total: number;
    books: CalibreBook[];
    error?: string;
}

// Function to fetch from a calibre content server instance
// Default port is usually 8080. We use Vite Proxy for requests.
export const fetchCalibreBooks = async (): Promise<CalibreSyncResult> => {
    try {
        // We use relative paths now because we configured a Vite proxy in vite.config.ts
        // This is necessary to bypass severe CORS restrictions from Calibre's backend

        // /ajax/search returns IDs
        const searchRes = await fetch(`/ajax/search`);
        if (!searchRes.ok) throw new Error("Could not connect to Calibre server. Make sure the server is running.");

        const searchData = await searchRes.json();
        const bookIds = searchData.book_ids as number[];

        if (!bookIds || bookIds.length === 0) {
            return { total: 0, books: [] };
        }

        // Fetch each book's metadata using GET /ajax/book/{id}
        // POST to /ajax/books is not accepted by Calibre 6/7+
        const bookPromises = bookIds.map(async (id) => {
            const res = await fetch(`/ajax/book/${id}`);
            if (!res.ok) return null;
            const data = await res.json();
            return { id, meta: data };
        });

        const booksData = await Promise.all(bookPromises);
        const mappedBooks: CalibreBook[] = [];

        for (const item of booksData) {
            if (!item || !item.meta) continue;
            const id = item.id;
            const bookMeta = item.meta as any;

            // Format check
            const formats = bookMeta.formats || [];

            mappedBooks.push({
                id,
                title: bookMeta.title || 'Unknown Title',
                authors: bookMeta.authors || [],
                series: bookMeta.series || undefined,
                coverUrl: bookMeta.cover ? `/get/cover/${id}/` : undefined,
                epubUrl: formats.includes('EPUB') ? `/get/EPUB/${id}/` : undefined,
                formats: formats
            });
        }

        return {
            total: mappedBooks.length,
            books: mappedBooks
        };

    } catch (e: any) {
        console.error("Calibre sync error:", e);
        return {
            total: 0,
            books: [],
            error: e.message || "Failed to sync"
        };
    }
};
