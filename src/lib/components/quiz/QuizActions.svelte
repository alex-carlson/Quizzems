<script>
	import Fa from 'svelte-fa';
	import {
		faFlag,
		faArrowUp,
		faMicrophone,
		faMicrophoneSlash
	} from '@fortawesome/free-solid-svg-icons';
	import { createEventDispatcher, onMount, onDestroy } from 'svelte';

	export let currentMode;
	export let isComplete;
	export let onCompleteQuiz;
	export let isPartyMode = false;

	const dispatch = createEventDispatcher();

	let voiceSupported = false;
	let listening = false;
	let voiceError = '';
	let recognition = null;

	onMount(() => {
		const SpeechRecognition =
			/** @type {any} */ (window).SpeechRecognition ||
			/** @type {any} */ (window).webkitSpeechRecognition;
		if (!SpeechRecognition) return;

		voiceSupported = true;
		recognition = new SpeechRecognition();
		recognition.lang = navigator.language || 'en-US';
		recognition.continuous = true;
		recognition.interimResults = false;

		recognition.onresult = (event) => {
			for (let i = event.resultIndex; i < event.results.length; i++) {
				if (!event.results[i].isFinal) continue;
				const text = event.results[i][0].transcript.trim();
				if (text) dispatch('voiceanswer', text);
			}
		};

		recognition.onerror = (event) => {
			if (event.error === 'no-speech' || event.error === 'aborted') return;
			listening = false;
			voiceError =
				event.error === 'not-allowed' || event.error === 'service-not-allowed'
					? 'Microphone access was denied.'
					: 'Voice recognition failed.';
		};

		// Browsers end sessions after silence; restart while the mode is on
		recognition.onend = () => {
			if (!listening) return;
			try {
				recognition.start();
			} catch {
				listening = false;
			}
		};
	});

	onDestroy(() => {
		listening = false;
		recognition?.abort();
	});

	function toggleListening() {
		if (!recognition) return;
		voiceError = '';
		if (listening) {
			listening = false;
			recognition.stop();
			return;
		}
		try {
			recognition.start();
			listening = true;
		} catch {
			voiceError = 'Voice recognition could not start.';
		}
	}
</script>

{#if !isPartyMode && !isComplete}
	<div class="py-3" style="display: flex; gap: 4px; flex-direction: column;">
		<div style="display: flex; gap: 4px;">
			<button
				class="give-up"
				style="flex: 1 1 auto;"
				on:click={() => {
					recognition?.abort();
					listening = false;
					dispatch('giveup');
					onCompleteQuiz();
				}}
			>
				<span>Give Up <Fa icon={faFlag} style="margin-left: 0.5rem" /></span>
			</button>
			{#if voiceSupported}
				<button
					class="voice-mode"
					class:listening
					style="flex: 1 1 auto;"
					aria-pressed={listening}
					on:click={toggleListening}
				>
					<span>
						{listening ? 'Listening…' : 'Voice Answers'}
						<Fa icon={listening ? faMicrophoneSlash : faMicrophone} style="margin-left: 0.5rem" />
					</span>
				</button>
			{/if}
		</div>
		{#if voiceError}
			<small class="text-danger" role="alert">{voiceError}</small>
		{/if}
		<button class="scroll-to-top" on:click={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
			<span>Scroll to Top <Fa icon={faArrowUp} style="margin-left: 0.5rem" /></span>
		</button>
	</div>
{/if}

<style>
	.voice-mode.listening {
		background: #198754;
		color: #fff;
	}
</style>
