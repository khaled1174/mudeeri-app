import { useState, useEffect, useRef, useCallback } from 'react';
import { playMicStartSound, playMicEndSound } from './soundEffects';

interface SpeechRecognitionHook {
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  isSupported: boolean;
  error: string | null;
  startListening: (overrideLang?: any) => void;
  stopListening: () => void;
  resetTranscript: () => void;
}

// Type declarations for Web Speech API
interface IWindow extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export function useSpeechRecognition(
  onResult?: (text: string, isFinal: boolean) => void,
  defaultLang: string = 'ar-SA'
): SpeechRecognitionHook {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSupported] = useState(() => {
    if (typeof window === 'undefined') return false;
    const win = window as unknown as IWindow;
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  });
  const recognitionRef = useRef<any>(null);
  const onResultRef = useRef(onResult);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    const win = typeof window !== 'undefined' ? (window as unknown as IWindow) : null;
    const SpeechRecognition = win?.SpeechRecognition || win?.webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = defaultLang;

      recognition.onstart = () => {
        setIsListening(true);
        setError(null);
        playMicStartSound();
      };

      recognition.onresult = (event: any) => {
        let interim = '';
        let final = '';

        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            final += res[0].transcript + ' ';
          } else {
            interim += res[0].transcript;
          }
        }

        const fullText = (final + interim).trim();
        setTranscript(fullText);
        setInterimTranscript(interim);

        if (onResultRef.current && fullText) {
          const isLatestFinal = event.results[event.results.length - 1]?.isFinal || false;
          onResultRef.current(fullText, isLatestFinal);
        }
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setError('يرجى السماح بالوصول إلى الميكروفون لاستخدام الإملاء الصوتي');
        } else if (event.error === 'no-speech') {
          // Silent ignore
        } else {
          setError('تعذر الاستماع، يرجى المحاولة مرة أخرى');
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
        playMicEndSound();
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, [defaultLang]);

  const startListening = useCallback((overrideLang?: any) => {
    setError(null);
    if (!recognitionRef.current) {
      setError('خاصية الإملاء الصوتي غير مدعومة في متصفحك الحالي');
      return;
    }
    try {
      if (typeof overrideLang === 'string') {
        recognitionRef.current.lang = overrideLang;
      }
      recognitionRef.current.start();
    } catch {
      // If already started, stop then restart
      try {
        recognitionRef.current.stop();
        setTimeout(() => recognitionRef.current?.start(), 150);
      } catch (err) {
        console.error(err);
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
    setIsListening(false);
  }, []);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
    setError(null);
  }, []);

  return {
    isListening,
    transcript,
    interimTranscript,
    isSupported,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
}
