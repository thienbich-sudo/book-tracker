// Utility for calling ElevenLabs API for Text-to-Speech

const ELEVENLABS_API_URL = 'https://api.elevenlabs.io/v1/text-to-speech';

/**
 * Fetches an audio blob from ElevenLabs API
 * @param text The text to synthesize
 * @param apiKey The user's ElevenLabs API Key
 * @param voiceId The chosen voice ID
 * @returns Blob of the audio data (MPEG)
 */
export async function fetchElevenLabsAudio(text: string, apiKey: string, voiceId: string): Promise<Blob> {
    if (!apiKey || !voiceId) {
        throw new Error('Bạn cần nhập ElevenLabs API Key và Voice ID trong phần Cài đặt.');
    }

    if (!text || text.trim().length === 0) {
        throw new Error('Nội dung quá ngắn để đọc.');
    }

    try {
        const response = await fetch(`${ELEVENLABS_API_URL}/${voiceId}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'xi-api-key': apiKey,
                'Accept': 'audio/mpeg'
            },
            body: JSON.stringify({
                text: text,
                model_id: 'eleven_multilingual_v2', // Good for multiple languages including Vietnamese
                voice_settings: {
                    stability: 0.5,
                    similarity_boost: 0.75,
                    style: 0.0,
                    use_speaker_boost: true
                }
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Lỗi từ ElevenLabs API: ${response.status} - ${errorText}`);
        }

        const audioBlob = await response.blob();
        return audioBlob;

    } catch (error: any) {
        console.error('Error fetching audio from ElevenLabs:', error);
        throw new Error(error.message || 'Có lỗi xảy ra khi kết nối tới ElevenLabs. Vui lòng kiểm tra lại kết nối mạng hoặc API Key.');
    }
}
