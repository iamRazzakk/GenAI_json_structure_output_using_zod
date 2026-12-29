# Structured JSON Output with Zod and LangChain

A small Express and TypeScript API that takes a question, sends it to a language model through LangChain, and returns the answer as structured JSON validated with a Zod schema.

Instead of free text that changes shape from one reply to the next, every successful response has the same three fields: an answer, a confidence score, and a list of sources. That makes the response easy to use from a frontend or another backend service.

## How it works

1. A client sends a question to `POST /ask`.
2. The server builds a prompt that tells the model to reply with JSON only, in the exact shape the schema expects.
3. The reply text is cleaned of any code fences and parsed as JSON.
4. The parsed object is checked with `structuredSchema.parse(...)` from Zod. If the shape is wrong, the request fails instead of returning bad data.
5. A valid object is returned to the client as JSON.

One honest note: the structure is enforced by the prompt and then validated by Zod. It does not use provider native structured output or tool calling.

## Response shape

The Zod schema in `src/schema.ts` is:

```ts
export const structuredSchema = z.object({
  answer: z.string(),
  confidence: z.number().min(0).max(1),
  sources: z.array(z.string()),
});
```

## Tech stack

- Node.js and TypeScript
- Express 5 for the HTTP server
- LangChain for talking to the model providers
- Zod 4 for schema validation
- dotenv for environment variables
- tsx for running the TypeScript server in development

## Model providers

The provider is picked with the `AI_PROVIDER` environment variable. Groq is the default.

- `groq` uses ChatGroq with the `llama-3.3-70b-versatile` model and `GROQ_API_KEY`.
- `openai` uses ChatOpenAI with the `gpt-4o-mini` model and `OPENAI_API_KEY`.
- `gemini` or `google` uses ChatGoogleGenerativeAI with the `gemini-2.5-flash` model and `GOOGLE_API_KEY`.

All three run with a temperature of 0.2, so replies stay fairly consistent.

## Setup

Install dependencies:

```bash
npm install
```

Create a `.env` file in the project root:

```env
PORT=3000
AI_PROVIDER=groq
GROQ_API_KEY=your_groq_api_key
OPENAI_API_KEY=your_openai_api_key
GOOGLE_API_KEY=your_google_api_key
```

Notes on the variables:

- `PORT` must be set. The code has no default port.
- Only the key for your chosen provider is used to call the model, but the current startup check in `src/env.ts` always requires `GROQ_API_KEY`, so set it even if you use another provider.
- Never commit your real `.env` file. It is listed in `.gitignore`.

Start the server:

```bash
npm run dev:server
```

## API

### POST /ask

Request body:

```json
{
  "query": "What is Zod in TypeScript?"
}
```

Example with curl:

```bash
curl -X POST http://localhost:3000/ask \
  -H "Content-Type: application/json" \
  -d '{"query": "What is Zod in TypeScript?"}'
```

Example response:

```json
{
  "answer": "Zod is a TypeScript-first schema validation library. You define a schema once and use it to check data at runtime and infer TypeScript types from it.",
  "confidence": 0.95,
  "sources": ["https://zod.dev"]
}
```

Responses:

- `200` with the structured object when the model reply passes validation.
- `400` with an error message when `query` is missing or empty.
- `500` with an error message when the provider call fails or the model reply does not match the schema.

## Project structure

- `src/server.ts` is the entry point. It sets up Express, CORS, and JSON body parsing, and defines the `POST /ask` route.
- `src/ask_core.ts` builds the prompt, calls the model, cleans and parses the reply, and validates it with Zod.
- `src/mc_model.ts` picks the LangChain chat model based on `AI_PROVIDER`.
- `src/schema.ts` holds the Zod schema and the inferred `StructuredResponse` type.
- `src/env.ts` checks that required environment variables are present.

## Notes

- This is a learning and demo project for structured model output, not a production service.
- CORS is open and there is no authentication or rate limiting, so do not expose it publicly as it is.
- There are no tests yet, and the only npm script is `dev:server`.
