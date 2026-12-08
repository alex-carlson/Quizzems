<script>
	import { createEventDispatcher, onMount } from 'svelte';
	import { quiz } from '$store/quiz';
	import { AnswerType, toAnswerType } from '$lib/types/enums';
	import { areStringsClose } from '$lib/api/utils';
	import Fa from 'svelte-fa';
	import { faFlag, faLightbulb } from '@fortawesome/free-solid-svg-icons';
	import { swipeDirection } from './swipeNavigation.js';

	const dispatch = createEventDispatcher();

	export let card;
	export let showTextInput = false;
	export let voiceAnswer = null;
	let lastVoiceSeq = 0;
	let selectedChoice = null;
	let isCorrectChoice = null;
	let lastId = null;
	let draftAnswer = '';
	let draftAnswers = [];
	let lockedAnswers = [];
	let usedCorrect = new Set();
	let optionsCacheMap = new Map();
	let answerDrafts = new Map();
	let viewportBottom = null;

	onMount(() => {
		const visualViewport = window.visualViewport;
		if (!visualViewport) return;

		const updateViewportBottom = () => {
			viewportBottom = visualViewport.offsetTop + visualViewport.height;
		};

		updateViewportBottom();
		visualViewport.addEventListener('resize', updateViewportBottom);
		visualViewport.addEventListener('scroll', updateViewportBottom);
		window.addEventListener('resize', updateViewportBottom);
		window.addEventListener('scroll', updateViewportBottom);

		return () => {
			visualViewport.removeEventListener('resize', updateViewportBottom);
			visualViewport.removeEventListener('scroll', updateViewportBottom);
			window.removeEventListener('resize', updateViewportBottom);
			window.removeEventListener('scroll', updateViewportBottom);
		};
	});

	$: item = card;
	$: currentMode = $quiz.currentMode;
	$: isMultipleChoiceQuestion =
		toAnswerType(item?.answerType ?? item?.answer_type) === AnswerType.MULTIPLE_CHOICE;

	$: if (item?.id && item.id !== lastId) {
		if (lastId !== null) {
			answerDrafts.set(lastId, { draftAnswer, draftAnswers, lockedAnswers, usedCorrect });
		}
		lastId = item.id;
		isLockedIn = false;
		selectedChoice = null;
		isCorrectChoice = null;
		const saved = answerDrafts.get(item.id);
		draftAnswer = saved?.draftAnswer ?? '';
		draftAnswers =
			saved?.draftAnswers ?? (item.num_required ? Array(item.num_required).fill('') : []);
		lockedAnswers = saved?.lockedAnswers ?? [];
		usedCorrect = saved?.usedCorrect ?? new Set();
		optionsCacheMap.delete(item.id);
	}

	let isLockedIn = false;

	function updateCard(patch) {
		dispatch('answer', { cardId: item.id, patch });
	}

	function normalize(v) {
		return String(v ?? '')
			.trim()
			.toLowerCase();
	}

	function checkFillAnswer(values) {
		if (isLockedIn) return;
		if (item.num_required == null) item.num_required = 1;

		const inputValues = Array.isArray(values) ? values : [values];
		const correctArr = getCorrectAnswer()
			.filter(Boolean)
			.map((v) => v.toString().trim().toLowerCase());
		let matchedInputs = new Set();
		let matchedCorrect = new Set(usedCorrect);

		correctArr.forEach((correct, ci) => {
			if (matchedCorrect.has(ci)) return;
			let found = false;
			inputValues.forEach((val, i) => {
				if (lockedAnswers[i] || matchedInputs.has(i)) return;
				const normalized = (val ?? '').toString().trim().toLowerCase();
				if (normalized === correct) {
					lockedAnswers[i] = true;
					matchedInputs.add(i);
					matchedCorrect.add(ci);
					usedCorrect.add(ci);
					found = true;
					return;
				}
			});
			if (!found) {
				inputValues.forEach((val, i) => {
					if (lockedAnswers[i] || matchedInputs.has(i)) return;
					const normalized = (val ?? '').toString().trim().toLowerCase();
					if (areStringsClose(normalized, correct, 0.85)) {
						lockedAnswers[i] = true;
						matchedInputs.add(i);
						matchedCorrect.add(ci);
						usedCorrect.add(ci);
						found = true;
						return;
					}
				});
			}
		});

		if (usedCorrect.size >= item.num_required) {
			isLockedIn = true;
			updateCard({ revealed: true, userAnswer: inputValues, isCorrect: true });
		}
	}

	function getCorrectAnswer() {
		return normalizeAnswer(item.answer);
	}

	function parseChoices(value) {
		const list = Array.isArray(value) ? value : String(value ?? '').split(',');
		return list.map((v) => String(v).trim()).filter(Boolean);
	}

	function getSavedChoices() {
		const fromAnswers = parseChoices(item.answers);
		return fromAnswers.length ? fromAnswers : parseChoices(item.answer);
	}

	function activeCorrectAnswers() {
		if (!isMultipleChoiceQuestion) return getCorrectAnswer();
		const choices = getSavedChoices();
		const index = item.correctAnswerIndex;
		if (Number.isInteger(index) && choices[index] !== undefined) return [choices[index]];
		const stored = parseChoices(item.answer);
		return stored.length === 1 ? stored : [];
	}

	function getMultipleChoiceOptions(count = 2) {
		if (!item) return [];
		if (optionsCacheMap.has(item.id)) return optionsCacheMap.get(item.id);

		const correct = getCorrectAnswer();
		const wrongPool = $quiz.cards
			.filter((c) => c.id !== item.id)
			.map((c) => (Array.isArray(c.answer) ? c.answer[0] : c.answer))
			.filter(Boolean)
			.filter((a) => normalize(a) !== normalize(correct));

		const shuffledWrong = wrongPool.sort(() => Math.random() - 0.5);
		const selectedWrong = shuffledWrong.slice(0, count - 1);
		const options = [correct, ...selectedWrong].filter(Boolean).sort(() => Math.random() - 0.5);
		optionsCacheMap.set(item.id, options);
		return options;
	}

	function handleMultipleChoiceClick(choice) {
		if (isLockedIn) return;
		const isCorrect = activeCorrectAnswers().some((c) => normalize(choice) === normalize(c));
		isLockedIn = true;
		selectedChoice = choice;
		isCorrectChoice = isCorrect;
		updateCard({ revealed: true, userAnswer: choice, isCorrect });
		dispatch('choiceAnswered');
	}

	function handleVoiceAnswer(answer) {
		if (!answer || answer.seq === lastVoiceSeq) return;
		lastVoiceSeq = answer.seq;
		if (!item || item.revealed || isLockedIn) return;

		const spoken = String(answer.text)
			.trim()
			.replace(/[.!?,]+$/, '');
		if (!spoken) return;

		const choices = isMultipleChoiceQuestion
			? getSavedChoices()
			: currentMode === 'MULTIPLE_CHOICE'
				? getMultipleChoiceOptions(4)
				: currentMode === 'TRUE_FALSE'
					? getMultipleChoiceOptions(2)
					: null;

		if (choices) {
			const target = normalize(spoken);
			const match =
				choices.find((c) => normalize(c) === target) ??
				choices.find((c) => areStringsClose(target, normalize(c), 0.85));
			if (match !== undefined) handleMultipleChoiceClick(match);
			return;
		}

		if (item.num_required && draftAnswers.length > 1) {
			const slot = draftAnswers.findIndex((_, i) => !lockedAnswers[i]);
			if (slot === -1) return;
			draftAnswers[slot] = spoken;
			checkFillAnswer(draftAnswers);
		} else {
			draftAnswer = spoken;
			checkFillAnswer([draftAnswer]);
		}
	}

	$: if (voiceAnswer) handleVoiceAnswer(voiceAnswer);

	function handleHint() {
		const correctArr = getCorrectAnswer();
		if (!correctArr || correctArr.length === 0) return;
		const correct = String(correctArr[0]);
		let current = draftAnswer || '';
		let nextCharIndex = correct.length - 1;

		for (let i = 0; i < correct.length; i++) {
			if (current[i] !== correct[i]) {
				nextCharIndex = i;
				break;
			}
		}

		draftAnswer = correct.slice(0, nextCharIndex + 1);
	}

	function getChoiceClass(choice) {
		if (!isLockedIn && selectedChoice === null) return 'choice-option';
		const correct = activeCorrectAnswers();
		const isCorrect = correct.some((c) => normalize(choice) === normalize(c));
		if (isLockedIn && isCorrect) return 'choice-option correct';
		if (choice === selectedChoice && !isCorrectChoice) return 'choice-option incorrect';
		return 'choice-option';
	}

	function normalizeAnswer(answer) {
		if (!answer) return [];
		return Array.isArray(answer) ? answer : [answer];
	}

	function handleKeydown(event) {
		if (event.key !== 'Tab' || event.shiftKey) return;

		event.preventDefault();
		dispatch('tabToNextCard');
	}

	function swipeInput(node) {
		let start = null;

		function touchStart(event) {
			if (event.touches.length !== 1) {
				start = null;
				return;
			}
			const touch = event.touches[0];
			start = { id: touch.identifier, x: touch.clientX, y: touch.clientY };
		}

		function touchMove(event) {
			if (event.touches.length !== 1) start = null;
		}

		function touchEnd(event) {
			if (!start || event.touches.length) {
				start = null;
				return;
			}
			const touch = Array.from(event.changedTouches).find((t) => t.identifier === start.id);
			if (touch) {
				const direction = swipeDirection(start, { x: touch.clientX, y: touch.clientY });
				if (direction) dispatch('swipeCard', direction);
			}
			start = null;
		}

		function touchCancel() {
			start = null;
		}

		node.addEventListener('touchstart', touchStart, { passive: true });
		node.addEventListener('touchmove', touchMove, { passive: true });
		node.addEventListener('touchend', touchEnd, { passive: true });
		node.addEventListener('touchcancel', touchCancel, { passive: true });
		return {
			destroy() {
				node.removeEventListener('touchstart', touchStart);
				node.removeEventListener('touchmove', touchMove);
				node.removeEventListener('touchend', touchEnd);
				node.removeEventListener('touchcancel', touchCancel);
			}
		};
	}
</script>

<div class="answerbox mt-2" role="group" on:keydown={handleKeydown}>
	{#if isMultipleChoiceQuestion}
		<div
			class="choice-grid"
			class:viewport-anchored={viewportBottom !== null}
			style:top={viewportBottom === null ? undefined : `${viewportBottom}px`}
		>
			{#each getSavedChoices() as choice}
				<button
					type="button"
					class={getChoiceClass(choice)}
					on:click={() => handleMultipleChoiceClick(choice)}
					disabled={isLockedIn}
				>
					{choice}
				</button>
			{/each}
		</div>
	{:else if currentMode === 'MULTIPLE_CHOICE'}
		<div
			class="choice-grid"
			class:viewport-anchored={viewportBottom !== null}
			style:top={viewportBottom === null ? undefined : `${viewportBottom}px`}
		>
			{#each getMultipleChoiceOptions(4) as choice}
				<button
					type="button"
					class={getChoiceClass(choice)}
					on:click={() => handleMultipleChoiceClick(choice)}
					disabled={isLockedIn}
				>
					{choice}
				</button>
			{/each}
		</div>
	{:else if currentMode === 'TRUE_FALSE'}
		<div
			class="choice-grid"
			class:viewport-anchored={viewportBottom !== null}
			style:top={viewportBottom === null ? undefined : `${viewportBottom}px`}
		>
			{#each getMultipleChoiceOptions(2) as choice}
				<button
					type="button"
					class={getChoiceClass(choice)}
					on:click={() => handleMultipleChoiceClick(choice)}
					disabled={isLockedIn}
				>
					{choice}
				</button>
			{/each}
		</div>
	{:else if !item.revealed && showTextInput}
		<div
			class="input-row"
			class:viewport-anchored={viewportBottom !== null}
			style:top={viewportBottom === null ? undefined : `${viewportBottom}px`}
		>
			<button class="flag-btn" on:click={() => updateCard({ revealed: true, isCorrect: false })}>
				<Fa icon={faFlag} />
			</button>
			<div class="w-100">
				{#if item.num_required && draftAnswers.length > 1}
					{#each Array(item.num_required) as _, index}
						<input
							type="text"
							class="form-control answer-box"
							use:swipeInput
							bind:value={draftAnswers[index]}
							disabled={lockedAnswers[index]}
							on:input={(e) => {
								if (isLockedIn || lockedAnswers[index]) return;
								draftAnswers[index] = e.target.value;
								checkFillAnswer(draftAnswers);
							}}
						/>
					{/each}
				{:else}
					<input
						type="text"
						class="form-control answer-box"
						use:swipeInput
						bind:value={draftAnswer}
						on:input={(e) => {
							if (isLockedIn) return;
							draftAnswer = e.target.value;
							checkFillAnswer([draftAnswer]);
						}}
						on:keydown={(e) => {
							if (e.key === 'Enter') e.target.blur();
						}}
					/>
				{/if}
			</div>
			{#if $quiz.isPractice}
				<button class="hint-btn" on:click={handleHint}>
					<Fa icon={faLightbulb} />
				</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.choice-option.correct {
		background: #d4edda;
		border: 1px solid #28a745;
		color: #155724;
	}

	.choice-option.incorrect {
		background: #f8d7da;
		border: 1px solid #dc3545;
		color: #721c24;
	}

	.choice-grid {
		position: fixed;
		left: 0;
		bottom: 0;
		width: 100%;
		z-index: 50;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom, 0px));
		background: rgba(255, 255, 255, 0.96);
		backdrop-filter: blur(6px);
		border-top: 1px solid #e5e7eb;
		box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.08);
	}

	.choice-grid button {
		white-space: normal;
		word-break: break-word;
		padding: 0.5rem;
		font-size: 1rem;
		align-items: stretch;
		justify-content: center;
		display: flex;
	}

	.choice-option {
		border: 1px solid #ddd;
		border-radius: 0.5rem;
		cursor: pointer;
		width: 100%;
		text-align: center;
		transition: all 0.15s ease;
	}

	.input-row {
		position: fixed;
		left: 0;
		bottom: 0;
		width: 100%;
		z-index: 50;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom, 0px));
		background: rgba(255, 255, 255, 0.96);
		backdrop-filter: blur(6px);
		border-top: 1px solid #e5e7eb;
		box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.08);
	}

	.flag-btn,
	.hint-btn {
		width: 45px;
		min-width: 45px;
		max-width: 45px;
		height: 45px;
		display: flex;
		align-items: center;
		justify-content: center;
		border: none;
		background: transparent;
		cursor: pointer;
		padding: 0;
	}

	.flag-btn {
		background: #da0000;
	}

	.hint-btn {
		background: #1f1f1f;
	}

	.input-row .form-control.answer-box {
		flex: 1 1 auto;
		touch-action: pan-y;
	}

	.viewport-anchored {
		bottom: auto;
		transform: translateY(-100%);
	}

	@media (min-width: 768px) {
		.choice-grid {
			left: 50%;
			transform: translateX(-50%);
			width: min(760px, calc(100% - 2rem));
			border-radius: 0.75rem 0.75rem 0 0;
			border: 1px solid #e5e7eb;
			border-bottom: none;
		}

		.input-row {
			left: 50%;
			transform: translateX(-50%);
			width: min(760px, calc(100% - 2rem));
			border-radius: 0.75rem 0.75rem 0 0;
			border: 1px solid #e5e7eb;
			border-bottom: none;
		}

		.viewport-anchored {
			transform: translate(-50%, -100%);
		}
	}
</style>
