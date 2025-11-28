
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Icon } from './Icon';
import * as geminiService from '../services/geminiService';
import { ChatMessage } from '../types';
import { Chat } from '@google/genai';

export const ChatBot: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatRef = useRef<Chat | null>(null);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (isOpen && !chatRef.current) {
            chatRef.current = geminiService.createChat();
            setMessages([{ sender: 'bot', text: '¡Hola! Soy tu asistente de IA. ¿En qué puedo ayudarte hoy? Psst... puedes escribir "resume" para obtener un resumen de nuestra charla.' }]);
        }
    }, [isOpen]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);
    
    const summarizeConversation = useCallback(async () => {
        setIsLoading(true);
        const conversationHistory = messages.map(m => `${m.sender === 'user' ? 'Usuario' : 'Asistente'}: ${m.text}`).join('\n');
        
        try {
            const summary = await geminiService.summarizeConversation(conversationHistory);
            setMessages(prev => [...prev, { sender: 'bot', text: `Aquí tienes un resumen:\n${summary}` }]);

        } catch (error) {
             console.error('Error al resumir la conversación:', error);
            setMessages(prev => [...prev, { sender: 'bot', text: 'Lo siento, no pude generar un resumen en este momento.' }]);
        } finally {
            setIsLoading(false);
        }
    }, [messages]);


    const handleSend = useCallback(async () => {
        if (input.trim() === '' || !chatRef.current) return;
        
        const command = input.trim().toLowerCase();
        if (command === 'resume' || command === 'resumen') {
            setInput('');
            await summarizeConversation();
            return;
        }


        const userMessage: ChatMessage = { sender: 'user', text: input };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        try {
            const responseStream = await chatRef.current.sendMessageStream({ message: input });
            let botResponse = '';
            setMessages(prev => [...prev, { sender: 'bot', text: '' }]);
            
            for await (const chunk of responseStream) {
                botResponse += chunk.text;
                setMessages(prev => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1].text = botResponse;
                    return newMessages;
                });
            }
        } catch (error) {
            console.error('Error en el chat de Gemini:', error);
            setMessages(prev => [...prev, { sender: 'bot', text: 'Lo siento, ocurrió un error. Inténtalo de nuevo.' }]);
        } finally {
            setIsLoading(false);
        }
    }, [input, summarizeConversation]);

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-5 right-5 bg-primary text-white p-4 rounded-full shadow-lg hover:bg-primary-dark transition-transform hover:scale-110"
                aria-label="Abrir chat"
            >
                <Icon name="ai" />
            </button>
        );
    }

    return (
        <div className="fixed bottom-5 right-5 w-[90vw] max-w-sm h-[70vh] max-h-[600px] bg-surface rounded-lg shadow-2xl flex flex-col z-50">
            <header className="bg-background p-4 flex justify-between items-center rounded-t-lg">
                <h3 className="font-bold text-lg">Asistente IA</h3>
                <button onClick={() => setIsOpen(false)} className="text-on-surface-variant hover:text-white">
                    <Icon name="close" />
                </button>
            </header>
            <div className="flex-1 p-4 overflow-y-auto bg-background/50">
                <div className="space-y-4">
                    {messages.map((msg, index) => (
                        <div key={index} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] p-3 rounded-lg ${msg.sender === 'user' ? 'bg-primary text-white' : 'bg-background'}`}>
                                <p className="text-sm" style={{ whiteSpace: 'pre-wrap' }}>{msg.text}{isLoading && msg.sender === 'bot' && index === messages.length -1 && <span className="inline-block w-2 h-4 bg-white ml-1 animate-ping"></span>}</p>
                            </div>
                        </div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>
            </div>
            <div className="p-4 border-t border-on-surface-variant/20">
                <div className="flex items-center bg-background rounded-lg">
                    <input
                        type="text"
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && !isLoading && handleSend()}
                        placeholder="Escribe un mensaje..."
                        className="flex-1 bg-transparent p-3 focus:outline-none"
                        disabled={isLoading}
                    />
                    <button onClick={handleSend} disabled={isLoading} className="p-3 text-primary disabled:text-gray-500">
                        <Icon name="send" />
                    </button>
                </div>
            </div>
        </div>
    );
};