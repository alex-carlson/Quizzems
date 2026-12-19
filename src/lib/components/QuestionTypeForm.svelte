<script>
	import FileUpload from '../Upload/FileUpload.svelte';
	import AudioUploader from '../Upload/AudioUploader.svelte';
	import ImageSuggestions from '../Upload/ImageSuggestions.svelte';
	import AnswerInput from './AnswerInput.svelte';
	import { addToast } from '../../store/toast';
	// Use quiz store for all uploads
	import { quiz } from '$store/quiz';
	import { QuestionType, AnswerType } from '$lib/types/enums';
	import { Fa } from 'svelte-fa';
	import { faUpload, faSearch } from '@fortawesome/free-solid-svg-icons';
	import { user } from '$store/user';
	import { uploadBatch } from '$lib/Upload/uploader';
	import { onDestroy } from 'svelte';
	import { faTrashCan } from '@fortawesome/free-solid-svg-icons';

	// collection is passed for reference only, component doesn't mutate it directly
	export const collection = {};
	export let item;
	export let questionType = 'Image';
	let imageSubTab = 'search'; // 'upload' or 'search'

	let imageSuggestions = [];
	let searchTerm = '';
	let fileUploadComponent;

	// Items queued here are sent together with "Submit all"
	let batch = [];
	let batchErrors = {};
	let batchNotice = '';
	let isSubmittingBatch = false;
	let batchCollectionId = null;

	// A queue belongs to one collection, so drop it when the user switches quizzes
	$: if ($quiz.collection?.id !== batchCollectionId) {
		batchCollectionId = $quiz.collection?.id ?? null;
		if (!isSubmittingBatch) clearBatch();
	}

	onDestroy(() => batch.forEach(revokePreview));

	// Check if Add Image button should be enabled
	$: isImageUploadDisabled = (() => {
		// Check if answer is provided
		const hasAnswer =
			(item.answer ?? '').trim() !== '' ||
			(Array.isArray(item.answers) ? item.answers.join('').trim() : (item.answers ?? '').trim()) !==
				'';

		// Check if image is provided
		const hasImage = !!(item.file || item.src);

		return !hasAnswer || !hasImage;
	})();

	// Reactive statement to update searchTerm when answer input changes
	$: {
		if (questionType === 'Image') {
			const currentAnswer = Array.isArray(item.answers)
				? item.answers.join(' ').trim()
				: (item.answer || '').trim();
			if (currentAnswer !== searchTerm) {
				searchTerm = currentAnswer;
			}
		}
	}

	// Focus function for question input
	function focusQuestionInput(elementName) {
		const questionInput = document.getElementById(elementName);
		if (questionInput) {
			questionInput.focus();
			questionInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
		}
	}

	// Helper function to check if answer already exists in collection
	function checkDuplicateAnswer(newAnswer, cards = $quiz.cards) {
		if (!newAnswer || !cards || cards.length === 0) {
			return false;
		}

		// Normalize the new answer for comparison
		const normalizeAnswer = (answer) => {
			if (Array.isArray(answer)) {
				return answer.map((a) => (a || '').trim().toLowerCase()).join(' ');
			}
			// Ensure non-string inputs (e.g. numbers or objects) are safely coerced to string
			return String(answer ?? '').trim().toLowerCase();
		};

		const normalizedNew = normalizeAnswer(newAnswer);
		if (normalizedNew === '') {
			return false;
		}

		// Check against existing cards
		return cards.some((card) => {
			const cardAnswer = card.answer || card.answers;
			const normalizedCard = normalizeAnswer(cardAnswer);
			return normalizedCard === normalizedNew && normalizedCard !== '';
		});
	}

	// Upload handlers
	async function handleImageUpload() {
		if (
			(item.answer ?? '').trim() === '' &&
			(Array.isArray(item.answers) ? item.answers.join('').trim() : (item.answers ?? '').trim()) ===
				''
		) {
			addToast({
				type: 'error',
				message: 'Please enter an answer.'
			});
			return;
		}

		if (!item.src && !item.file) {
			console.log('No image found - src:', item.src, 'file:', item.file);
			addToast({
				type: 'error',
				message: 'Please add an image.'
			});
			return;
		}

		// Prepare item for upload
		const uploadItem = {
			...item,
			questionType: QuestionType.IMAGE,
			answerType: item.answerType || AnswerType.SINGLE,
			category: $quiz.collection?.category || '',
			author: $user?.username,
			author_id: $user?.public_id
		};

		// If we only have a URL source, convert it to a file object
		if (item.src && !item.file) {
			try {
				const response = await fetch(item.src);
				const blob = await response.blob();
				const filename = item.src.split('/').pop()?.split('?')[0] || 'image';
				const file = new File([blob], filename, { type: blob.type });
				uploadItem.file = file;
				uploadItem.src = '';
			} catch {
				addToast({ type: 'error', message: 'Failed to load image from URL. Please try again.' });
				return;
			}
		}

		const newItems = await quiz.uploadData(uploadItem, undefined, false);
		
		if (!newItems) {
			addToast({ type: 'error', message: 'Image upload failed. Please try again.' });
			return;
		}
		
		if (newItems && Array.isArray(newItems) && newItems.length > 0 && newItems[0]?.items) {
			const existingCards = $quiz.cards;
			quiz.setCards(newItems[0].items);
			addToast({ type: 'success', message: 'Image added successfully!' });
			
			// Check for duplicate answer before the newly added card is included
			const answerToCheck = Array.isArray(item.answers)
				? item.answers.filter((a) => a).join(' ')
				: item.answer;
			if (checkDuplicateAnswer(answerToCheck, existingCards)) {
				addToast({
					type: 'warning',
					message: 'Warning: This answer already exists in this collection.'
				});
			}
			
			item.question = '';
			item.answer = '';
			item.answers = '';
			item.src = '';
			item.file = null;
			item.supplemental_text = '';
			imageSuggestions = [];
			searchTerm = '';
			if (fileUploadComponent) fileUploadComponent.clearImage();
			if ($quiz.collection?.id) {
				await quiz.loadCards($quiz.collection.id);
			}
			setTimeout(() => focusQuestionInput('image-answer-input'), 100);
		} else {
			addToast({ type: 'error', message: 'Failed to add image. Please try again.' });
		}
	}

	async function handleAudioUpload() {
		// Add type properties for audio uploads
		const audioItem = {
			...item,
			questionType: QuestionType.AUDIO,
			answerType: item.answerType || AnswerType.SINGLE,
			category: item.category || $quiz.collection?.category || '',
			author: item.author || $user?.username,
			author_id: item.author_id || $user?.public_id
		};
		const newItems = await quiz.uploadAudio(audioItem);
		
		if (!newItems) {
			addToast({ type: 'error', message: 'Audio upload failed. Please try again.' });
			return;
		}
		
		if (newItems && Array.isArray(newItems) && newItems.length > 0 && newItems[0]?.items) {
			const existingCards = $quiz.cards;
			quiz.setCards(newItems[0].items);
			addToast({ type: 'success', message: 'Audio added successfully!' });
			
			// Check for duplicate answer (audio title)
			if (checkDuplicateAnswer(item.title, existingCards)) {
				addToast({
					type: 'warning',
					message: 'Warning: This answer already exists in this collection.'
				});
			}
			
			item.question = '';
			item.answer = '';
			item.answers = '';
			item.src = '';
			item.supplemental_text = '';
			if ($quiz.collection?.id) {
				await quiz.loadCards($quiz.collection.id);
			}
			setTimeout(() => focusQuestionInput('youtube-search-input'), 100);
		} else {
			addToast({ type: 'error', message: 'Failed to add audio. Please try again.' });
		}
	}

	async function handleQuestionUpload() {
		if ((item.question ?? '').trim() === '') {
			addToast({
				type: 'error',
				message: 'Please enter a question.'
			});
			return;
		}
		const newItems = await quiz.uploadQuestion({
			...item,
			questionType: QuestionType.TEXT,
			answerType: item.answerType || AnswerType.SINGLE,
			category: item.category || $quiz.collection?.category || '',

		});

		if (!newItems) {
			addToast({ type: 'error', message: 'Question upload failed. Please try again.' });
			return;
		}

		if (newItems && Array.isArray(newItems) && newItems.length > 0 && newItems[0]?.items) {
			const existingCards = $quiz.cards;
			quiz.setCards(newItems[0].items);
			addToast({ type: 'success', message: 'Question added successfully!' });

			// Check for duplicate answer
			const answerToCheck = Array.isArray(item.answers)
				? item.answers.filter((a) => a).join(' ')
				: item.answer;
			if (checkDuplicateAnswer(answerToCheck, existingCards)) {
				addToast({
					type: 'warning',
					message: 'Warning: This answer already exists in this collection.'
				});
			}

			item = {
				...item,
				question: '',
				answer: '',
				answers: '',
				src: '',
				supplemental_text: ''
			};

			if ($quiz.collection?.id) {
				await quiz.loadCards($quiz.collection.id);
			}
			setTimeout(() => focusQuestionInput('question-input-question'), 100);
		} else {
			addToast({ type: 'error', message: 'Failed to add question. Please try again.' });
		}
	}

	function hasAnswer(i) {
		return [i.answer, i.answers].flat().some((v) => String(v ?? '').trim() !== '');
	}

	function cloneAnswer(value) {
		return Array.isArray(value) ? [...value] : value;
	}

	function previewFor(entryItem) {
		if (entryItem.file instanceof Blob) return URL.createObjectURL(entryItem.file);
		return typeof entryItem.file === 'string' ? entryItem.file : entryItem.src || '';
	}

	function revokePreview(entry) {
		if (entry.preview?.startsWith('blob:')) URL.revokeObjectURL(entry.preview);
	}

	function answerSummary(entryItem) {
		const answer = entryItem.answer;
		return Array.isArray(answer) ? answer.filter(Boolean).join(', ') : answer;
	}

	// Keep the chosen answer mode so consecutive multiple-choice questions need no re-setup
	function resetItemAfterQueue() {
		const mode = item.answer_type ?? 'single';
		item = {
			answer_type: mode,
			answerType: item.answerType,
			answer: mode === 'single' ? '' : ['', ''],
			...(mode === 'multi-answer' && { numRequired: item.numRequired ?? 1 }),
			...(mode === 'multiple-choice' && { numRequired: 1, correctAnswerIndex: 0 })
		};
	}

	function addToBatch(kind) {
		if (kind === 'question' && (item.question ?? '').trim() === '') {
			addToast({ type: 'error', message: 'Please enter a question.' });
			return;
		}
		if (!hasAnswer(item)) {
			addToast({ type: 'error', message: 'Please enter an answer.' });
			return;
		}
		if (kind === 'image' && !item.src && !item.file) {
			addToast({ type: 'error', message: 'Please add an image.' });
			return;
		}

		const entryItem = {
			...item,
			answer: cloneAnswer(item.answer),
			answers: cloneAnswer(item.answers),
			category: $quiz.collection?.category || '',
			answerType: item.answerType || AnswerType.SINGLE,
			questionType: kind === 'image' ? QuestionType.IMAGE : QuestionType.TEXT
		};
		if (kind === 'question') {
			delete entryItem.file;
			delete entryItem.src;
		}

		batch = [
			...batch,
			{
				id: crypto.randomUUID(),
				kind,
				item: entryItem,
				preview: kind === 'image' ? previewFor(entryItem) : ''
			}
		];

		resetItemAfterQueue();
		if (kind === 'image') {
			imageSuggestions = [];
			searchTerm = '';
			fileUploadComponent?.clearImage();
		}
		setTimeout(
			() => focusQuestionInput(kind === 'image' ? 'image-answer-input' : 'question-input-question'),
			100
		);
	}

	function removeFromBatch(id) {
		const entry = batch.find((e) => e.id === id);
		if (entry) revokePreview(entry);
		batch = batch.filter((e) => e.id !== id);
		const { [id]: _removed, ...rest } = batchErrors;
		batchErrors = rest;
	}

	function clearBatch() {
		batch.forEach(revokePreview);
		batch = [];
		batchErrors = {};
		batchNotice = '';
	}

	async function submitBatch() {
		if (!batch.length || isSubmittingBatch) return;
		const collectionId = $quiz.collection?.id;
		isSubmittingBatch = true;
		batchErrors = {};
		batchNotice = '';

		const results = await uploadBatch(batch, (result, status) => {
			if (status) {
				batchNotice = status;
				return;
			}
			batchNotice = '';
			if (!result.ok) batchErrors = { ...batchErrors, [result.id]: result.error };
		});

		const succeeded = new Set(results.filter((r) => r.ok).map((r) => r.id));
		batch.filter((e) => succeeded.has(e.id)).forEach(revokePreview);
		batch = batch.filter((e) => !succeeded.has(e.id));
		isSubmittingBatch = false;

		const failed = results.length - succeeded.size;
		addToast({
			type: failed ? 'warning' : 'success',
			message: failed
				? `Added ${succeeded.size} of ${results.length}. ${failed} failed and stayed in the batch.`
				: `Added ${succeeded.size} item${succeeded.size === 1 ? '' : 's'}!`
		});

		if (collectionId) await quiz.loadCards(collectionId);
	}
</script>

<div class="question-type-form w-100 px-2">
	<!-- Navigation Tabs -->
	<nav class="nav nav-tabs">
		<button
			class="nav-link {questionType === 'Image' ? 'active' : ''}"
			on:click={() => (questionType = 'Image')}
		>
			Image
		</button>
		<button
			class="nav-link {questionType === 'Audio' ? 'active' : ''}"
			on:click={() => (questionType = 'Audio')}
		>
			Audio
		</button>
		<button
			class="nav-link {questionType === 'Question' ? 'active' : ''}"
			on:click={() => (questionType = 'Question')}
		>
			Question
		</button>
	</nav>

	<!-- Tab Content -->
	<div class="tab-content">
		{#if questionType === 'Image'}
			<!-- Image Sub-tabs -->
			<div class="sub-tabs">
				<button
					class="sub-tab-btn {imageSubTab === 'upload' ? 'active' : ''}"
					on:click={() => (imageSubTab = 'upload')}
				>
					<Fa icon={faUpload} class="me-2" />Upload
				</button>
				<button
					class="sub-tab-btn {imageSubTab === 'search' ? 'active' : ''}"
					on:click={() => (imageSubTab = 'search')}
				>
					<Fa icon={faSearch} class="me-2" />Search
				</button>
			</div>

			<AnswerInput bind:item idPrefix="answer-image" />

			<form on:submit|preventDefault={handleImageUpload}>
				<div class="row">
					{#if imageSubTab === 'upload'}
						<div class="mt-3">
							<FileUpload
								bind:this={fileUploadComponent}
								on:uploadImage={(event) => {
									// Handle both file uploads and URL uploads
									if (typeof event.detail === 'string') {
										// URL upload
										console.log('Setting URL:', event.detail);
										item.src = event.detail;
										item.file = null;
									} else {
										// File upload
										console.log('Setting file:', event.detail);
										item.file = event.detail;
										item.src = '';
									}
								}}
							/>
						</div>
					{:else if imageSubTab === 'search'}
						<div class="mt-3">
							<ImageSuggestions
								bind:searchTerm
								bind:suggestions={imageSuggestions}
								on:addImage={(e) => {
									item.file = e.detail.file;
									if (e.detail.src) item.src = e.detail.src;
									item = { ...item };
								}}
							/>
						</div>
					{/if}
				</div>
				<button
					type="submit"
					class="btn mt-2 {isImageUploadDisabled ? 'btn-secondary' : 'btn-success'}"
					disabled={isImageUploadDisabled}
				>
					Add Image
				</button>
				<button
					type="button"
					class="btn btn-outline-primary mt-2 ms-2"
					disabled={isImageUploadDisabled}
					on:click={() => addToBatch('image')}
				>
					Add to batch
				</button>
			</form>
		{:else if questionType === 'Audio'}
			<form on:submit|preventDefault={handleAudioUpload}>
				<div class="row">
					<div class="mt-3">
						<AudioUploader
							on:addSong={(e) => {
								item.videoId = e.detail.videoId;
								item.title = e.detail.title;
								item.thumbnail = e.detail.thumbnail;
								handleAudioUpload();
							}}
						/>
					</div>
				</div>
				<button type="submit" class="btn btn-success mt-2">Add Audio</button>
			</form>
		{:else if questionType === 'Question'}
			<form on:submit|preventDefault={handleQuestionUpload}>
				<div class="form-group">
					<label for="question-input-question">Question:</label>
					<textarea
						id="question-input-question"
						class="form-control"
						bind:value={item.question}
						placeholder="Enter the question"
					></textarea>
				</div>
				<AnswerInput bind:item idPrefix="answer-question" />
				<button type="submit" class="btn btn-success mt-2">Add Question</button>
				<button
					type="button"
					class="btn btn-outline-primary mt-2 ms-2"
					on:click={() => addToBatch('question')}
				>
					Add to batch
				</button>
			</form>
		{/if}
	</div>

	{#if batch.length}
		<div class="batch-panel mt-3 p-3">
			<div class="d-flex justify-content-between align-items-center mb-2">
				<strong>Batch ({batch.length})</strong>
				<div class="d-flex gap-2">
					<button
						type="button"
						class="btn btn-sm btn-outline-secondary"
						disabled={isSubmittingBatch}
						on:click={clearBatch}
					>
						Clear
					</button>
					<button
						type="button"
						class="btn btn-sm btn-success"
						disabled={isSubmittingBatch}
						on:click={submitBatch}
					>
						{isSubmittingBatch ? 'Submitting…' : `Submit all (${batch.length})`}
					</button>
				</div>
			</div>
			{#if batchNotice}
				<div class="text-muted small mb-2">{batchNotice}</div>
			{/if}
			<ul class="list-unstyled mb-0">
				{#each batch as entry (entry.id)}
					<li class="batch-entry d-flex align-items-center gap-2 py-2">
						{#if entry.preview}
							<img class="batch-preview" src={entry.preview} alt="" />
						{/if}
						<div class="flex-grow-1">
							{#if entry.item.question}
								<div class="fw-semibold">{entry.item.question}</div>
							{/if}
							<div class="text-muted small">{answerSummary(entry.item)}</div>
							{#if batchErrors[entry.id]}
								<div class="text-danger small">Failed: {batchErrors[entry.id]}</div>
							{/if}
						</div>
						<button
							type="button"
							class="btn btn-sm btn-outline-danger"
							title="Remove from batch"
							disabled={isSubmittingBatch}
							on:click={() => removeFromBatch(entry.id)}
						>
							<Fa icon={faTrashCan} />
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>

<style>
	.nav-tabs {
		border-bottom: 1px solid #e9ecef;
		margin-bottom: 4px;
		background: #f8f9fa;
		border-radius: 8px 8px 0 0;
		padding: 4px;
	}

	.nav-tabs .nav-link {
		background: none;
		border: none;
		padding: 12px 24px;
		color: #6c757d;
		cursor: pointer;
		border-radius: 6px;
		transition: all 0.2s ease;
		font-weight: 500;
		position: relative;
		margin: 0 2px;
	}

	.nav-link:hover {
		color: #495057;
		background: rgba(13, 110, 253, 0.05);
	}

	.nav-tabs .nav-link.active {
		color: #ffffff;
		background: linear-gradient(135deg, #0d6efd, #0b5ed7);
		font-weight: 600;
		box-shadow: 0 2px 8px rgba(13, 110, 253, 0.3);
		transform: translateY(-1px);
	}

	.nav-tabs .nav-link.active:hover {
		background: linear-gradient(135deg, #0b5ed7, #0a58ca);
	}

	.tab-content {
		background: #ffffff;
		border: 1px solid #e9ecef;
		border-top: none;
		border-radius: 0 0 8px 8px;
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
	}

	.question-type-form {
		border-radius: 8px;
		overflow: hidden;
	}

	.sub-tabs {
		display: flex;
		gap: 8px;
		padding: 12px;
		background: #f8f9fa;
		border-radius: 6px;
		border: 1px solid #e9ecef;
	}

	.sub-tab-btn {
		background: #ffffff;
		border: 1px solid #e9ecef;
		padding: 8px 16px;
		border-radius: 4px;
		color: #6c757d;
		cursor: pointer;
		transition: all 0.2s ease;
		font-size: 0.875rem;
		font-weight: 500;
		display: flex;
		align-items: center;
	}

	.sub-tab-btn:hover {
		color: #495057;
		background: #e9ecef;
		border-color: #adb5bd;
	}

	.sub-tab-btn.active {
		background: linear-gradient(135deg, #0d6efd, #0b5ed7);
		color: #ffffff;
		border-color: #0d6efd;
		box-shadow: 0 2px 4px rgba(13, 110, 253, 0.25);
	}

	.sub-tab-btn.active:hover {
		background: linear-gradient(135deg, #0b5ed7, #0a58ca);
		border-color: #0b5ed7;
	}

	.form-group {
		margin-bottom: 20px;
	}

	.form-group label {
		font-weight: 600;
		margin-bottom: 8px;
		display: block;
		color: #495057;
	}

	.batch-panel {
		background: #f8f9fa;
		border: 1px solid #e9ecef;
		border-radius: 8px;
	}

	.batch-entry + .batch-entry {
		border-top: 1px solid #e9ecef;
	}

	.batch-preview {
		width: 48px;
		height: 48px;
		object-fit: cover;
		border-radius: 4px;
	}
</style>
