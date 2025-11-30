import { NextRequest, NextResponse } from 'next/server';
import { analyzeCollection, analyzeEntry, findConnections } from '@/lib/claude';
import { createAnalysis, getEntry, getAllEntries } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, prompt, entryId, domain } = body;

    if (!type || !prompt) {
      return NextResponse.json(
        { error: 'Type and prompt are required' },
        { status: 400 }
      );
    }

    let response: string;
    let entryIds: string[] = [];

    switch (type) {
      case 'collection':
        const entries = getAllEntries({ domain, limit: 50 });
        entryIds = entries.map(e => e.id);
        response = await analyzeCollection(prompt, { domain });
        break;

      case 'entry':
        if (!entryId) {
          return NextResponse.json(
            { error: 'Entry ID is required for entry analysis' },
            { status: 400 }
          );
        }
        const entry = getEntry(entryId);
        if (!entry) {
          return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
        }
        entryIds = [entryId];
        response = await analyzeEntry(entry, prompt !== 'default' ? prompt : undefined);
        break;

      case 'connections':
        if (!entryId) {
          return NextResponse.json(
            { error: 'Entry ID is required for finding connections' },
            { status: 400 }
          );
        }
        const targetEntry = getEntry(entryId);
        if (!targetEntry) {
          return NextResponse.json({ error: 'Entry not found' }, { status: 404 });
        }
        const otherEntries = getAllEntries({ limit: 30 })
          .filter(e => e.id !== entryId);
        entryIds = [entryId, ...otherEntries.map(e => e.id)];
        response = await findConnections(targetEntry, otherEntries);
        break;

      default:
        return NextResponse.json({ error: 'Invalid analysis type' }, { status: 400 });
    }

    // Save the analysis
    const analysis = createAnalysis({
      type: type === 'collection' ? 'pattern_analysis' : 'entry_analysis',
      prompt,
      response,
      entry_ids: entryIds,
    });

    return NextResponse.json({
      analysis,
      response,
    });
  } catch (error) {
    console.error('Error performing analysis:', error);
    return NextResponse.json(
      { error: 'Failed to perform analysis' },
      { status: 500 }
    );
  }
}
