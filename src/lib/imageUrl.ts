const DRIVE_FILE_PATH_RE = /\/file\/d\/([a-zA-Z0-9_-]{10,})/i;
const DRIVE_HOST_RE = /^(?:drive\.google\.com|docs\.google\.com|drive\.usercontent\.google\.com|lh3\.googleusercontent\.com)$/i;
const DRIVE_FOLDER_RE = /drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?folders|folderview)/i;

export function isGoogleDriveFolderUrl(rawUrl: string): boolean {
  return DRIVE_FOLDER_RE.test(rawUrl.trim());
}

export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || isGoogleDriveFolderUrl(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    if (!DRIVE_HOST_RE.test(parsed.hostname)) return null;

    if (parsed.hostname.toLowerCase() === 'lh3.googleusercontent.com') {
      const lhMatch = parsed.pathname.match(/^\/d\/([a-zA-Z0-9_-]{10,})/);
      if (lhMatch?.[1]) return lhMatch[1];
    }

    const pathMatch = parsed.pathname.match(DRIVE_FILE_PATH_RE);
    if (pathMatch?.[1]) return pathMatch[1];

    const idParam = parsed.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]{10,}$/.test(idParam)) {
      return idParam;
    }
  } catch {
    const fallbackPath = trimmed.match(DRIVE_FILE_PATH_RE);
    if (fallbackPath?.[1]) return fallbackPath[1];
  }

  return null;
}

export function isGoogleDriveImageUrl(rawUrl: string): boolean {
  return extractGoogleDriveFileId(rawUrl) !== null;
}

export function normalizeProductImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/thumbnail?id=${driveId}&sz=w1600`;
  }
  return trimmed;
}

export function getImageCandidateUrls(rawUrl: string): string[] {
  const trimmed = rawUrl.trim();
  if (!trimmed) return [];

  const driveId = extractGoogleDriveFileId(trimmed);
  if (!driveId) {
    return [trimmed];
  }

  return [
    `https://drive.google.com/thumbnail?id=${driveId}&sz=w1600`,
    `https://lh3.googleusercontent.com/d/${driveId}=w1600`,
    `https://drive.google.com/uc?export=view&id=${driveId}`,
  ];
}
