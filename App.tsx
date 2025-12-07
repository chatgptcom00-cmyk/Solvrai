import React, { useState, useRef, useEffect } from 'react';
import { Message, Role, Attachment } from './types';
import { sendMessageStream } from './services/gemini'; // Now points to the OpenRouter implementation
import MessageBubble from './components/MessageBubble';
import InputArea from './components/InputArea';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const startNewChat = () => {
    setMessages([{
      id: 'welcome',
      role: Role.MODEL,
      text: "Hello! I'm Nova SolvR, powered by NK SIR CLASSES. I can help you solve math equations, debug code, or explain complex concepts. Upload an image or type a question to begin.",
      timestamp: Date.now()
    }]);
  };

  // Initialize Chat Session on mount
  useEffect(() => {
    startNewChat();
  }, []);

  // Auto-scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (text: string, attachments: Attachment[]) => {
    const userMessageId = Date.now().toString();
    const newUserMessage: Message = {
      id: userMessageId,
      role: Role.USER,
      text: text,
      attachments: attachments,
      timestamp: Date.now()
    };

    // Update UI with user message immediately
    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      // Create a placeholder for the model response
      const modelMessageId = (Date.now() + 1).toString();
      const initialModelMessage: Message = {
        id: modelMessageId,
        role: Role.MODEL,
        text: '', // Start empty to show "thinking" animation in MessageBubble
        timestamp: Date.now()
      };
      
      setMessages(prev => [...prev, initialModelMessage]);

      // Note: We filter out the temporary model message placeholder from the history sent to API
      // so the API doesn't see an empty assistant message at the end.
      const historyForApi = updatedMessages.filter(m => m.id !== modelMessageId);

      // Stream response
      const streamResult = sendMessageStream(historyForApi, text, attachments);
      
      let accumulatedText = '';

      for await (const chunk of streamResult) {
        accumulatedText += chunk;
        
        setMessages(prev => prev.map(msg => 
          msg.id === modelMessageId 
            ? { ...msg, text: accumulatedText }
            : msg
        ));
      }

    } catch (error) {
      console.error("Error sending message:", error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        role: Role.MODEL,
        text: "Sorry, I encountered an error. Please try again.",
        timestamp: Date.now(),
        isError: true
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-black text-gray-100">
      {/* Header */}
      <header className="flex-none bg-black/90 backdrop-blur-md border-b border-brand-900/30 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="bg-brand-500 p-2 rounded-lg text-black shadow-[0_0_15px_rgba(234,179,8,0.3)]">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z"></path><path d="M12 8v8"></path><path d="M8 12h8"></path></svg>
          </div>
          <div>
            <h1 className="font-bold text-xl text-brand-400 tracking-tight drop-shadow-sm">Nova SolvR</h1>
            <p className="text-xs text-brand-200/60 font-medium tracking-wide uppercase">NK SIR CLASSES</p>
          </div>
        </div>
        <div>
           <button 
             onClick={startNewChat}
             className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-brand-100/70 hover:text-brand-400 hover:bg-white/5 border border-transparent hover:border-brand-500/20 rounded-lg transition-all"
             title="Start New Chat"
           >
             <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"></path><path d="M16 21h5v-5"></path></svg>
             <span className="hidden sm:inline">New Chat</span>
           </button>
        </div>
      </header>

      {/* Main Chat Area */}
      <main className="flex-1 overflow-y-auto px-4 py-6 md:px-8 custom-scrollbar">
        <div className="max-w-4xl mx-auto flex flex-col justify-end min-h-full">
           {/* If empty state (technically replaced by welcome message, but good fallback) */}
           {messages.length === 0 && (
             <div className="flex flex-col items-center justify-center text-center opacity-30 py-20 text-brand-100">
               <p className="text-lg font-medium">Initializing System...</p>
             </div>
           )}

           {messages.map((msg) => (
             <MessageBubble key={msg.id} message={msg} />
           ))}
           <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Footer */}
      <footer className="flex-none bg-black/80 backdrop-blur-xl border-t border-white/5 pb-4 pt-2">
        <InputArea onSend={handleSendMessage} isLoading={isLoading} />
      </footer>
    </div>
  );
};

export default App;