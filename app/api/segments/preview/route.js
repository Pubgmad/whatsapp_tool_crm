import { previewAudienceSegment } from '@/lib/segments';
import { withWorkspaceFeature } from '@/lib/feature-controls';

export const runtime = 'nodejs';

export async function POST(request) {
  return withWorkspaceFeature('segments', previewAudienceSegment)(request);
}
