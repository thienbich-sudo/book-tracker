export type BookStatus = 'TO_READ' | 'CURRENTLY_READING' | 'READ';

export interface Quote {
  id: string;
  text: string;
  page?: string;
  createdAt: number;
}

export interface Chapter {
  id: string;
  title: string;
  summary: string;
  order: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl?: string;
  status: BookStatus;
  notes: string;
  quotes: Quote[];
  chapters?: Chapter[];
  dateAdded: number;
  dateCompleted?: number;
  // Calibre Integration Fields
  calibreId?: number;
  epubUrl?: string;
}
