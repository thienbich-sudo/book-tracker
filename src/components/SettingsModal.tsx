import { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Input } from './Input';
import { useSettings } from '../hooks/useSettings';
import { Settings, Key, User } from 'lucide-react';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
    const { settings, updateSettings } = useSettings();
    const [geminiApiKey, setGeminiApiKey] = useState(settings.geminiApiKey || '');
    const [elevenLabsApiKey, setElevenLabsApiKey] = useState(settings.elevenLabsApiKey || '');
    const [elevenLabsVoiceId, setElevenLabsVoiceId] = useState(settings.elevenLabsVoiceId || '');

    useEffect(() => {
        if (isOpen) {
            setGeminiApiKey(settings.geminiApiKey || '');
            setElevenLabsApiKey(settings.elevenLabsApiKey || '');
            setElevenLabsVoiceId(settings.elevenLabsVoiceId || '');
        }
    }, [isOpen, settings]);

    const handleSave = () => {
        updateSettings({
            geminiApiKey,
            elevenLabsApiKey,
            elevenLabsVoiceId
        });
        onClose();
        // Could trigger a toast notification here
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Cài đặt Ứng dụng"
            maxWidth="500px"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>Huỷ</Button>
                    <Button variant="primary" onClick={handleSave}>Lưu cài đặt</Button>
                </>
            }
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--accent-primary)' }}>
                        <Settings size={20} />
                        <h3 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>Google Gemini API</h3>
                    </div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                        Dùng để phân tích nội dung truyện và tạo ra các đoạn văn tóm tắt chương tự động. (Miễn phí qua Google AI Studio).
                    </p>
                    <Input
                        label="Gemini API Key"
                        type="password"
                        placeholder="AIzaSy..."
                        value={geminiApiKey}
                        onChange={(e) => setGeminiApiKey(e.target.value)}
                        icon={<Key size={18} />}
                    />
                </div>

                <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--accent-primary)' }}>
                        <Settings size={20} />
                        <h3 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0 }}>ElevenLabs TTS API</h3>
                    </div>
                    <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                        Cung cấp công nghệ Text-to-Speech với giọng nói chân thực, truyền cảm như Youtuber dùng cho việc Nghe Sách.
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <Input
                            label="ElevenLabs API Key"
                            type="password"
                            placeholder="Nhập API Key..."
                            value={elevenLabsApiKey}
                            onChange={(e) => setElevenLabsApiKey(e.target.value)}
                            icon={<Key size={18} />}
                        />
                        <Input
                            label="Voice ID (Bắt buộc)"
                            placeholder="VD: EXAVITQu4vr4xnSDxMaL"
                            value={elevenLabsVoiceId}
                            onChange={(e) => setElevenLabsVoiceId(e.target.value)}
                            icon={<User size={18} />}
                        />
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: '-0.5rem' }}>
                            Sử dụng các ID giọng nữ tiếng Việt trên ElevenLabs (Gợi ý giọng Rachel/Bella hỗ trợ Đa ngôn ngữ v2).
                        </p>
                    </div>
                </div>
            </div>
        </Modal>
    );
}
