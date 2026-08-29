import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Sparkles,
  Send,
  Loader2,
  Cpu,
  AlertCircle,
  Trash2,
  BookOpen,
  ChevronDown,
} from 'lucide-react';
import type { ProjectItem } from '@/types';
import { useWebLLM, type ChatMessage } from '@/hooks/useWebLLM';

interface Props {
  projectId: string;
  items: ProjectItem[];
}

function buildRAGContext(items: ProjectItem[]): string {
  if (items.length === 0) return '';

  const maxItems = 20;
  const sorted = [...items].sort((a, b) => {
    const relOrder = { high: 0, medium: 1, low: 2, unrated: 3 };
    return relOrder[a.relevance] - relOrder[b.relevance];
  });

  const selected = sorted.slice(0, maxItems);
  const chunks = selected.map((item, i) => {
    const parts: string[] = [`[${i + 1}] Title: ${item.title}`];
    if (item.authors.length > 0) parts.push(`Authors: ${item.authors.join(', ')}`);
    if (item.publish_date) parts.push(`Date: ${item.publish_date}`);
    if (item.abstract) parts.push(`Abstract: ${item.abstract.slice(0, 500)}`);
    if (item.keywords.length > 0) parts.push(`Keywords: ${item.keywords.join(', ')}`);
    if (item.notes) parts.push(`Notes: ${item.notes}`);
    parts.push(`Source: ${item.source}`);
    return parts.join('\n');
  });

  return chunks.join('\n\n---\n\n');
}

function buildSystemPrompt(itemCount: number, context: string): string {
  return `You are a research assistant helping with a literature review. You have access to ${itemCount} items saved in the user's library${itemCount > 20 ? ' (showing the 20 most relevant)' : ''}.

Here is the library context:

${context}

Instructions:
- Answer questions based on the provided library context above.
- When referencing specific items, cite them as [1], [2], etc. matching the numbers in the context.
- If the library does not contain enough information to answer, say so clearly and suggest what the user might search for.
- Be concise but thorough. Use bullet points where helpful.
- Do not make up information that is not in the library context.`;
}

export function AIPanel({ items }: Props) {
  const { status, progress, progressText, currentModel, error, models, cachedModels, switchModel, generate } = useWebLLM();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showModelSelect, setShowModelSelect] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const ragContext = useMemo(() => buildRAGContext(items), [items]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || isGenerating || status !== 'ready') return;

    const userMessage: ChatMessage = { role: 'user', content: input.trim() };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsGenerating(true);

    const systemPrompt = buildSystemPrompt(items.length, ragContext);
    const apiMessages: ChatMessage[] = [
      { role: 'system', content: systemPrompt },
      ...messages.filter((m) => m.role !== 'system'),
      userMessage,
    ];

    const assistantIdx = messages.length + 1;
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    try {
      await generate(apiMessages, (token) => {
        setMessages((prev) => {
          const next = [...prev];
          next[assistantIdx] = { role: 'assistant', content: next[assistantIdx].content + token };
          return next;
        });
      });
    } catch (err) {
      setMessages((prev) => {
        const next = [...prev];
        next[assistantIdx] = {
          role: 'assistant',
          content: `Error: ${err instanceof Error ? err.message : 'Generation failed.'}`,
        };
        return next;
      });
    } finally {
      setIsGenerating(false);
    }
  }, [input, isGenerating, status, messages, items.length, ragContext, generate]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    setMessages([]);
  };

  const suggestions = [
    'Summarize the key findings across all articles in my library',
    'What are the common themes in my saved research?',
    'Which articles discuss similar methodologies?',
    'What gaps exist in my current literature review?',
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-12rem)]">
      {/* Model bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 flex-shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="relative">
            <button
              onClick={() => setShowModelSelect((v) => !v)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Cpu className="w-4 h-4 text-slate-500" />
              {models.find((m) => m.id === currentModel)?.label || currentModel}
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>
            {showModelSelect && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowModelSelect(false)} />
                <div className="absolute top-full left-0 mt-1 z-20 bg-white border border-slate-200 rounded-lg shadow-lg py-1 min-w-[220px]">
                  {models.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        switchModel(m.id);
                        setShowModelSelect(false);
                      }}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-slate-50 transition-colors flex items-center justify-between gap-2 ${
                        m.id === currentModel ? 'text-blue-600 font-medium' : 'text-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {m.label}
                        {cachedModels.has(m.id) && (
                          <span className="text-xs text-emerald-600 font-medium">cached</span>
                        )}
                      </span>
                      <span className="text-xs text-slate-400">{m.size}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                status === 'ready'
                  ? 'bg-emerald-500'
                  : status === 'loading'
                    ? 'bg-amber-400 animate-pulse'
                    : status === 'error'
                      ? 'bg-red-500'
                      : 'bg-slate-300'
              }`}
            />
            <span className="text-xs text-slate-500">
              {status === 'ready' && 'Model ready'}
              {status === 'loading' && `Loading... ${progress}%`}
              {status === 'idle' && 'Initializing...'}
              {status === 'error' && 'Error'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5" />
            {items.length} items in context
          </span>
          {messages.length > 0 && (
            <button
              onClick={handleClear}
              className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Loading progress */}
      {status === 'loading' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 mb-4 flex-shrink-0">
          <div className="flex items-center gap-3 mb-3">
            <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
            <div>
              <p className="text-sm font-medium text-slate-700">Downloading AI model...</p>
              <p className="text-xs text-slate-400">{progressText || 'Initializing'}</p>
            </div>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-slate-400 mt-2">
            This runs entirely in your browser. The model is cached after first download.
          </p>
        </div>
      )}

      {/* Error */}
      {status === 'error' && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex items-start gap-3 flex-shrink-0">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-900">Failed to load AI model</p>
            <p className="text-xs text-red-700 mt-1">{error}</p>
            <button
              onClick={() => switchModel(currentModel)}
              className="text-xs font-medium text-red-600 hover:text-red-700 mt-2"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.length === 0 && status === 'ready' && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center mb-4">
              <Sparkles className="w-7 h-7 text-blue-500" />
            </div>
            <h2 className="text-lg font-semibold text-slate-700 mb-1">Ask about your research</h2>
            <p className="text-sm text-slate-400 max-w-md mb-6">
              I can answer questions based on the {items.length} items in your library. Try one of these:
            </p>
            <div className="space-y-2 w-full max-w-md">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => setInput(s)}
                  className="w-full text-left px-4 py-2.5 text-sm text-slate-600 bg-white border border-slate-200 rounded-lg hover:border-blue-300 hover:bg-blue-50/50 transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-xl px-4 py-3 ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {msg.role === 'assistant' && i === messages.length - 1 && isGenerating && !msg.content ? (
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 text-slate-400 animate-spin" />
                  <span className="text-sm text-slate-400">Thinking...</span>
                </div>
              ) : (
                <div className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="flex-shrink-0">
        <div className="bg-white border border-slate-200 rounded-xl p-2 flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={status !== 'ready' ? 'AI model is loading...' : 'Ask a question about your library...'}
            disabled={status !== 'ready' || isGenerating}
            rows={1}
            className="flex-1 resize-none px-3 py-2 text-sm text-slate-700 placeholder-slate-400 focus:outline-none disabled:opacity-50 max-h-32"
            style={{ minHeight: '38px' }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || status !== 'ready' || isGenerating}
            className="flex items-center justify-center w-9 h-9 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex-shrink-0"
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
        <p className="text-xs text-slate-400 mt-1.5 text-center">
          AI runs locally in your browser. Answers are based on your library items only.
        </p>
      </div>
    </div>
  );
}
