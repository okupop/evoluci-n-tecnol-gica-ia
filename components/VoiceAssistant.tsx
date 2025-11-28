
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Icon } from './Icon';
import * as geminiService from '../services/geminiService';
import { LiveServerMessage, LiveSession } from '@google/genai';

// --- Audio Helper Functions ---
function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}
function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}
async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}

export const VoiceAssistant: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [status, setStatus] = useState('Inactivo');
    const [lightsOn, setLightsOn] = useState(true);

    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    
    // For audio playback
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

    const stopListening = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if (scriptProcessorRef.current) {
            scriptProcessorRef.current.disconnect();
            scriptProcessorRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        if(sessionPromiseRef.current){
             sessionPromiseRef.current.then(session => session.close());
             sessionPromiseRef.current = null;
        }
        sourcesRef.current.forEach(source => source.stop());
        sourcesRef.current.clear();
        nextStartTimeRef.current = 0;

        setIsListening(false);
        setStatus('Inactivo');
    }, []);

    const startListening = useCallback(async () => {
        if (isListening) return;
        setIsListening(true);
        setStatus('Conectando...');

        try {
            if (!outputAudioContextRef.current || outputAudioContextRef.current.state === 'closed') {
                 outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            }

            const callbacks = {
                onopen: async () => {
                    setStatus('Escuchando... ¡Habla ahora!');
                    streamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
                    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                    
                    const source = audioContextRef.current.createMediaStreamSource(streamRef.current);
                    scriptProcessorRef.current = audioContextRef.current.createScriptProcessor(4096, 1, 1);
                    scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                        const l = inputData.length;
                        const int16 = new Int16Array(l);
                        for (let i = 0; i < l; i++) { int16[i] = inputData[i] * 32768; }
                        const pcmBlob = { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };

                        if (sessionPromiseRef.current) {
                            sessionPromiseRef.current.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        }
                    };
                    source.connect(scriptProcessorRef.current);
                    scriptProcessorRef.current.connect(audioContextRef.current.destination);
                },
                onmessage: async (message: LiveServerMessage) => {
                    if (message.toolCall) {
                        for (const fc of message.toolCall.functionCalls) {
                            if (fc.name === 'toggleStoreLights') {
                                const newStatus = fc.args.status === 'encendido';
                                setLightsOn(newStatus);
                                if(sessionPromiseRef.current) {
                                    sessionPromiseRef.current.then(session => session.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { result: "ok" }}}));
                                }
                            }
                        }
                    }
                    
                    const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData.data;
                    if (audioData && outputAudioContextRef.current) {
                        const outputCtx = outputAudioContextRef.current;
                        nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                        const audioBuffer = await decodeAudioData(decode(audioData), outputCtx, 24000, 1);
                        const source = outputCtx.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(outputCtx.destination);
                        source.addEventListener('ended', () => sourcesRef.current.delete(source));
                        source.start(nextStartTimeRef.current);
                        nextStartTimeRef.current += audioBuffer.duration;
                        sourcesRef.current.add(source);
                    }
                },
                onerror: (e: ErrorEvent) => {
                    console.error('Error de Live API:', e);
                    setStatus('Error de conexión');
                    stopListening();
                },
                onclose: () => {
                    if (isListening) {
                        setStatus('Conexión cerrada');
                        stopListening();
                    }
                },
            };

            sessionPromiseRef.current = geminiService.connectLive(callbacks);

        } catch (error) {
            console.error('Error al iniciar el asistente de voz:', error);
            setStatus('Error de micrófono');
            stopListening();
        }
    }, [isListening, stopListening]);

    useEffect(() => {
        return () => {
            stopListening();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleToggleListening = () => {
        if (isListening) {
            stopListening();
        } else {
            startListening();
        }
    };
    
    return (
        <>
            <button onClick={() => setIsOpen(true)} className="text-on-surface-variant hover:text-primary transition-colors">
                <Icon name="mic" />
            </button>
            {isOpen && (
                <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50" onClick={() => setIsOpen(false)}>
                    <div className={`relative w-full max-w-md bg-surface p-8 rounded-2xl shadow-xl text-center transition-colors duration-500 ${!lightsOn ? 'bg-gray-900 text-gray-400' : ''}`} onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => setIsOpen(false)} className="absolute top-4 right-4 text-on-surface-variant hover:text-white">
                            <Icon name="close" />
                        </button>
                        <h2 className="text-2xl font-bold mb-4">Asistente de Voz IA</h2>
                        <p className="text-on-surface-variant mb-6 min-h-[24px]">{status}</p>
                        <button
                            onClick={handleToggleListening}
                            className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto transition-colors ${isListening ? 'bg-red-500 hover:bg-red-600' : 'bg-primary hover:bg-primary-dark'}`}
                        >
                            <Icon name={isListening ? 'stop' : 'mic'} className="w-12 h-12 text-white" />
                        </button>
                         <p className="mt-4 text-xs text-on-surface-variant">Puedes probar a decir "apaga las luces" o "enciende las luces"</p>
                         <div className={`absolute top-2 left-2 w-4 h-4 rounded-full transition-colors ${lightsOn ? 'bg-yellow-300' : 'bg-gray-600'}`}></div>
                    </div>
                </div>
            )}
        </>
    );
};
