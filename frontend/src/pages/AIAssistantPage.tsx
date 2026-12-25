import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DashboardLayout } from '../components/DashboardLayout';
import { aiAPI } from '../services/api';
import { ChatMessage, Conversation, CreditCard } from '../types';
import { ArrowUp, Bot, User, Trash2, Loader2, Plus, Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { RecommendationCard } from '../components/RecommendationCard';
import { CardDetailModal } from '../components/CardDetailModal';

const STARTER_PROMPTS = [
  'Best credit card for frequent travellers with airport lounge access',
  'Best lifetime-free credit card for online shopping & cashback',
  'I spend heavily on dining, food delivery, and groceries every month',
  'Compare HDFC Millennia and CASHBACK SBI Card',
];

const renderFormattedText = (text: string) => {
  return text.split('\n').map((line, lineIdx) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    return (
      <p key={lineIdx} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {parts.map((part, i) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={i} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <React.Fragment key={i}>{part}</React.Fragment>
          )
        )}
      </p>
    );
  });
};

export const AIAssistantPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeConvId, setActiveConvId] = useState<string | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null);

  // Voice Input & Read-Aloud states
  const [isListening, setIsListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const baseInputRef = useRef<string>('');

  useEffect(() => {
    loadConversation();
  }, [searchParams]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
        window.speechSynthesis?.cancel();
      } catch {}
    };
  }, []);

  const loadConversation = async () => {
    try {
      const { data } = await aiAPI.getHistory();
      const convs: Conversation[] = data.conversations || [];
      const requestedId = searchParams.get('conv');
      if (requestedId) {
        const found = convs.find((c) => c._id === requestedId);
        if (found) {
          setActiveConvId(found._id);
          setMessages(found.messages);
          return;
        }
      }
      if (convs.length > 0 && !activeConvId) {
        setActiveConvId(convs[0]._id);
        setMessages(convs[0].messages);
      }
    } catch {}
  };

  const stopVoiceInput = () => {
    try {
      recognitionRef.current?.stop();
    } catch {}
    setIsListening(false);
  };

  const toggleVoiceInput = () => {
    if (isListening) {
      stopVoiceInput();
      return;
    }

    const SpeechRecognitionAPI =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) {
      setError('Voice input is supported in Google Chrome and Microsoft Edge browsers.');
      return;
    }

    setError('');
    baseInputRef.current = input.trim();

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onstart = () => setIsListening(true);

    recognition.onresult = (event: any) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      const prefix = baseInputRef.current ? `${baseInputRef.current} ` : '';
      setInput(`${prefix}${transcript}`.trim());
    };

    recognition.onerror = (event: any) => {
      if (event.error === 'not-allowed') {
        setError('Microphone permission denied. Please allow mic access in your browser.');
      } else if (event.error !== 'aborted') {
        setError(`Voice recognition error: ${event.error}`);
      }
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const toggleSpeakMessage = (idx: number, rawText: string) => {
    if (!('speechSynthesis' in window)) {
      setError('Voice playback is not supported in this browser.');
      return;
    }
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = rawText.replace(/\*\*/g, '').replace(/[•👋💳😊👍🔄⚠️]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'en-IN';
    utterance.rate = 1;
    utterance.onend = () => setSpeakingIdx(null);
    utterance.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utterance);
  };

  const sendMessage = async (textToSend?: string) => {
    if (isListening) stopVoiceInput();
    const text = (textToSend ?? input).trim();
    if (!text || loading) return;
    setError('');
    if (!textToSend) setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setLoading(true);
    try {
      const { data } = await aiAPI.chat(text, activeConvId);
      setActiveConvId(data.conversation._id);
      setMessages(data.conversation.messages);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to get response.');
      setMessages((prev) => prev.slice(0, -1));
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    stopVoiceInput();
    window.speechSynthesis?.cancel();
    setSpeakingIdx(null);
    setActiveConvId(undefined);
    setMessages([]);
    setError('');
    setSearchParams({});
  };

  const handleClear = async () => {
    if (activeConvId) await aiAPI.clearHistory(activeConvId);
    handleNewChat();
  };

  return (
    <DashboardLayout>
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-between min-h-[calc(100vh-8rem)]">
        {/* Top Action Strip */}
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-navy-900 text-white">
              <Bot className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold text-navy-900">CardCompass Assistant</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100 transition shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" /> New Chat
            </button>
            {messages.length > 0 && (
              <button
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition shadow-xs"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
        </div>

        {/* ChatGPT-Style Conversation Stream */}
        <div className="flex-1 overflow-y-auto py-4 space-y-6">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-8">
              <div className="space-y-2">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-900 to-blue-700 text-white shadow-md">
                  <Bot className="h-7 w-7" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 pt-2">
                  What credit card are you looking for?
                </h1>
                <p className="text-sm text-slate-500 max-w-lg mx-auto">
                  Type or tap the mic to ask anything about credit cards, fees, rewards, lounge access, CIBIL score, or card comparisons.
                </p>
              </div>

              <div className="grid w-full gap-3 sm:grid-cols-2 text-left">
                {STARTER_PROMPTS.map((p) => (
                  <button
                    key={p}
                    onClick={() => sendMessage(p)}
                    className="rounded-2xl border border-slate-200 bg-white p-4 text-xs sm:text-sm font-medium text-navy-900 shadow-xs hover:border-blue-300 hover:bg-blue-50/40 transition"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={idx} className={`flex gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-900 text-white mt-0.5">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div className={`max-w-3xl space-y-2.5 ${msg.role === 'user' ? 'items-end flex flex-col' : 'flex-1'}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm space-y-1 ${
                      msg.role === 'user'
                        ? 'bg-navy-900 text-white rounded-br-sm'
                        : 'bg-white border border-slate-200/80 text-slate-800 shadow-xs'
                    }`}
                  >
                    {renderFormattedText(msg.content)}
                  </div>

                  {msg.role === 'assistant' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleSpeakMessage(idx, msg.content)}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 hover:bg-slate-100 hover:text-navy-900 transition"
                      >
                        {speakingIdx === idx ? (
                          <>
                            <VolumeX className="h-3.5 w-3.5 text-rose-600" /> Stop Voice
                          </>
                        ) : (
                          <>
                            <Volume2 className="h-3.5 w-3.5" /> Listen
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {msg.followUpOptions && msg.followUpOptions.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {msg.followUpOptions.map((opt) => (
                        <button
                          key={opt}
                          onClick={() => sendMessage(opt)}
                          className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}

                  {msg.recommendations && msg.recommendations.length > 0 && (
                    <div className="space-y-3 pt-1">
                      {msg.recommendations.map((card, i) => (
                        <RecommendationCard key={card._id} card={card} rank={i + 1} onViewDetails={setSelectedCard} />
                      ))}
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white mt-0.5">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-center gap-3 text-sm text-slate-500">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-white">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
              <span>Thinking...</span>
            </div>
          )}
          {error && <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{error}</div>}
          <div ref={bottomRef} />
        </div>

        {/* Sticky Bottom ChatGPT-Style Prompt Bar with Voice Mic */}
        <div className="sticky bottom-0 bg-slate-50/90 backdrop-blur-md pt-3 pb-2">
          {isListening && (
            <div className="mb-2 flex items-center justify-center gap-2 text-xs font-semibold text-rose-600">
              <span className="h-2 w-2 rounded-full bg-rose-600 animate-ping" />
              Listening... speak now (tap mic again to stop)
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className={`flex items-center gap-2 rounded-2xl border bg-white p-2 shadow-md transition ${
              isListening
                ? 'border-rose-400 ring-2 ring-rose-100'
                : 'border-slate-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100'
            }`}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isListening ? 'Listening to your voice...' : 'Message or tap mic to speak...'}
              className="flex-1 bg-transparent px-3 py-2 text-sm text-navy-900 placeholder-slate-400 focus:outline-none"
            />

            <button
              type="button"
              onClick={toggleVoiceInput}
              title={isListening ? 'Stop Voice Input' : 'Speak Voice Message'}
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse hover:bg-rose-700'
                  : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
              }`}
            >
              {isListening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </button>

            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 transition"
              title="Send message"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
          </form>
          <p className="mt-1.5 text-center text-[11px] text-slate-400">
            Credit cards only. Never share card numbers, CVV, PIN, or OTP.
          </p>
        </div>
      </div>
      <CardDetailModal card={selectedCard} onClose={() => setSelectedCard(null)} />
    </DashboardLayout>
  );
};