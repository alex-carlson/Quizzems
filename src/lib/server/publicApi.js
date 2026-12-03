export async function fetchPublicApi(fetcher, endpoint, options = {}) {
	const baseUrl = import.meta.env.VITE_API_URL;
	if (!baseUrl) {
		throw new Error('VITE_API_URL is not configured');
	}

	const response = await fetcher(`${baseUrl.replace(/\/$/, '')}${endpoint}`, options);
	if (!response.ok) {
		const requestError = Object.assign(
			new Error(
				`Public API request failed: ${options.method || 'GET'} ${endpoint} (HTTP ${response.status})`
			),
			{ status: response.status }
		);
		throw requestError;
	}

	return response.json();
}

/** @param {unknown} cause */
export function getPublicApiStatus(cause) {
	if (typeof cause !== 'object' || cause === null || !('status' in cause)) return undefined;
	return Number.isInteger(cause.status) ? cause.status : undefined;
}
