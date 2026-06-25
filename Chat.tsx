import { useState, useRef, useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import { cn } from '../utils/cn';
import { Send, Bot } from 'lucide-react';

export default function Chat() {
  const { darkMode, agents, chatMessages, activeChatAgentId, setActiveChatAgent, sendMessage } = useAppStore();
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeAgent = agents.find(a => a.id === activeChatAgentId);
  const filteredMessages = chatMessages.filter(m => m.agentId === activeChatAgentId);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [filteredMessages.length]);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput('');
  };

  return (
    <div className="flex h-full animate-fade-in">
      {/* Agent List */}
      <div className={cn('w-64 border-r shrink-0 flex flex-col',
        darkMode ? 'bg-dark-900 border-dark-700' : 'bg-white border-dark-100')}>
        <div className={cn('px-4 py-4 border-b',
          darkMode ? 'border-dark-700' : 'border-dark-100')}>
          <h2 className={cn('text-sm font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>Agenten-Chat</h2>
          <p className="text-xs text-dark-400 mt-0.5">Wähle einen Agenten</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {agents.map(agent => {
            const lastMsg = [...chatMessages].filter(m => m.agentId === agent.id).pop();
            return (
              <button
                key={agent.id}
                onClick={() => setActiveChatAgent(agent.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-3 transition-colors text-left',
                  activeChatAgentId === agent.id
                    ? darkMode ? 'bg-dark-800' : 'bg-xel-50'
                    : darkMode ? 'hover:bg-dark-800' : 'hover:bg-dark-50'
                )}
              >
                <div className="relative">
                  <span className="text-xl">{agent.avatar}</span>
                  <span className={cn('absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2',
                    darkMode ? 'border-dark-900' : 'border-white',
                    agent.status === 'working' ? 'bg-green-500' : 'bg-dark-300')} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn('text-sm font-medium', darkMode ? 'text-dark-100' : 'text-dark-800')}>{agent.name}</p>
                  <p className="text-xs text-dark-400 truncate">
                    {lastMsg ? lastMsg.content.substring(0, 40) + '...' : agent.role}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {activeAgent ? (
          <>
            {/* Chat Header */}
            <div className={cn('px-6 py-4 border-b flex items-center gap-3 shrink-0',
              darkMode ? 'bg-dark-900 border-dark-700' : 'bg-white border-dark-100')}>
              <span className="text-2xl">{activeAgent.avatar}</span>
              <div>
                <h3 className={cn('font-semibold', darkMode ? 'text-white' : 'text-dark-900')}>{activeAgent.name}</h3>
                <p className="text-xs text-dark-400">{activeAgent.role} · {activeAgent.status === 'working' ? '🟢 Online' : '⚪ Offline'}</p>
              </div>
            </div>

            {/* Messages */}
            <div className={cn('flex-1 overflow-y-auto p-6 space-y-4',
              darkMode ? 'bg-dark-950' : 'bg-dark-50')}>
              {filteredMessages.map(msg => (
                <div key={msg.id} className={cn('flex gap-3 animate-fade-in',
                  msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                  {msg.role === 'agent' && (
                    <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center text-sm shrink-0',
                      darkMode ? 'bg-dark-800' : 'bg-white')}>
                      {activeAgent.avatar}
                    </div>
                  )}
                  <div className={cn(
                    'max-w-md px-4 py-3 rounded-2xl text-sm leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-xel-500 to-xel-700 text-white rounded-br-md'
                      : darkMode
                        ? 'bg-dark-800 text-dark-100 rounded-bl-md'
                        : 'bg-white text-dark-800 rounded-bl-md shadow-sm'
                  )}>
                    {msg.content}
                    <p className={cn('text-[10px] mt-1.5 text-right',
                      msg.role === 'user' ? 'text-white/60' : 'text-dark-400')}>
                      {new Date(msg.timestamp).toLocaleTimeString('de', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className={cn('px-6 py-4 border-t shrink-0',
              darkMode ? 'bg-dark-900 border-dark-700' : 'bg-white border-dark-100')}>
              <div className={cn('flex items-center gap-3 px-4 py-2.5 rounded-2xl',
                darkMode ? 'bg-dark-800' : 'bg-dark-50')}>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={`Nachricht an ${activeAgent.name}...`}
                  className={cn('flex-1 bg-transparent text-sm outline-none',
                    darkMode ? 'text-dark-100 placeholder:text-dark-500' : 'text-dark-800 placeholder:text-dark-400')}
                />
                <button
                  onClick={handleSend}
                  disabled={!input.trim()}
                  className={cn(
                    'w-9 h-9 rounded-xl flex items-center justify-center transition-all',
                    input.trim()
                      ? 'bg-gradient-to-r from-xel-500 to-xel-700 text-white hover:shadow-lg'
                      : darkMode ? 'bg-dark-700 text-dark-500' : 'bg-dark-200 text-dark-400'
                  )}
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Bot size={48} className="text-dark-300 mx-auto mb-3" />
              <p className={cn('font-medium', darkMode ? 'text-dark-300' : 'text-dark-500')}>
                Wähle einen Agenten zum Chatten
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
