import { v4 as uuidv4 } from 'uuid';
import { apiFetch } from '$lib/api/fetchdata';
import { get } from 'svelte/store';
import { user } from '$store/user';
import { addToast } from '$store/toast';

// Helper function to safely get current user
function getCurrentUser() {
    const usr = get(user);
    if (!usr?.public_id) {
        throw new Error('User not authenticated');
    }
    return usr;
}

function addUserAuthToFormData(formData, usr, category) {
    formData.append('author', usr.username);
    formData.append('author_uuid', usr.id);
    formData.append('author_id', usr.public_id);
    if (category) {
        formData.append('folder', `${usr.username}/${category}`);
        formData.append('category', category);
    }
}

function addUserAuthToData(data, usr, category) {
    data.author = usr.username;
    data.author_uuid = usr.id;
    data.author_id = usr.public_id;
    if (category) {
        data.folder = `${usr.username}/${category}`;
    }
    return data;
}

// Common error handling wrapper
async function handleUpload(uploadFn, errorMessage, successMessage) {
    try {
        const result = await uploadFn();
        if (successMessage) {
            addToast({
                message: successMessage,
                type: 'success',
                duration: 3000
            });
        }
        return result;
    } catch (error) {
        console.error(errorMessage, error);
        addToast({
            message: errorMessage,
            type: 'error',
            duration: 3000
        });
        return error;
    }
}

// Create new collection
export async function createCollection(category) {
    const usr = getCurrentUser();
    try {
        const data = addUserAuthToData({
            category,
        }, usr, undefined);
        const created = await apiFetch('/collections/createCollection', 'POST', data);
        return created;
    } catch (error) {
        console.error('Error creating collection:', error);
        throw new Error('Create failed. Please try again.');
    }
}

// Remove item
export async function removeItem(itemId, category) {
    try {
        const usr = getCurrentUser();
        console.log("Removing item with ID:", itemId, "from category:", category, "for user:", usr.public_id);
        const result = await apiFetch('/items/delete', 'DELETE', {
            category,
            itemId,
            author_id: usr.public_id
        });
        return result;
    } catch (error) {
        console.error('Error removing item:', error);
        throw new Error('Remove failed. Please try again.');
    }
}

export async function saveEdit(data) {
    try {
        const result = await apiFetch('/items/edit', 'POST', data);
        addToast({
            message: 'Item edited successfully!',
            type: 'success',
            duration: 3000
        });
        return result;
    } catch (error) {
        console.error('Error editing item:', error);
        addToast({
            message: 'Failed to save item changes. Please try again.',
            type: 'error',
            duration: 3000
        });
        throw error; // Re-throw the error so the caller knows it failed
    }
}

// Reorder items
export async function reorderItems(prevIndex, newIndex, data) {
    try {
        const currentUser = getCurrentUser();
        const items = [...data.items];
        const [moved] = items.splice(prevIndex, 1);
        items.splice(newIndex, 0, moved);

        const payload = {
            category: data.category,
            items,
            author_id: currentUser.public_id,
        };

        const result = await apiFetch('/items/reorder', 'POST', payload);
        return result;
    } catch (error) {
        console.error('Error reordering items:', error);
        return null;
    }
}

// Delete collection
export async function deleteCollection(collectionId, onSuccess = () => { }) {
    try {
        const currentUser = getCurrentUser();
        const uid = currentUser.public_id;
        const collection = collectionId;
        const result = await apiFetch(`/collections/${uid}/${collection}`, 'DELETE');
        onSuccess(result);
    } catch (error) {
        console.error('Error deleting collection:', error);
        throw new Error('Delete failed. Please try again.');
    }
}

// show confirm delete popup
export function confirmDelete(id, onSuccess = () => { }) {
    if (confirm('Are you sure you want to delete this collection?')) {
        deleteCollection(id, onSuccess);
    }
}

// Upload data
export async function uploadData(item, uuid = uuidv4(), forceJpg = false) {
    const usr = getCurrentUser();

    // If file is a URL (string), call /upload-url
    if (typeof item.file === 'string') {
        return handleUpload(async () => {
            const data = addUserAuthToData({
                id: item.id || uuid,
                uuid,
                url: item.file,
                forceJpeg: forceJpg,
                question: item.question,
                answer: item.answer ?? item.answers,
                answers: item.answers,
                src: item.src,
                supplemental: item.supplemental_text || item.supplemental,
                extra: item.extra || null,
                type: item.type,
                questionType: item.questionType,
                answerType: item.answerType,
                category: item.category,
                existingItemId: item.existingItemId,
                isUpdate: item.isUpdate,
            }, usr, item.category);
            return await apiFetch('/items/upload-url', 'POST', data, false, true);
            }, 'Error uploading URL data', undefined);
    }

    // Validate that file is actually a File or Blob object
    if (!item.file || (typeof item.file !== 'object') || !(item.file instanceof File || item.file instanceof Blob)) {
        console.error('Invalid file object:', item.file, 'Type:', typeof item.file);
        throw new Error('Invalid file object provided for upload');
    }

    return handleUpload(async () => {
        const formData = new FormData();
        formData.append('id', item.id || uuid);
        formData.append('uuid', uuid);
        formData.append('file', item.file);
        formData.append('forceJpeg', forceJpg.toString());
        formData.append('answer', Array.isArray(item.answer) ? JSON.stringify(item.answer) : item.answer || '');
        addUserAuthToFormData(formData, usr, item.category);

        if (item.question) {
            formData.append('question', item.question);
        }
        if (item.answers) {
            if (Array.isArray(item.answers)) {
                formData.append('answers', JSON.stringify(item.answers));
            } else {
                formData.append('answers', item.answers);
            }
        }
        if (item.src) {
            formData.append('src', item.src);
        }
        if (item.supplemental_text || item.supplemental) {
            formData.append('supplemental', item.supplemental_text || item.supplemental);
        }
        if (item.extra) {
            formData.append('extra', item.extra);
        }
        if (item.type) {
            formData.append('type', item.type);
        }
        if (item.questionType) {
            formData.append('questionType', item.questionType);
        }
        if (item.answerType) {
            formData.append('answerType', item.answerType);
        }
        // Add existing item ID for server validation during updates
        if (item.existingItemId) {
            formData.append('existingItemId', item.existingItemId);
        }
        // Add update flag to indicate this is an update operation
        if (item.isUpdate) {
            formData.append('isUpdate', item.isUpdate.toString());
        }

        return await apiFetch('/items/upload', 'POST', formData as never, true);
    }, 'Error uploading file', undefined);
}

export async function uploadAudio(item) {
    const usr = getCurrentUser();
    const uuid = item.uuid || uuidv4();

    return handleUpload(async () => {
        const formData = new FormData();
        addUserAuthToFormData(formData, usr, item.category);
        formData.append('type', 'audio');
        formData.append('questionType', item.questionType || 'audio');
        formData.append('answerType', item.answerType || 'single');
        formData.append('id', uuid);
        formData.append('audio', item.videoId);
        formData.append('title', item.title);
        formData.append('answer', item.title);
        formData.append('thumbnail', item.thumbnail);
        formData.append('url', item.videoId);

        return await apiFetch('/items/add-audio', 'POST', formData as never, true);
    }, 'Error uploading audio data', undefined);
}

export async function uploadQuestion(data) {
    const usr = getCurrentUser();

    return handleUpload(async () => {
        const questionData = addUserAuthToData({
            uuid: uuidv4(),
            question: data.question,
            answer:
                Array.isArray(data.answers)
                    ? data.answers
                    : data.answer,
            category: data.category,
            type: data.type,
            questionType: data.questionType || 'text',
            answerType: data.answerType ?? data.answer_type ?? 'single',
        }, usr, data.category);

        if (data.numRequired != null) {
            questionData.numRequired = data.numRequired;
        }

        return await apiFetch('/items/add-question', 'POST', questionData);
    }, 'Error uploading question data', undefined);
}

export type BatchEntry = {
    id: string;
    kind: 'image' | 'question';
    item: Record<string, any>;
};

export type BatchResult = { id: string; ok: boolean; error?: string };

// Mirrors the backend limits for POST /items/batch
const MAX_BATCH_ITEMS = 50;
const MAX_BATCH_BYTES = 90 * 1024 * 1024; // server cap is 100MB total
const RATE_LIMIT_FALLBACK_SECONDS = 15;
const MAX_RATE_LIMIT_RETRIES = 3;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function entryBytes(entry: BatchEntry) {
    return entry.item.file instanceof Blob ? entry.item.file.size : 0;
}

function chunkEntries(entries: BatchEntry[]) {
    const chunks: BatchEntry[][] = [];
    let current: BatchEntry[] = [];
    let bytes = 0;

    for (const entry of entries) {
        const size = entryBytes(entry);
        if (current.length && (current.length >= MAX_BATCH_ITEMS || bytes + size > MAX_BATCH_BYTES)) {
            chunks.push(current);
            current = [];
            bytes = 0;
        }
        current.push(entry);
        bytes += size;
    }
    if (current.length) chunks.push(current);
    return chunks;
}

function buildBatchRequest(chunk: BatchEntry[]) {
    const formData = new FormData();
    const category = chunk[0].item.category;

    const items = chunk.map((entry, index) => {
        const { item } = entry;
        const payloadItem: Record<string, any> = {
            id: entry.id,
            questionType: item.questionType,
            answerType: item.answerType || 'single',
            // Always an array so the server never JSON-parses a plain-text answer
            answer: Array.isArray(item.answer) ? item.answer : [item.answer ?? '']
        };
        if (item.question) payloadItem.question = item.question;
        const supplemental = item.supplemental_text || item.supplemental;
        if (supplemental) payloadItem.supplemental = supplemental;
        if (item.extra) payloadItem.extra = item.extra;
        if (item.numRequired != null) payloadItem.numRequired = item.numRequired;
        if (item.correctAnswerIndex != null) payloadItem.correctAnswerIndex = item.correctAnswerIndex;
        if (item.type) payloadItem.type = item.type;

        if (item.file instanceof Blob) {
            const field = `file-${index}`;
            formData.append(field, item.file, (item.file as File).name || field);
            payloadItem.imageField = field;
        } else if (typeof item.file === 'string' || item.src) {
            // The server downloads remote images itself
            payloadItem.url = typeof item.file === 'string' ? item.file : item.src;
        }
        return payloadItem;
    });

    formData.append('payload', JSON.stringify({ category, items }));
    return formData;
}

function describeFailure(error: any) {
    return error?.message || 'Upload failed';
}

async function submitChunk(chunk: BatchEntry[], onStatus: (status: string) => void) {
    for (let attempt = 0; ; attempt++) {
        try {
            return await apiFetch('/items/batch', 'POST', buildBatchRequest(chunk) as never, true);
        } catch (error: any) {
            if (error?.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
                const seconds = error.retryAfter ?? RATE_LIMIT_FALLBACK_SECONDS;
                onStatus(`Rate limited, retrying in ${seconds}s…`);
                await sleep(seconds * 1000);
                continue;
            }
            throw error;
        }
    }
}

// Maps a batch response (a 201, or the body of a 400/500 error) onto one result per entry.
function resultsFromBody(chunk: BatchEntry[], body: any, fallbackError: string): BatchResult[] {
    const added = new Set<string>(body?.added ?? []);
    const failedById = new Map<string, string>();
    const failedByIndex = new Map<number, string>();
    for (const f of body?.failed ?? []) {
        if (f.id != null) failedById.set(String(f.id), f.error);
        if (typeof f.index === 'number') failedByIndex.set(f.index, f.error);
    }

    return chunk.map((entry, index) => {
        if (added.has(entry.id)) return { id: entry.id, ok: true };
        return {
            id: entry.id,
            ok: false,
            error: failedById.get(entry.id) ?? failedByIndex.get(index) ?? fallbackError
        };
    });
}

// Sends entries to POST /items/batch in chunks. Chunks go one after another because the
// server appends to the collection's item list, so concurrent batches would overwrite
// each other. Entries are returned with a per-item outcome; nothing here throws.
export async function uploadBatch(
    entries: BatchEntry[],
    onProgress: (result: BatchResult, status?: string) => void = () => { }
): Promise<BatchResult[]> {
    const results: BatchResult[] = [];

    for (const chunk of chunkEntries(entries)) {
        let chunkResults: BatchResult[];

        try {
            const body = await submitChunk(chunk, (status) =>
                onProgress({ id: chunk[0].id, ok: false }, status)
            );
            chunkResults = resultsFromBody(chunk, body, 'No result returned for this item');
        } catch (error: any) {
            // Error bodies still carry per-item results when some items were rejected or saved
            chunkResults = resultsFromBody(chunk, error?.body, describeFailure(error));
        }

        for (const result of chunkResults) {
            results.push(result);
            onProgress(result);
        }
    }

    return results;
}

export async function uploadThumbnail(data, category) {
    const usr = getCurrentUser();

    return handleUpload(async () => {
        const formData = new FormData();
        addUserAuthToFormData(formData, usr, undefined);

        const safeCategory = category.replace(/[^a-zA-Z0-9-_]/g, '');
        formData.append('uuid', 'thumbnails/' + safeCategory + '/thumbnail');
        formData.append('file', data);
        formData.append('forceJpeg', 'true');
        formData.append('category', category);
        formData.append('folder', `/thumbnails/${category}`);

        return await apiFetch('/items/add-thumbnail', 'POST', formData as never, true);
    }, 'Error uploading thumbnail', 'Thumbnail uploaded successfully!');
}