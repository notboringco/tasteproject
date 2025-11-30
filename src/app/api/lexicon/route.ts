import { NextRequest, NextResponse } from 'next/server';
import {
  createTasteTerm,
  getAllTasteTerms,
  updateTasteTerm,
  deleteTasteTerm,
  getAllEntries,
} from '@/lib/db';
import { extractVocabulary } from '@/lib/claude';

export async function GET() {
  try {
    const terms = getAllTasteTerms();
    return NextResponse.json(terms);
  } catch (error) {
    console.error('Error fetching lexicon:', error);
    return NextResponse.json({ error: 'Failed to fetch lexicon' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // If action is 'extract', use Claude to extract vocabulary from entries
    if (body.action === 'extract') {
      const entries = getAllEntries({ limit: 100 });
      const extracted = await extractVocabulary(entries);

      // Create or update terms
      const existingTerms = getAllTasteTerms();
      const existingTermNames = new Set(existingTerms.map(t => t.term.toLowerCase()));

      const newTerms = [];
      for (const item of extracted) {
        if (!existingTermNames.has(item.term.toLowerCase())) {
          const term = createTasteTerm({
            term: item.term,
            definition: item.definition,
            example_entry_ids: [],
          });
          newTerms.push(term);
        }
      }

      return NextResponse.json({
        extracted: extracted.length,
        added: newTerms.length,
        terms: getAllTasteTerms(),
      });
    }

    // Regular term creation
    if (!body.term) {
      return NextResponse.json({ error: 'Term is required' }, { status: 400 });
    }

    const term = createTasteTerm({
      term: body.term,
      definition: body.definition || null,
      example_entry_ids: body.example_entry_ids || [],
    });

    return NextResponse.json(term, { status: 201 });
  } catch (error) {
    console.error('Error creating term:', error);
    return NextResponse.json({ error: 'Failed to create term' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.id) {
      return NextResponse.json({ error: 'Term ID is required' }, { status: 400 });
    }

    const term = updateTasteTerm(body.id, {
      term: body.term,
      definition: body.definition,
      example_entry_ids: body.example_entry_ids,
    });

    if (!term) {
      return NextResponse.json({ error: 'Term not found' }, { status: 404 });
    }

    return NextResponse.json(term);
  } catch (error) {
    console.error('Error updating term:', error);
    return NextResponse.json({ error: 'Failed to update term' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.id) {
      return NextResponse.json({ error: 'Term ID is required' }, { status: 400 });
    }

    const deleted = deleteTasteTerm(body.id);

    if (!deleted) {
      return NextResponse.json({ error: 'Term not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting term:', error);
    return NextResponse.json({ error: 'Failed to delete term' }, { status: 500 });
  }
}
