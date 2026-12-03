import React, { useState } from 'react';
import { Send } from 'lucide-react';
import { CoachMessage, Language } from '../types';
import { getT } from '../i18n';

interface ChatViewProps {
  lang: Language;
  messages: CoachMessage[];
  senderRole: 'client' | 'coach';
  onSendMessage: (text: string) => Promise<void>;
}

export const ChatView: React.FC<ChatViewProps> = ({
  lang,
  messages,
  senderRole,
  onSendMessage,
}) => {
  const t = getT(lang);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await onSendMessage(text.trim());
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-3xl bg-white dark:bg-[#19161B] border border-[#F0E2E5] dark:border-[#2B252E] flex flex-col h-[560px]">
      <div className="px-6 py-4 border-b border-[#F0E2E5] dark:border-[#2B252E]">
        <h1 className="text-lg font-bold text-[#1B1718] dark:text-[#F7F3F4]">{t('chatTitle')}</h1>
        <p className="text-xs text-[#6B6063] dark:text-[#A89CA1]">{t('chatSubtitle')}</p>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-[#6B6063] dark:text-[#A89CA1]">
            {t('noMessages')}
          </div>
        ) : (
          messages.map((m) => {
            const isSelf = m.senderRole === senderRole;
            return (
              <div key={m.id} className={`flex flex-col ${isSelf ? 'items-end' : 'items-start'}`}>
                <span className="text-[11px] text-[#6B6063] dark:text-[#A89CA1] mb-1 px-1">
                  {m.senderName}
                </span>
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isSelf
                      ? 'bg-[#BF3F58] dark:bg-[#D9536F] text-white'
                      : 'bg-[#FAF1F3] dark:bg-[#241F27] text-[#1B1718] dark:text-[#F7F3F4]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            );
          })
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-[#F0E2E5] dark:border-[#2B252E] flex items-center gap-2.5"
      >
        <input
          type="text"
          maxLength={1000}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={senderRole === 'coach' ? t('typeCoachReply') : t('typeMessage')}
          className="flex-1 h-12 rounded-2xl bg-[#FDF7F8] dark:bg-[#231E26] border border-[#F0E2E5] dark:border-[#322B35] px-4 text-sm text-[#1B1718] dark:text-[#F7F3F4] focus:outline-none focus:ring-2 focus:ring-[#BF3F58]"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          aria-label={t('send')}
          className="min-h-[48px] px-5 rounded-2xl bg-[#BF3F58] dark:bg-[#D9536F] text-white font-semibold text-sm inline-flex items-center gap-2 hover:opacity-95 disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          <Send className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">{t('send')}</span>
        </button>
      </form>
    </div>
  );
};
