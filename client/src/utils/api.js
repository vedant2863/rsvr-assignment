/**
 * Safely parses a fetch Response as JSON, surfacing a clear error if the
 * backend is unreachable or returned a non-JSON error page.
 */
export async function parseJsonResponse(res) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(
      `Backend returned non-JSON response (HTTP ${res.status}). Ensure the backend server is running on port 5000.`
    );
  }
}
