import { useLocalStorage } from './useLocalStorage';

export interface AppSettings {
    geminiApiKey: string;
    elevenLabsApiKey: string;
    elevenLabsVoiceId: string;
}

const DEFAULT_SETTINGS: AppSettings = {
    geminiApiKey: '',
    elevenLabsApiKey: '',
    elevenLabsVoiceId: 'EXAVITQu4vr4xnSDxMaL', // Rachel or a good default female voice
};

export function useSettings() {
    const [settings, setSettings] = useLocalStorage<AppSettings>('book-tracker-settings', DEFAULT_SETTINGS);

    const updateSettings = (newSettings: Partial<AppSettings>) => {
        setSettings({ ...settings, ...newSettings });
    };

    return { settings, updateSettings };
}
