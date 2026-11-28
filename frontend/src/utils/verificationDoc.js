import API from '../services/api';

/**
 * Opens an authenticated backend verification PDF or external document URL in a new tab.
 */
export async function openVerificationDocument(documentUrl) {
  if (!documentUrl) return;

  if (documentUrl.startsWith('/api/verification/file/')) {
    const apiPath = documentUrl.replace(/^\/api/, '');
    const res = await API.get(apiPath, { responseType: 'blob' });
    const blob = new Blob([res.data], { type: 'application/pdf' });
    const objectUrl = URL.createObjectURL(blob);
    window.open(objectUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    return;
  }

  window.open(documentUrl, '_blank', 'noopener,noreferrer');
}
