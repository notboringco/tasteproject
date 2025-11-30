import { NextRequest, NextResponse } from 'next/server';
import { getRecommendations } from '@/lib/claude';
import { createAnalysis, getAllEntries } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, domain } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    const entries = getAllEntries({ domain, limit: 30 });
    const entryIds = entries.map(e => e.id);

    const response = await getRecommendations(prompt, { domain });

    // Save the recommendation as an analysis
    const analysis = createAnalysis({
      type: 'recommendation',
      prompt,
      response,
      entry_ids: entryIds,
    });

    return NextResponse.json({
      analysis,
      response,
    });
  } catch (error) {
    console.error('Error getting recommendations:', error);
    return NextResponse.json(
      { error: 'Failed to get recommendations' },
      { status: 500 }
    );
  }
}
