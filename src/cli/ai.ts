import { z } from 'zod';

// Asks an OpenAI-compatible API (AI_API_KEY, AI_BASE_URL) for a JSON reply that follows the zod schema (strict `json_schema`).
export async function askJson<Schema extends z.ZodType>(request: {
  model: string;
  system: string;
  user: string;
  name: string;
  schema: Schema;
}): Promise<z.output<Schema>> {
  const { AI_API_KEY: apiKey, AI_BASE_URL: baseUrl } = process.env;

  if (!apiKey || !baseUrl) {
    throw new Error('AI_API_KEY and AI_BASE_URL must be set (see .env)');
  }

  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: request.model,
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: request.name,
          strict: true,
          schema: z.toJSONSchema(request.schema, { target: 'draft-7' }),
        },
      },
      messages: [
        { role: 'system', content: request.system },
        { role: 'user', content: request.user },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`API error ${response.status}: ${await response.text()}`);
  }

  const data = (await response.json()) as { choices: { message: { content: string } }[] };
  const content = data.choices[0]?.message.content;

  if (content === undefined) {
    throw new Error('The API returned no choice');
  }

  return request.schema.parse(JSON.parse(content));
}
