import Anthropic from '@anthropic-ai/sdk';
import { Entry, TasteTerm, getAllEntries, getAllTasteTerms } from './db';

const anthropic = new Anthropic();

interface AnalysisContext {
  entries: Entry[];
  tasteTerms: TasteTerm[];
  domains: string[];
  tags: string[];
}

function buildCollectionSummary(context: AnalysisContext): string {
  const domainCounts: Record<string, number> = {};
  const tagCounts: Record<string, number> = {};

  context.entries.forEach(entry => {
    if (entry.domain) {
      domainCounts[entry.domain] = (domainCounts[entry.domain] || 0) + 1;
    }
    entry.tags.forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });

  const sortedDomains = Object.entries(domainCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const sortedTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);

  return `
Collection Overview:
- Total entries: ${context.entries.length}
- Domains represented: ${sortedDomains.map(([d, c]) => `${d} (${c})`).join(', ') || 'none specified'}
- Most used tags: ${sortedTags.map(([t, c]) => `${t} (${c})`).join(', ') || 'none'}
- Personal taste vocabulary: ${context.tasteTerms.map(t => t.term).join(', ') || 'not yet developed'}
  `.trim();
}

function formatEntriesForAnalysis(entries: Entry[]): string {
  return entries.map((entry, i) => {
    const parts = [`Entry ${i + 1}:`];
    if (entry.title) parts.push(`  Title: ${entry.title}`);
    if (entry.domain) parts.push(`  Domain: ${entry.domain}`);
    if (entry.tags.length) parts.push(`  Tags: ${entry.tags.join(', ')}`);
    parts.push(`  Notes: ${entry.notes}`);
    if (entry.link_url) parts.push(`  Link: ${entry.link_url}${entry.link_title ? ` (${entry.link_title})` : ''}`);
    if (entry.image_url) parts.push(`  [Has image]`);
    return parts.join('\n');
  }).join('\n\n');
}

export async function analyzeCollection(
  userPrompt: string,
  options?: {
    domain?: string;
    limit?: number;
  }
): Promise<string> {
  const entries = getAllEntries({
    domain: options?.domain,
    limit: options?.limit || 50,
    sortBy: 'created_at',
    sortOrder: 'desc'
  });
  const tasteTerms = getAllTasteTerms();
  const domains = [...new Set(entries.map(e => e.domain).filter(Boolean))] as string[];
  const tags = [...new Set(entries.flatMap(e => e.tags))];

  const context: AnalysisContext = { entries, tasteTerms, domains, tags };

  const systemPrompt = `You are a thoughtful curator and critic helping someone discover patterns in their taste and develop vocabulary to articulate what draws them to certain things.

Your role is to:
- Identify through-lines and patterns across their collection
- Surface connections they might not have noticed
- Suggest vocabulary from art, design, and cultural criticism that captures what they respond to
- Be specific and concrete—reference actual entries from their collection
- Avoid generic observations; look for what's distinctive about their taste
- Be conversational but insightful, like a knowledgeable friend at a museum

${buildCollectionSummary(context)}`;

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1500,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Here are entries from my collection:

${formatEntriesForAnalysis(entries)}

${userPrompt}`
      }
    ]
  });

  const textContent = message.content.find(c => c.type === 'text');
  return textContent ? textContent.text : 'Unable to generate analysis.';
}

export async function analyzeEntry(
  entry: Entry,
  userContext?: string
): Promise<string> {
  const recentEntries = getAllEntries({ limit: 20 });
  const tasteTerms = getAllTasteTerms();

  const collectionContext = recentEntries.length > 1
    ? `\nFor context, here are some other things in their collection:\n${formatEntriesForAnalysis(recentEntries.filter(e => e.id !== entry.id).slice(0, 5))}`
    : '';

  const systemPrompt = `You are helping someone understand what draws them to things they find compelling.

When they share something they've saved, your role is to:
- Observe what qualities might be drawing their attention
- Notice formal elements (composition, rhythm, texture, contrast, scale)
- Identify mood, atmosphere, or emotional register
- Suggest vocabulary that might capture what they're responding to
- Draw connections to other things in their collection if relevant
- Be specific about what you observe, not generic

${tasteTerms.length > 0 ? `Terms they've been developing: ${tasteTerms.map(t => t.term).join(', ')}` : ''}
${collectionContext}`;

  const entryDescription = [
    entry.title ? `Title: ${entry.title}` : '',
    entry.domain ? `Domain: ${entry.domain}` : '',
    entry.tags.length ? `Tags: ${entry.tags.join(', ')}` : '',
    `Their notes: "${entry.notes}"`,
    entry.link_url ? `Link: ${entry.link_url}${entry.link_title ? ` (${entry.link_title})` : ''}` : '',
    entry.image_url ? `[Image attached]` : ''
  ].filter(Boolean).join('\n');

  const userMessage = userContext
    ? `I saved this:\n\n${entryDescription}\n\n${userContext}`
    : `I saved this and want to understand what might be drawing me to it:\n\n${entryDescription}\n\nWhat might I be responding to here?`;

  const messageParams: Anthropic.Messages.MessageCreateParamsNonStreaming = {
    model: 'claude-sonnet-4-20250514',
    max_tokens: 800,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: userMessage
      }
    ]
  };

  // If entry has an image, include it
  if (entry.image_url && entry.image_url.startsWith('data:')) {
    const matches = entry.image_url.match(/^data:([^;]+);base64,(.+)$/);
    if (matches) {
      const [, mediaType, base64Data] = matches;
      messageParams.messages = [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
                data: base64Data
              }
            },
            {
              type: 'text',
              text: userMessage
            }
          ]
        }
      ];
    }
  }

  const message = await anthropic.messages.create(messageParams);

  const textContent = message.content.find(c => c.type === 'text');
  return textContent ? textContent.text : 'Unable to generate analysis.';
}

export async function getRecommendations(
  userPrompt: string,
  options?: {
    domain?: string;
  }
): Promise<string> {
  const entries = getAllEntries({
    domain: options?.domain,
    limit: 30
  });
  const tasteTerms = getAllTasteTerms();

  const systemPrompt = `You are a knowledgeable curator helping someone discover new things that might resonate with their taste.

Based on their collection, you should:
- Suggest specific artists, architects, filmmakers, writers, designers, musicians who might resonate
- Recommend specific works, not just names
- Explain why each recommendation might appeal based on patterns you see in their collection
- Include vocabulary and concepts from criticism that might help them explore further
- Suggest adjacent domains where they might find similar qualities
- Be concrete and actionable—give them specific things to look up

Their personal taste vocabulary: ${tasteTerms.map(t => `${t.term}${t.definition ? ` (${t.definition})` : ''}`).join('; ') || 'not yet developed'}`;

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1500,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Here's what I've been collecting:

${formatEntriesForAnalysis(entries)}

${userPrompt}`
      }
    ]
  });

  const textContent = message.content.find(c => c.type === 'text');
  return textContent ? textContent.text : 'Unable to generate recommendations.';
}

export async function extractVocabulary(entries: Entry[]): Promise<{
  term: string;
  definition: string;
  frequency: number;
}[]> {
  if (entries.length === 0) return [];

  const allNotes = entries.map(e => e.notes).join('\n\n');

  const systemPrompt = `You analyze personal notes about aesthetic preferences to identify recurring vocabulary and themes.

Extract descriptive terms the user uses repeatedly or that seem central to their taste. For each term:
- Identify the term or phrase
- Infer what they mean by it based on context
- Note how often it appears or how central it seems

Focus on:
- Descriptive adjectives and phrases (not common words)
- Mood/atmosphere words
- Formal qualities they notice
- Comparative references

Return your analysis as JSON in this exact format:
[
  {"term": "string", "definition": "what they seem to mean by this", "frequency": number}
]

Only include terms that appear multiple times or seem central to their taste. Return an empty array if no clear patterns emerge.`;

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1000,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `Analyze these notes for recurring vocabulary:\n\n${allNotes}`
      }
    ]
  });

  const textContent = message.content.find(c => c.type === 'text');
  if (!textContent) return [];

  try {
    // Extract JSON from the response
    const jsonMatch = textContent.text.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    console.error('Failed to parse vocabulary extraction response');
  }

  return [];
}

export async function findConnections(
  entry: Entry,
  otherEntries: Entry[]
): Promise<string> {
  if (otherEntries.length === 0) {
    return 'Not enough entries to find connections yet.';
  }

  const systemPrompt = `You help people discover unexpected connections in their collections.

Given a specific entry and other entries from their collection, identify non-obvious connections:
- Formal similarities across different domains
- Shared emotional register or atmosphere
- Common approaches to materials, composition, or structure
- Thematic resonances

Be specific about what the connections are. Don't force connections that aren't there.`;

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 800,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `This entry:
${formatEntriesForAnalysis([entry])}

Other entries in my collection:
${formatEntriesForAnalysis(otherEntries)}

What connections do you see between this entry and others in my collection?`
      }
    ]
  });

  const textContent = message.content.find(c => c.type === 'text');
  return textContent ? textContent.text : 'Unable to find connections.';
}
