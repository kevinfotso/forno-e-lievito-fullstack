import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
	LoaderCircle,
	Mic,
	MicOff,
	MessageCircle,
	Paperclip,
	Pizza,
	Send,
	Sparkles,
	X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { getCsrfToken } from '../api/client.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import './PizzaChatWidget.css';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_FILE_EXTENSIONS = new Set(['pdf', 'docx', 'txt']);
const SPEECH_LOCALES = {
	it: 'it-IT',
	fr: 'fr-FR',
	en: 'en-US',
};

async function consumeSseStream(response, onContent) {
	if (!response.body) {
		throw new Error('Streaming response body is unavailable.');
	}

	const reader = response.body.getReader();
	const decoder = new TextDecoder();
	let buffer = '';
	let dataLines = [];

	function dispatchEvent() {
		if (dataLines.length) {
			onContent(dataLines.join('\n'));
			dataLines = [];
		}
	}

	function processLine(line) {
		if (line.endsWith('\r')) {
			line = line.slice(0, -1);
		}
		if (line === '') {
			dispatchEvent();
		} else if (line.startsWith('data:')) {
			dataLines.push(line.slice(5).replace(/^ /, ''));
		}
	}

	while (true) {
		const { done, value } = await reader.read();
		buffer += decoder.decode(value, { stream: !done });

		let newlineIndex = buffer.indexOf('\n');
		while (newlineIndex !== -1) {
			processLine(buffer.slice(0, newlineIndex));
			buffer = buffer.slice(newlineIndex + 1);
			newlineIndex = buffer.indexOf('\n');
		}

		if (done) {
			if (buffer) {
				processLine(buffer);
			}
			dispatchEvent();
			return;
		}
	}
}

export default function PizzaChatWidget() {
	const { lang, t } = useLanguage();
	const reduceMotion = useReducedMotion();
	const [isOpen, setIsOpen] = useState(false);
	const [messages, setMessages] = useState([]);
	const [draft, setDraft] = useState('');
	const [isSending, setIsSending] = useState(false);
	const [isListening, setIsListening] = useState(false);
	const [voiceError, setVoiceError] = useState('');
	const [attachmentError, setAttachmentError] = useState('');
	const [selectedFile, setSelectedFile] = useState(null);
	const messagesEndRef = useRef(null);
	const fileInputRef = useRef(null);
	const recognitionRef = useRef(null);
	const voiceBaseDraftRef = useRef('');

	useEffect(() => {
		messagesEndRef.current?.scrollIntoView({
			behavior: reduceMotion ? 'auto' : 'smooth',
			block: 'end',
		});
	}, [messages, isSending, reduceMotion]);

	useEffect(
		() => () => {
			recognitionRef.current?.stop();
		},
		[],
	);

	function handleFileSelection(event) {
		const file = event.target.files?.[0];
		event.target.value = '';
		if (!file) {
			return;
		}

		const extension = file.name.split('.').pop()?.toLowerCase();
		if (!extension || !ALLOWED_FILE_EXTENSIONS.has(extension)) {
			setAttachmentError(t('chat.fileTypeError'));
			return;
		}
		if (file.size > MAX_FILE_SIZE_BYTES) {
			setAttachmentError(t('chat.fileSizeError'));
			return;
		}

		setAttachmentError('');
		setSelectedFile(file);
	}

	function clearSelectedFile() {
		setSelectedFile(null);
		setAttachmentError('');
		if (fileInputRef.current) {
			fileInputRef.current.value = '';
		}
	}

	function toggleVoiceInput() {
		if (isListening) {
			recognitionRef.current?.stop();
			return;
		}

		const SpeechRecognition =
			window.SpeechRecognition || window.webkitSpeechRecognition;
		if (!SpeechRecognition) {
			setVoiceError(t('chat.voiceUnsupported'));
			return;
		}

		const recognition = new SpeechRecognition();
		recognition.lang = SPEECH_LOCALES[lang] || 'it-IT';
		recognition.continuous = false;
		recognition.interimResults = true;
		voiceBaseDraftRef.current = draft.trim() ? `${draft.trim()} ` : '';
		recognition.onstart = () => {
			setVoiceError('');
			setIsListening(true);
		};
		recognition.onresult = (event) => {
			const transcript = Array.from(event.results)
				.map((result) => result[0].transcript)
				.join('');
			setDraft(`${voiceBaseDraftRef.current}${transcript}`.trimStart());
		};
		recognition.onerror = () => {
			setVoiceError(t('chat.voiceError'));
			setIsListening(false);
		};
		recognition.onend = () => {
			setIsListening(false);
			recognitionRef.current = null;
		};

		recognitionRef.current = recognition;
		try {
			recognition.start();
		} catch {
			recognitionRef.current = null;
			setIsListening(false);
			setVoiceError(t('chat.voiceError'));
		}
	}

	async function sendMessage(message, attachment = selectedFile) {
		const trimmedMessage = message.trim();
		if (!trimmedMessage || isSending) {
			return;
		}

		const assistantId = `${Date.now()}-${Math.random()}`;
		const displayedMessage = attachment
			? `${trimmedMessage}\n📎 ${attachment.name}`
			: trimmedMessage;
		setMessages((current) => [
			...current,
			{ id: `${assistantId}-user`, role: 'user', content: displayedMessage },
			{ id: assistantId, role: 'assistant', content: '' },
		]);
		setDraft('');
		setSelectedFile(null);
		setAttachmentError('');
		setVoiceError('');
		setIsSending(true);
		recognitionRef.current?.stop();
		let failureMessage = t('chat.error');

		try {
			const csrfToken = await getCsrfToken();
			if (attachment) {
				const formData = new FormData();
				formData.append('message', trimmedMessage);
				formData.append('file', attachment);

				const response = await fetch('/api/chat/with-file', {
					method: 'POST',
					credentials: 'include',
					headers: { 'X-XSRF-TOKEN': csrfToken },
					body: formData,
				});
				if (!response.ok) {
					if (response.status === 413) {
						failureMessage = t('chat.fileSizeError');
					} else if (response.status === 400) {
						failureMessage = t('chat.fileReadError');
					}
					throw new Error(`Document request failed with status ${response.status}.`);
				}

				const payload = await response.json();
				if (typeof payload.response !== 'string' || !payload.response.trim()) {
					throw new Error('Document response was empty.');
				}
				setMessages((current) =>
					current.map((entry) =>
						entry.id === assistantId
							? { ...entry, content: payload.response }
							: entry,
					),
				);
				return;
			}

			const response = await fetch('/api/chat/stream', {
				method: 'POST',
				credentials: 'include',
				headers: {
					'Content-Type': 'application/json',
					'X-XSRF-TOKEN': csrfToken,
					Accept: 'text/event-stream',
				},
				body: JSON.stringify({ message: trimmedMessage }),
			});

			if (!response.ok) {
				throw new Error(`Chat request failed with status ${response.status}.`);
			}

			await consumeSseStream(response, (content) => {
				setMessages((current) =>
					current.map((entry) =>
						entry.id === assistantId
							? { ...entry, content: entry.content + content }
							: entry,
					),
				);
			});
		} catch {
			setMessages((current) =>
				current.map((entry) =>
					entry.id === assistantId
						? { ...entry, content: entry.content || failureMessage }
						: entry,
				),
			);
		} finally {
			setIsSending(false);
		}
	}

	function handleSubmit(event) {
		event.preventDefault();
		void sendMessage(draft);
	}

	const suggestions = [
		t('chat.questionSpicy'),
		t('chat.questionVegetarian'),
		t('chat.questionBooking'),
	];

	return (
		<>
			<AnimatePresence>
				{isOpen && (
					<motion.section
						id="pizza-chat-panel"
						aria-label={t('chat.title')}
						aria-modal="false"
						className="pizza-chat-panel"
						initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={reduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
						transition={{ duration: reduceMotion ? 0 : 0.2 }}
						role="dialog"
					>
						<header className="pizza-chat-header">
							<div className="pizza-chat-brand">
								<span className="pizza-chat-brand-icon" aria-hidden="true">
									<Pizza size={20} />
								</span>
								<div>
									<h2>{t('chat.title')}</h2>
									<p>{t('chat.subtitle')}</p>
								</div>
							</div>
							<button
								aria-label={t('chat.close')}
								className="pizza-chat-close"
								onClick={() => setIsOpen(false)}
								type="button"
							>
								<X size={19} />
							</button>
						</header>

						<div
							aria-live="polite"
							aria-relevant="additions text"
							className="pizza-chat-messages"
							role="log"
						>
							<div className="pizza-chat-message pizza-chat-message-assistant">
								<p>{t('chat.welcome')}</p>
							</div>
							{messages.map((message) => (
								<div
									className={`pizza-chat-message pizza-chat-message-${message.role}`}
									key={message.id}
								>
									{message.content ? (
										message.role === 'assistant' ? (
											<ReactMarkdown>{message.content}</ReactMarkdown>
										) : (
											<p>{message.content}</p>
										)
									) : (
										<span className="pizza-chat-thinking">
											<LoaderCircle className="pizza-chat-spinner" size={16} />
											{t('chat.thinking')}
										</span>
									)}
								</div>
							))}
							{!messages.length && (
								<div className="pizza-chat-suggestions">
									<p>{t('chat.questionsTitle')}</p>
									{suggestions.map((suggestion) => (
										<button
											key={suggestion}
											onClick={() => void sendMessage(suggestion)}
											type="button"
										>
											{suggestion}
										</button>
									))}
								</div>
							)}
							<div ref={messagesEndRef} />
						</div>

						<form className="pizza-chat-form" onSubmit={handleSubmit}>
							{selectedFile && (
								<div className="pizza-chat-file-badge">
									<Paperclip size={15} aria-hidden="true" />
									<span title={selectedFile.name}>
										{t('chat.fileAttached', { name: selectedFile.name })}
									</span>
									<button
										aria-label={t('chat.removeAttachment')}
										className="pizza-chat-remove-file"
										onClick={clearSelectedFile}
										type="button"
									>
										<X size={15} />
									</button>
								</div>
							)}
							<div className="pizza-chat-input-row">
								<button
									aria-label={t('chat.attach')}
									className="pizza-chat-tool-button"
									disabled={isSending}
									onClick={() => fileInputRef.current?.click()}
									title={t('chat.attach')}
									type="button"
								>
									<Paperclip size={18} />
								</button>
								<input
									accept=".pdf,.docx,.txt,application/pdf,text/plain"
									className="pizza-chat-file-input"
									onChange={handleFileSelection}
									ref={fileInputRef}
									type="file"
								/>
								<label className="sr-only" htmlFor="pizza-chat-input">
									{t('chat.placeholder')}
								</label>
								<input
									autoComplete="off"
									disabled={isSending}
									id="pizza-chat-input"
									onChange={(event) => setDraft(event.target.value)}
									placeholder={t('chat.placeholder')}
									value={draft}
								/>
								<button
									aria-label={t(isListening ? 'chat.voiceStop' : 'chat.voiceStart')}
									aria-pressed={isListening}
									className={`pizza-chat-tool-button pizza-chat-mic-button${isListening ? ' is-listening' : ''}`}
									disabled={isSending}
									onClick={toggleVoiceInput}
									title={t(isListening ? 'chat.voiceStop' : 'chat.voiceStart')}
									type="button"
								>
									{isListening ? <MicOff size={18} /> : <Mic size={18} />}
								</button>
								<button
									aria-label={t('chat.send')}
									disabled={!draft.trim() || isSending}
									type="submit"
								>
									<Send size={17} />
								</button>
							</div>
							{isListening && (
								<p aria-live="polite" className="pizza-chat-listening">
									<span aria-hidden="true" />
									{t('chat.listening')}
								</p>
							)}
							{(voiceError || attachmentError) && (
								<p className="pizza-chat-input-error" role="alert">
									{voiceError || attachmentError}
								</p>
							)}
						</form>
					</motion.section>
				)}
			</AnimatePresence>

			<motion.button
				aria-controls="pizza-chat-panel"
				aria-expanded={isOpen}
				aria-label={t(isOpen ? 'chat.close' : 'chat.open')}
				className="pizza-chat-launcher fixed bottom-6 right-6 z-50"
				onClick={() => setIsOpen((open) => !open)}
				type="button"
				whileHover={reduceMotion ? undefined : { scale: 1.05 }}
				whileTap={reduceMotion ? undefined : { scale: 0.96 }}
			>
				{isOpen ? <X size={21} /> : <MessageCircle size={23} />}
				<span className="pizza-chat-launcher-sparkle" aria-hidden="true">
					<Sparkles size={14} />
				</span>
			</motion.button>
		</>
	);
}
