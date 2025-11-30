import { NextRequest, NextResponse } from 'next/server';
import { createEntry, getAllEntries, getAllDomains, getAllTags } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const domain = searchParams.get('domain') || undefined;
    const search = searchParams.get('search') || undefined;
    const tags = searchParams.get('tags')?.split(',').filter(Boolean) || undefined;
    const sortBy = (searchParams.get('sortBy') as 'created_at' | 'updated_at') || 'created_at';
    const sortOrder = (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc';
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : undefined;
    const offset = searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : undefined;

    const entries = getAllEntries({ domain, search, tags, sortBy, sortOrder, limit, offset });
    const domains = getAllDomains();
    const allTags = getAllTags();

    return NextResponse.json({
      entries,
      meta: {
        domains,
        tags: allTags,
        total: entries.length
      }
    });
  } catch (error) {
    console.error('Error fetching entries:', error);
    return NextResponse.json({ error: 'Failed to fetch entries' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.notes || body.notes.trim() === '') {
      return NextResponse.json({ error: 'Notes are required' }, { status: 400 });
    }

    const entry = createEntry({
      title: body.title || null,
      notes: body.notes.trim(),
      image_url: body.image_url || null,
      link_url: body.link_url || null,
      link_title: body.link_title || null,
      link_thumbnail: body.link_thumbnail || null,
      domain: body.domain || null,
      tags: Array.isArray(body.tags) ? body.tags : [],
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    console.error('Error creating entry:', error);
    return NextResponse.json({ error: 'Failed to create entry' }, { status: 500 });
  }
}
