const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

function validScore(value: unknown): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= 5
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (request.method !== 'POST') return respond({ error: 'Method not allowed' }, 405)

  const groqKey = Deno.env.get('GROQ_API_KEY')
  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!groqKey || !supabaseUrl || !serviceKey) {
    console.error('Missing Edge Function secrets')
    return respond({ error: 'AI drafting is not configured' }, 500)
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return respond({ error: 'Invalid JSON body' }, 400)
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('scores' in body) ||
    typeof body.scores !== 'object' ||
    body.scores === null
  ) {
    return respond({ error: 'Scores are required' }, 400)
  }

  const scores = body.scores as Record<string, unknown>
  if (
    !validScore(scores.output_quality) ||
    !validScore(scores.attendance) ||
    !validScore(scores.teamwork)
  ) {
    return respond({ error: 'Each score must be an integer from 1 to 5' }, 400)
  }

  const clientIp = request.headers.get('x-forwarded-for')?.split(',')[0].trim()
    || request.headers.get('cf-connecting-ip')
    || request.headers.get('x-real-ip')
  if (!clientIp) return respond({ error: 'Could not identify request source' }, 400)

  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(`${groqKey}:${clientIp}`),
  )
  const clientHash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0')).join('')

  let allowed: boolean
  try {
    const limitResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/consume_ai_rate_limit`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_client_hash: clientHash }),
    })
    if (!limitResponse.ok) throw new Error('Rate-limit database request failed')
    allowed = await limitResponse.json()
  } catch (error) {
    console.error('AI rate limit check failed', error)
    return respond({ error: 'AI drafting is temporarily unavailable' }, 503)
  }
  if (!allowed) return respond({ error: 'Please wait before drafting again' }, 429)

  try {
    const aiResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqKey}`,
      },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        model: 'openai/gpt-oss-20b',
        temperature: 0.6,
        messages: [
          {
            role: 'system',
            content: `Write concise, constructive monthly performance feedback in third person. Refer to the employee using the exact placeholder {{EMPLOYEE_NAME}} whenever using their name, including possessive forms such as {{EMPLOYEE_NAME}}'s. Do not use pronouns. Use 2-3 sentences, balance a strength with one practical improvement, and rely only on the provided scores. Do not invent personal traits or specific events.`,
          },
          {
            role: 'user',
            content: `Scores from 1 (needs improvement) to 5 (excellent): Output Quality ${scores.output_quality}, Attendance ${scores.attendance}, Teamwork ${scores.teamwork}.`,
          },
        ],
      }),
    })
    if (!aiResponse.ok) {
      console.error('Groq request failed with status', aiResponse.status)
      return respond({ error: 'AI provider request failed' }, 502)
    }

    const result = await aiResponse.json() as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const draft = result.choices?.[0]?.message?.content?.trim()
    if (!draft) return respond({ error: 'AI provider returned an empty draft' }, 502)
    return respond({ draft })
  } catch (error) {
    console.error('Groq request failed', error)
    return respond({ error: 'AI drafting is temporarily unavailable' }, 502)
  }
})
