import { useState, useRef, useCallback, useEffect } from 'react';
import { CreateMLCEngine, type MLCEngine, type InitProgressReport } from '@mlc-ai/web-llm';

export type ModelStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ModelOption {
  id: string;
  label: string;
  size: string;
}

const MODEL_OPTIONS: ModelOption[] = [
  { id: 'Llama-3.2-3B-Instruct-q4f16_1-MLC', label: 'Llama 3.2 3B', size: '~1.5 GB' },
  { id: 'Llama-3.2-1B-Instruct-q4f16_1-MLC', label: 'Llama 3.2 1B', size: '~0.7 GB' },
  { id: 'Qwen2.5-3B-Instruct-q4f16_1-MLC', label: 'Qwen 2.5 3B', size: '~1.5 GB' },
  { id: 'Phi-3.5-mini-instruct-q4f16_1-MLC', label: 'Phi 3.5 Mini', size: '~2.2 GB' },
  { id: 'gemma-2-2b-it-q4f16_1-MLC', label: 'Gemma 2 2B', size: '~1.4 GB' },
];

const DEFAULT_MODEL = MODEL_OPTIONS[0].id;
const CACHE_DB = 'webllm-model-cache';
const CACHE_STORE = 'downloaded_models';
const CACHE_KEY = 'model_ids';

async function getCachedModels(): Promise<Set<string>> {
  try {
    const request = indexedDB.open(CACHE_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(CACHE_STORE)) {
        request.result.createObjectStore(CACHE_STORE);
      }
    };
    return new Promise((resolve) => {
      request.onsuccess = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(CACHE_STORE)) {
          database.close();
          resolve(new Set());
          return;
        }
        const tx = database.transaction(CACHE_STORE, 'readonly');
        const req = tx.objectStore(CACHE_STORE).get(CACHE_KEY);
        req.onsuccess = () => {
          const ids: string[] = req.result || [];
          database.close();
          resolve(new Set(ids));
        };
        req.onerror = () => {
          database.close();
          resolve(new Set());
        };
      };
      request.onerror = () => resolve(new Set());
    });
  } catch {
    return new Set();
  }
}

async function setCachedModel(modelId: string): Promise<void> {
  try {
    const existing = await getCachedModels();
    existing.add(modelId);
    const request = indexedDB.open(CACHE_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(CACHE_STORE)) {
        request.result.createObjectStore(CACHE_STORE);
      }
    };
    return new Promise((resolve) => {
      request.onsuccess = () => {
        const database = request.result;
        const tx = database.transaction(CACHE_STORE, 'readwrite');
        tx.objectStore(CACHE_STORE).put(Array.from(existing), CACHE_KEY);
        tx.oncomplete = () => {
          database.close();
          resolve();
        };
        tx.onerror = () => {
          database.close();
          resolve();
        };
      };
      request.onerror = () => resolve();
    });
  } catch {
    // ignore cache errors
  }
}

export function useWebLLM() {
  const [status, setStatus] = useState<ModelStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [currentModel, setCurrentModel] = useState<string>(DEFAULT_MODEL);
  const [error, setError] = useState<string | null>(null);
  const [cachedModels, setCachedModels] = useState<Set<string>>(new Set());
  const engineRef = useRef<MLCEngine | null>(null);
  const loadedModelRef = useRef<string | null>(null);

  useEffect(() => {
    getCachedModels().then(setCachedModels);
  }, []);

  const loadModel = useCallback(async (modelId: string) => {
    if (loadedModelRef.current === modelId && engineRef.current) {
      setStatus('ready');
      return;
    }

    setStatus('loading');
    setProgress(0);
    setError(null);

    try {
      if (engineRef.current) {
        engineRef.current.unload();
        engineRef.current = null;
        loadedModelRef.current = null;
      }

      const isCached = await getCachedModels().then((s) => s.has(modelId));

      const engine = await CreateMLCEngine(modelId, {
        initProgressCallback: (report: InitProgressReport) => {
          setProgress(Math.round(report.progress * 100));
          setProgressText(report.text);
        },
      });

      engineRef.current = engine;
      loadedModelRef.current = modelId;
      setStatus('ready');
      setProgress(100);

      if (!isCached) {
        await setCachedModel(modelId);
        setCachedModels(await getCachedModels());
      }
    } catch (err) {
      console.error('WebLLM load error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load model');
      setStatus('error');
    }
  }, []);

  const switchModel = useCallback(async (modelId: string) => {
    setCurrentModel(modelId);
    await loadModel(modelId);
  }, [loadModel]);

  const generate = useCallback(
    async (messages: ChatMessage[], onToken: (token: string) => void): Promise<string> => {
      if (!engineRef.current || loadedModelRef.current !== currentModel) {
        await loadModel(currentModel);
      }
      if (!engineRef.current) throw new Error('Engine not ready');

      const completion = await engineRef.current.chat.completions.create({
        messages,
        stream: true,
        temperature: 0.7,
        max_tokens: 2048,
      });

      let full = '';
      for await (const chunk of completion) {
        const delta = chunk.choices[0]?.delta?.content || '';
        if (delta) {
          full += delta;
          onToken(delta);
        }
      }

      await engineRef.current.resetChat();
      return full;
    },
    [currentModel, loadModel]
  );

  useEffect(() => {
    loadModel(DEFAULT_MODEL);
    return () => {
      if (engineRef.current) {
        engineRef.current.unload();
      }
    };
  }, [loadModel]);

  return {
    status,
    progress,
    progressText,
    currentModel,
    error,
    models: MODEL_OPTIONS,
    cachedModels,
    switchModel,
    generate,
  };
}
