import { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Volume2, Loader2 } from 'lucide-react';
import { Button } from './Button';
import { useSettings } from '../hooks/useSettings';
import { fetchElevenLabsAudio } from '../utils/elevenLabsApi';

interface AudioPlayerProps {
    text: string;
    onEnd?: () => void;
}

export function AudioPlayer({ text, onEnd }: AudioPlayerProps) {
    const { settings } = useSettings();
    const [isPlaying, setIsPlaying] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Store the HTMLAudioElement
    const audioRef = useRef<HTMLAudioElement | null>(null);
    // Store the Blob URL to prevent memory leaks
    const blobUrlRef = useRef<string | null>(null);

    // Cleanup on unmount or URL change
    useEffect(() => {
        return () => {
            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }
            if (blobUrlRef.current) {
                URL.revokeObjectURL(blobUrlRef.current);
            }
        };
    }, []);

    const initAudio = async () => {
        if (!settings.elevenLabsApiKey || !settings.elevenLabsVoiceId) {
            alert('Vui lòng vào Cài đặt để nhập ElevenLabs API Key và Voice ID trước khi sử dụng tính năng Nghe.');
            return;
        }

        setIsLoading(true);
        try {
            const blob = await fetchElevenLabsAudio(text, settings.elevenLabsApiKey, settings.elevenLabsVoiceId);

            // Cleanup previous blob URL
            if (blobUrlRef.current) {
                URL.revokeObjectURL(blobUrlRef.current);
            }

            const url = URL.createObjectURL(blob);
            blobUrlRef.current = url;

            const audio = new Audio(url);

            audio.onended = () => {
                setIsPlaying(false);
                setIsPaused(false);
                if (onEnd) onEnd();
            };

            audio.onerror = (e) => {
                console.error('Audio playback error:', e);
                setIsPlaying(false);
                setIsPaused(false);
                alert('Có lỗi xảy ra khi phát âm thanh.');
            };

            audioRef.current = audio;

            // Auto play after fetching
            await audio.play();
            setIsPlaying(true);
            setIsPaused(false);

        } catch (error: any) {
            alert(error.message || 'Lỗi xử lý âm thanh');
        } finally {
            setIsLoading(false);
        }
    };

    const handlePlayPause = () => {
        if (isLoading) return;

        if (audioRef.current) {
            if (isPlaying && !isPaused) {
                // Pause
                audioRef.current.pause();
                setIsPaused(true);
            } else {
                // Resume
                audioRef.current.play();
                setIsPaused(false);
                setIsPlaying(true);
            }
        } else {
            // First time playing -> fetch audio
            initAudio();
        }
    };

    const handleStop = () => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            setIsPlaying(false);
            setIsPaused(false);
        }
    };

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.5rem 1rem',
            backgroundColor: 'var(--bg-tertiary)',
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--border-color)',
            width: 'fit-content'
        }}>
            <Button
                variant={isPlaying && !isPaused ? 'primary' : 'secondary'}
                size="sm"
                disabled={isLoading}
                onClick={handlePlayPause}
                style={{ borderRadius: '50%', padding: '0.5rem', minWidth: 'unset', width: '36px', height: '36px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}
            >
                {isLoading ? <Loader2 size={16} className="animate-spin" /> : (
                    isPlaying && !isPaused ? <Pause size={16} /> : <Play size={16} style={{ marginLeft: '2px' }} />
                )}
            </Button>

            {isPlaying && (
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleStop}
                    style={{ borderRadius: '50%', padding: '0.5rem', minWidth: 'unset', width: '36px', height: '36px', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#ef4444' }}
                >
                    <Square size={16} />
                </Button>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: isPlaying && !isPaused ? 'var(--accent-primary)' : 'var(--text-tertiary)' }}>
                {isPlaying && !isPaused ? (
                    <div style={{ display: 'flex', gap: '3px', alignItems: 'flex-end', height: '16px' }}>
                        <div className="audio-bar animate-wave-1" style={{ width: '3px', height: '100%', backgroundColor: 'currentColor', borderRadius: '2px' }}></div>
                        <div className="audio-bar animate-wave-2" style={{ width: '3px', height: '60%', backgroundColor: 'currentColor', borderRadius: '2px' }}></div>
                        <div className="audio-bar animate-wave-3" style={{ width: '3px', height: '80%', backgroundColor: 'currentColor', borderRadius: '2px' }}></div>
                        <div className="audio-bar animate-wave-1" style={{ width: '3px', height: '40%', backgroundColor: 'currentColor', borderRadius: '2px' }}></div>
                    </div>
                ) : (
                    <Volume2 size={18} />
                )}
                <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>
                    {isLoading ? 'Đang tải Audio...' : (isPlaying ? (isPaused ? 'Đã tạm dừng' : 'Đang đọc...') : 'Nghe Tóm tắt')}
                </span>
            </div>

            {/* Inject simple CSS keyframes for the wave animation if not global */}
            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes wave {
                    0% { height: 20%; }
                    50% { height: 100%; }
                    100% { height: 20%; }
                }
                .animate-wave-1 { animation: wave 1.2s infinite ease-in-out; }
                .animate-wave-2 { animation: wave 1.2s infinite ease-in-out; animation-delay: 0.2s; }
                .animate-wave-3 { animation: wave 1.2s infinite ease-in-out; animation-delay: 0.4s; }
            `}} />
        </div>
    );
}
