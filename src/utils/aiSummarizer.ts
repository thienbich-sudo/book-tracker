// Utility for calling Google Gemini API to summarize book chapters

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

export async function summarizeChapter(textToSummarize: string, apiKey: string): Promise<string> {
    if (!apiKey) {
        throw new Error('Bạn cần nhập Google Gemini API Key trong phần Cài đặt hệ thống (Settings).');
    }

    if (!textToSummarize || textToSummarize.trim().length < 50) {
        throw new Error('Nội dung quá ngắn để AI có thể tóm tắt hiệu quả.');
    }

    const payload = {
        contents: [{
            parts: [{
                text: `Bạn là một trợ lý ảo chuyên review sách và tóm tắt tiểu thuyết phân tích sâu sắc. 
Hãy đọc đoạn nội dung sách sau và viết Tóm Tắt các ý chính của chương này.
Yêu cầu:
- Viết bằng Tiếng Việt.
- Dài khoảng 2-3 đoạn văn bản, ngắn gọn, súc tích nhưng đầy đủ ý nghĩa sự việc quan trọng.
- Trình bày trực tiếp, không cần bắt đầu bằng những câu dạo đầu dư thừa như "Dưới đây là tóm tắt...".

Nội dung cần tóm tắt:
"""
${textToSummarize}
"""`
            }]
        }]
    };

    try {
        const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || `Lỗi từ Gemini API: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        // Extract text from Gemini response format
        if (data.candidates && data.candidates.length > 0 && data.candidates[0].content?.parts?.length > 0) {
            return data.candidates[0].content.parts[0].text;
        } else {
            throw new Error('Không nhận được kết quả hợp lệ từ AI.');
        }

    } catch (error: any) {
        console.error('Error generating summary:', error);
        throw new Error(error.message || 'Có lỗi xảy ra khi kết nối tới AI. Vui lòng kiểm tra lại kết nối mạng hoặc API Key.');
    }
}
