import ePub, { Book } from 'epubjs';

export interface ParsedChapter {
    id: string;
    title: string;
    text: string;
    order: number;
}

/**
 * Downloads and parses an EPUB file into chunks of plaintext chapters.
 * @param epubUrl The URL of the EPUB file
 * @returns Array of ParsedChapter objects
 */
export async function extractChaptersFromEpub(epubUrl: string): Promise<ParsedChapter[]> {
    try {
        const book: Book = ePub(epubUrl);
        await book.ready;

        const chapters: ParsedChapter[] = [];

        // Wait for the navigation/TOC to be ready
        const navigation = await book.loaded.navigation;
        const spine = await book.loaded.spine;

        let orderCounter = 1;

        // Iterate through the spine items to get the actual reading order
        const spineItems = (spine as any).spineItems || spine;

        for (const item of spineItems) {
            // Find a matching title from the TOC, if available
            const navItem = navigation.toc.find(n => n.href.split('#')[0] === item.href);
            const title = navItem ? navItem.label.trim() : `Chương ${orderCounter}`;

            // Load the document for this spine item
            const doc = await book.load(item.href);
            if (!doc) continue;

            // Extract raw text from the document using DOMParser
            const parser = new DOMParser();

            // `doc` is usually a Document object in browsers if loaded correctly by epub.js,
            // but epub.js `book.load` returns a string of the text content or a Document
            let text = '';
            if (typeof doc === 'string') {
                const parsedDoc = parser.parseFromString(doc, 'text/html');
                text = parsedDoc.body.textContent || '';
            } else if (doc instanceof Document) {
                text = doc.body.textContent || '';
            } else {
                continue; // Unrecognized format
            }

            // Cleanup text (remove excessive newlines and spaces)
            const cleanText = text.replace(/\s+/g, ' ').trim();

            if (cleanText.length > 50) { // Only keep substantial chapters
                chapters.push({
                    id: `epub-chapter-${Date.now()}-${orderCounter}`,
                    title: title,
                    text: cleanText,
                    order: orderCounter
                });
                orderCounter++;
            }
        }

        return chapters;

    } catch (error) {
        console.error("Error parsing EPUB:", error);
        throw new Error("Không thể đọc được file EPUB. Sách có thể bị lỗi hoặc định dạng không được hỗ trợ.");
    }
}
