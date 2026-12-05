import { useCallback, useEffect, useRef, useState } from 'react';

const VOICE_COMMAND_PREFIXES = [
  'adicionar no catalogo ',
  'adicionar no catálogo ',
  'adicione no catalogo ',
  'adicione no catálogo ',
  'adicionar o farmaco ',
  'adicionar o fármaco ',
  'adicionar farmaco ',
  'adicionar fármaco ',
  'adicione o farmaco ',
  'adicione o fármaco ',
  'adicione farmaco ',
  'adicione fármaco ',
  'adicionar medicamento ',
  'adicione medicamento ',
  'adicionar ',
  'adicione ',
  'cadastrar o farmaco ',
  'cadastrar o fármaco ',
  'cadastrar farmaco ',
  'cadastrar fármaco ',
  'cadastrar ',
  'cadastre ',
  'pesquisar o farmaco ',
  'pesquisar o fármaco ',
  'pesquisar farmaco ',
  'pesquisar fármaco ',
  'pesquisar medicamento ',
  'pesquisar ',
  'pesquise ',
  'buscar o farmaco ',
  'buscar o fármaco ',
  'buscar farmaco ',
  'buscar fármaco ',
  'buscar medicamento ',
  'buscar ',
  'busque ',
  'procurar farmaco ',
  'procurar fármaco ',
  'procurar ',
  'procure ',
  'no catalogo ',
  'no catálogo ',
  'do catalogo ',
  'do catálogo ',
  'por voz ',
  'com ia ',
  'via ia ',
  'o farmaco ',
  'o fármaco ',
  'farmaco ',
  'fármaco ',
  'o medicamento ',
  'medicamento ',
  'remedio ',
  'remédio ',
];

const TRIM_CHARS = /^[,.;:!? \t\n\r]+|[,.;:!? \t\n\r]+$/g;

export function cleanSpokenDrugQuery(raw: string): string {
  let cleaned = raw.trim().replace(TRIM_CHARS, '');
  let changed = true;
  while (changed) {
    changed = false;
    const lower = cleaned.toLowerCase();
    for (const prefix of VOICE_COMMAND_PREFIXES) {
      if (lower.startsWith(prefix)) {
        cleaned = cleaned.slice(prefix.length).trim().replace(TRIM_CHARS, '');
        changed = true;
        break;
      }
    }
  }
  return cleaned;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useVoiceInput(
  onResult: (query: string) => void,
  onError: (message: string) => void
) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onResultRef.current = onResult;
  }, [onResult]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore teardown abort error
      }
    };
  }, []);

  const startListening = useCallback(() => {
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop error
      }
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      onErrorRef.current(
        'Reconhecimento de voz não suportado neste navegador. Digite o nome do fármaco manualmente.'
      );
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'pt-BR';
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognition.continuous = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = (ev) => {
        setIsListening(false);
        switch (ev.error) {
          case 'not-allowed':
          case 'service-not-allowed':
            onErrorRef.current('Permissão de microfone necessária para pesquisa por voz.');
            break;
          case 'no-speech':
            onErrorRef.current('Nenhuma fala detectada. Tente falar novamente.');
            break;
          case 'audio-capture':
            onErrorRef.current('Erro ao capturar áudio do microfone.');
            break;
          case 'network':
            onErrorRef.current('Sem conexão para reconhecimento de voz online.');
            break;
          default:
            onErrorRef.current('Não foi possível reconhecer o nome do fármaco pela voz.');
        }
      };
      recognition.onresult = (ev) => {
        setIsListening(false);
        const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
        const cleaned = cleanSpokenDrugQuery(transcript);
        if (cleaned) {
          onResultRef.current(cleaned);
        } else {
          onErrorRef.current('Não foi possível identificar o fármaco falado.');
        }
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      onErrorRef.current('Não foi possível iniciar o microfone neste navegador.');
    }
  }, [isListening]);

  return { isListening, startListening };
}
